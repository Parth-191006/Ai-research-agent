import rateLimit from 'express-rate-limit';

function rateLimitBody(message: string) {
  return { error: { code: 'RATE_LIMITED', message } };
}

/** Broad protection for every API route. */
export const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 300,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: rateLimitBody('Too many requests. Wait a minute and try again.'),
});

/** Tighter limit for sign-in and registration to slow down credential attacks. */
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: rateLimitBody('Too many authentication attempts. Wait 15 minutes and try again.'),
});

/** Per-user limit on starting research jobs (each job spends paid API credits). */
export const researchCreateLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 30,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  keyGenerator: (req) => req.user?.id ?? `ip:${req.ip ?? 'unknown'}`,
  message: rateLimitBody('You have started many research projects in the last hour. Wait a little and try again.'),
});
