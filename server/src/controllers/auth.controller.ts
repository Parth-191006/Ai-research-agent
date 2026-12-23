import type { Request, Response } from 'express';
import { getCurrentUser, loginUser, registerUser } from '../services/auth.service';
import { UnauthorizedError } from '../utils/errors';

export const authController = {
  async register(req: Request, res: Response): Promise<void> {
    const { user, token } = await registerUser(req.body as { name: string; email: string; password: string });
    res.status(201).json({ user, token });
  },

  async login(req: Request, res: Response): Promise<void> {
    const { user, token } = await loginUser(req.body as { email: string; password: string });
    res.json({ user, token });
  },

  async me(req: Request, res: Response): Promise<void> {
    if (!req.user) throw new UnauthorizedError('Sign in to continue.');
    const user = await getCurrentUser(req.user.id);
    res.json({ user });
  },
};
