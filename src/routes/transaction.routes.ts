import { Router } from 'express';
import { authenticate, authorize } from '@/middlewares/auth.middleware';
import {
  createTransaction,
  getTransactions,
  getTransaction,
  updateTransaction,
  deleteTransaction,
} from '@/controllers/transaction.controller';

const router = Router();

/**
 * @swagger
 * tags:
 *   name: Transactions
 *   description: Transaction management endpoints
 */

// All transaction routes require authentication
router.use(authenticate);

// Create transaction - requires write permission
router.post('/', authorize(['write:transactions']), createTransaction);

// Get transactions - requires read permission
router.get('/', authorize(['read:transactions']), getTransactions);

// Get specific transaction - requires read permission
router.get('/:id', authorize(['read:transactions']), getTransaction);

// Update transaction - requires write permission
router.put('/:id', authorize(['write:transactions']), updateTransaction);

// Delete transaction - requires delete permission
router.delete('/:id', authorize(['delete:transactions']), deleteTransaction);

export default router;
