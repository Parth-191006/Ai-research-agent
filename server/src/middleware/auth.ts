import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { prisma } from '../config/prisma';
import { ForbiddenError, UnauthorizedError } from '../utils/errors';

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: 'USER' | 'ADMIN';
}

export function signAccessToken(user: { id: string; role: string }): string {
  return jwt.sign({ sub: user.id, role: user.role }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn as jwt.SignOptions['expiresIn'],
  });
}

/** Require a valid Bearer token and attach the current user to the request. */
export async function authenticate(req: Request, _res: Response, next: NextFunction): Promise<void> {
  try {
    const header = req.headers.authorization;
    if (!header || !header.startsWith('Bearer ')) {
      throw new UnauthorizedError('Sign in to continue.');
    }
    const token = header.slice(7).trim();
    let userId: string;
    try {
      const decoded = jwt.verify(token, env.jwtSecret);
      if (typeof decoded === 'string' || !decoded.sub) throw new Error('Invalid token payload');
      userId = String(decoded.sub);
    } catch {
      throw new UnauthorizedError('Your session is invalid or has expired. Sign in again.');
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true, name: true, role: true },
    });
    if (!user) throw new UnauthorizedError('Your account no longer exists.');

    req.user = { id: user.id, email: user.email, name: user.name, role: user.role };
    next();
  } catch (err) {
    next(err);
  }
}

/** Role gate. Must run after `authenticate`. */
export function requireRole(...roles: AuthUser['role'][]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new UnauthorizedError('Sign in to continue.'));
      return;
    }
    if (!roles.includes(req.user.role)) {
      next(new ForbiddenError('You do not have access to this resource.'));
      return;
    }
    next();
  };
}
