import dns from 'node:dns/promises';
import net from 'node:net';
import { BadRequestError, ExternalServiceError } from './errors';

const BLOCKED_HOSTNAMES = new Set(['localhost', 'metadata.google.internal', 'metadata.goog', 'instance-data']);

function isPrivateIpv4(ip: string): boolean {
  const parts = ip.split('.').map(Number);
  if (parts.length !== 4 || parts.some((p) => !Number.isInteger(p) || p < 0 || p > 255)) return true;
  const [a, b] = parts;
  if (a === 0) return true; // 0.0.0.0/8
  if (a === 10) return true; // 10.0.0.0/8
  if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 (carrier-grade NAT)
  if (a === 127) return true; // loopback
  if (a === 169 && b === 254) return true; // link-local / cloud metadata
  if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12
  if (a === 192 && b === 0 && parts[2] === 0) return true; // 192.0.0.0/24
  if (a === 192 && b === 168) return true; // 192.168.0.0/16
  if (a === 198 && (b === 18 || b === 19)) return true; // 198.18.0.0/15
  if (a === 198 && b === 51 && parts[2] === 100) return true; // documentation
  if (a === 203 && b === 0 && parts[2] === 113) return true; // documentation
  if (a >= 224) return true; // multicast and reserved
  return false;
}

export function isPrivateAddress(address: string): boolean {
  const ip = address.toLowerCase().replace(/^\[|\]$/g, '');
  if (net.isIPv4(ip)) return isPrivateIpv4(ip);
  if (!net.isIPv6(ip)) return true;

  const mapped = ip.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
  if (mapped) return isPrivateIpv4(mapped[1]);

  if (ip === '::' || ip === '::1') return true;
  const firstGroup = ip.split(':')[0];
  const leading = Number.parseInt(firstGroup || '0', 16);
  if (Number.isNaN(leading)) return true;
  if ((leading & 0xfe00) === 0xfc00) return true; // unique local fc00::/7
  if ((leading & 0xffc0) === 0xfe80) return true; // link-local fe80::/10
  if ((leading & 0xff00) === 0xff00) return true; // multicast ff00::/8
  if (ip.startsWith('64:ff9b:')) return true; // NAT64
  if (ip.startsWith('2001:db8:')) return true; // documentation
  return false;
}

/**
 * Validate a URL and make sure it points to a public internet host.
 * Throws BadRequestError for unsafe URLs and ExternalServiceError when DNS fails.
 */
export async function assertSafeUrl(rawUrl: string): Promise<URL> {
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    throw new BadRequestError('The URL is not valid.', { code: 'INVALID_URL' });
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new BadRequestError('Only http and https URLs can be read.');
  }
  if (url.username || url.password) {
    throw new BadRequestError('URLs with embedded credentials are not allowed.');
  }
  const host = url.hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (!host) throw new BadRequestError('The URL has no host.');

  const bareHost = host.replace(/\.$/, '');
  if (
    BLOCKED_HOSTNAMES.has(bareHost) ||
    bareHost.endsWith('.localhost') ||
    bareHost.endsWith('.local') ||
    bareHost.endsWith('.internal') ||
    bareHost.endsWith('.home.arpa') ||
    !bareHost.includes('.') && !net.isIP(bareHost)
  ) {
    throw new BadRequestError('The URL points to a private or local host, which is not allowed.');
  }

  if (net.isIP(bareHost)) {
    if (isPrivateAddress(bareHost)) throw new BadRequestError('The URL points to a private network address, which is not allowed.');
    return url;
  }

  let addresses: { address: string; family: number }[];
  try {
    addresses = await dns.lookup(bareHost, { all: true, verbatim: true });
  } catch {
    throw new ExternalServiceError(`Could not resolve the host "${bareHost}".`, 502, 'DNS_FAILED');
  }
  if (!addresses.length) throw new ExternalServiceError(`Could not resolve the host "${bareHost}".`, 502, 'DNS_FAILED');
  if (addresses.some((entry) => isPrivateAddress(entry.address))) {
    throw new BadRequestError('The URL resolves to a private network address, which is not allowed.');
  }
  return url;
}

export interface SafeFetchResult {
  finalUrl: string;
  status: number;
  contentType: string;
  body: Buffer;
}

/**
 * Fetch a public URL with SSRF protection: every redirect hop is re-validated,
 * the request is time-limited, and the response size is capped.
 */
export async function safeFetch(
  rawUrl: string,
  opts: { timeoutMs?: number; maxBytes?: number; headers?: Record<string, string> } = {},
): Promise<SafeFetchResult> {
  const timeoutMs = opts.timeoutMs ?? 20000;
  const maxBytes = opts.maxBytes ?? 10 * 1024 * 1024;
  let current = rawUrl;

  for (let hop = 0; hop < 6; hop++) {
    const url = await assertSafeUrl(current);
    let res: Response;
    try {
      res = await fetch(url.toString(), {
        redirect: 'manual',
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; VellumResearchBot/1.0; +https://github.com/vellum-research)',
          Accept: 'text/html,application/xhtml+xml,application/pdf,text/plain;q=0.9,*/*;q=0.5',
          'Accept-Language': 'en;q=0.9,*;q=0.5',
          ...opts.headers,
        },
        signal: AbortSignal.timeout(timeoutMs),
      });
    } catch (err) {
      const reason = err instanceof Error ? err.message : 'network error';
      throw new ExternalServiceError(`Could not fetch the page (${reason}).`, 502, 'FETCH_FAILED');
    }

    if (res.status >= 300 && res.status < 400) {
      const location = res.headers.get('location');
      if (!location) throw new ExternalServiceError('The page returned a redirect without a target.', 502, 'FETCH_FAILED');
      current = new URL(location, url).toString();
      continue;
    }

    const buffer = Buffer.from(await res.arrayBuffer());
    if (buffer.byteLength > maxBytes) {
      throw new ExternalServiceError('The page is too large to read.', 502, 'PAGE_TOO_LARGE');
    }
    return {
      finalUrl: url.toString(),
      status: res.status,
      contentType: (res.headers.get('content-type') || '').toLowerCase(),
      body: buffer,
    };
  }
  throw new ExternalServiceError('The page redirected too many times.', 502, 'TOO_MANY_REDIRECTS');
}
