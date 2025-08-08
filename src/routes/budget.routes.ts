import { Router } from 'express';
import { authenticate, authorize } from '@/middlewares/auth.middleware';
import {
  createBudget,
  getBudgets,
  getBudget,
  updateBudget,
  deleteBudget,
  getBudgetAnalysis,
} from '@/controllers/budget.controller';

const router = Router();

/**
 * @swagger
 * tags:
 *   name: Budgets
 *   description: Budget management endpoints
 */

// All budget routes require authentication
router.use(authenticate);

// Create budget - requires write permission
router.post('/', authorize(['write:budgets']), createBudget);

// Get budgets - requires read permission
router.get('/', authorize(['read:budgets']), getBudgets);

// Get specific budget - requires read permission
router.get('/:id', authorize(['read:budgets']), getBudget);

// Update budget - requires write permission
router.put('/:id', authorize(['write:budgets']), updateBudget);

// Delete budget - requires delete permission
router.delete('/:id', authorize(['delete:budgets']), deleteBudget);

// Get budget analysis - requires read permission
router.get('/:id/analysis', authorize(['read:budgets']), getBudgetAnalysis);

export default router;
