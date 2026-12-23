import type { Request, Response } from 'express';
import { getAdminOverview } from '../services/research.service';

export const adminController = {
  async overview(_req: Request, res: Response): Promise<void> {
    res.json(await getAdminOverview());
  },
};
