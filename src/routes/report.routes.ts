import { Router } from 'express';
import { authenticate, authorize } from '@/middlewares/auth.middleware';
import {
  getSummaryReport,
  getComprehensiveReport,
  getCashFlowAnalysis,
  getBudgetPerformance,
  getComparativeAnalysis,
} from '@/controllers/report.controller';

const router = Router();

/**
 * @swagger
 * tags:
 *   name: Reports
 *   description: Financial reporting and analytics endpoints
 */

// All report routes require authentication
router.use(authenticate);

// All reports require read permission
router.use(authorize(['read:reports']));

// Get summary report
router.get('/summary', getSummaryReport);

// Get comprehensive report
router.get('/comprehensive', getComprehensiveReport);

// Get cash flow analysis
router.get('/cash-flow', getCashFlowAnalysis);

// Get budget performance analysis
router.get('/budget-performance', getBudgetPerformance);

// Get comparative analysis
router.get('/comparative', getComparativeAnalysis);

export default router;
