import { Router } from 'express';
import documentsRouter from './documents';

const router = Router();
router.use('/', documentsRouter);

export default router;
