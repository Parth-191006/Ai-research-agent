import { Router } from 'express';
import { z } from 'zod';
import { researchController } from '../controllers/research.controller';
import { authenticate } from '../middleware/auth';
import { researchCreateLimiter } from '../middleware/rateLimit';
import { validate } from '../middleware/validate';
import { asyncHandler } from '../utils/asyncHandler';

const router = Router();
router.use(authenticate);

const idParamSchema = z.object({
  id: z.string().uuid('Invalid research project id.'),
});

const createSchema = z.object({
  title: z.string().trim().min(2, 'Title must be at least 2 characters.').max(140, 'Title is too long.').optional(),
  question: z
    .string()
    .trim()
    .min(10, 'Describe your research topic or question in at least 10 characters.')
    .max(2000, 'Keep the research question under 2000 characters.'),
  description: z.string().trim().max(1500, 'Description is too long.').optional(),
  depth: z.enum(['QUICK', 'STANDARD', 'DEEP']).optional(),
  geographicScope: z.string().trim().max(120, 'Geographic scope is too long.').optional(),
  timePeriod: z.string().trim().max(120, 'Time period is too long.').optional(),
  sourceTypes: z.array(z.string().trim().min(1).max(60)).max(12, 'Too many source types.').optional(),
  instructions: z.string().trim().max(1500, 'Instructions are too long.').optional(),
});

const listQuerySchema = z.object({
  search: z.string().trim().max(200).optional(),
  saved: z.enum(['true', 'false']).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
});

const renameSchema = z.object({
  title: z.string().trim().min(2, 'Title must be at least 2 characters.').max(140, 'Title is too long.'),
});

const exportSchema = z.object({
  format: z.enum(['markdown', 'md', 'json']).default('markdown'),
});

router.get('/overview', asyncHandler(researchController.overview));
router.post('/', researchCreateLimiter, validate(createSchema), asyncHandler(researchController.create));
router.get('/', validate(listQuerySchema, 'query'), asyncHandler(researchController.list));

router.get('/:id', validate(idParamSchema, 'params'), asyncHandler(researchController.detail));
router.patch('/:id', validate(idParamSchema, 'params'), validate(renameSchema), asyncHandler(researchController.rename));
router.delete('/:id', validate(idParamSchema, 'params'), asyncHandler(researchController.remove));

router.get('/:id/status', validate(idParamSchema, 'params'), asyncHandler(researchController.status));
router.get('/:id/activity', validate(idParamSchema, 'params'), asyncHandler(researchController.activity));
router.get('/:id/stream', validate(idParamSchema, 'params'), asyncHandler(researchController.stream));
router.get('/:id/report', validate(idParamSchema, 'params'), asyncHandler(researchController.report));
router.post('/:id/export', validate(idParamSchema, 'params'), validate(exportSchema), asyncHandler(researchController.export));
router.post('/:id/save', validate(idParamSchema, 'params'), asyncHandler(researchController.save));
router.delete('/:id/save', validate(idParamSchema, 'params'), asyncHandler(researchController.unsave));

export default router;
