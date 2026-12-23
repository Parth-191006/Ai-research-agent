import bcrypt from 'bcryptjs';
import { env } from '../config/env';
import { prisma } from '../config/prisma';
import { signAccessToken } from '../middleware/auth';
import { ConflictError, UnauthorizedError } from '../utils/errors';

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  role: 'USER' | 'ADMIN';
  createdAt: Date;
}

function toPublicUser(user: { id: string; name: string; email: string; role: 'USER' | 'ADMIN'; createdAt: Date }): PublicUser {
  return { id: user.id, name: user.name, email: user.email, role: user.role, createdAt: user.createdAt };
}

// A fixed hash so failed logins for unknown emails take about the same time as real ones.
const DUMMY_HASH = bcrypt.hashSync('vellum-timing-equaliser', 10);

export async function registerUser(input: { name: string; email: string; password: string }): Promise<{ user: PublicUser; token: string }> {
  const email = input.email.trim().toLowerCase();
  const existing = await prisma.user.findUnique({ where: { email }, select: { id: true } });
  if (existing) throw new ConflictError('An account with this email already exists. Sign in instead.', 'EMAIL_TAKEN');

  const passwordHash = await bcrypt.hash(input.password, 12);
  const role = env.adminEmails.includes(email) ? 'ADMIN' : 'USER';
  const user = await prisma.user.create({
    data: { email, name: input.name.trim().slice(0, 80), passwordHash, role },
  });
  return { user: toPublicUser(user), token: signAccessToken(user) };
}

export async function loginUser(input: { email: string; password: string }): Promise<{ user: PublicUser; token: string }> {
  const email = input.email.trim().toLowerCase();
  const user = await prisma.user.findUnique({ where: { email } });
  const matches = await bcrypt.compare(input.password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !matches) throw new UnauthorizedError('Email or password is incorrect.');
  return { user: toPublicUser(user), token: signAccessToken(user) };
}

export async function getCurrentUser(userId: string): Promise<PublicUser> {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new UnauthorizedError('Your account no longer exists.');
  return toPublicUser(user);
}
