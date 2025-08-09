import { Request, Response } from 'express';
import { asyncHandler } from '@/middlewares/error.middleware';
import { FinanceAggregator } from '@/services/finance/aggregator';
import { reportQuerySchema } from '@/types/api.types';
import { logger } from '@/utils/logger.utils';

/**
 * @swagger
 * /api/v1/reports/summary:
 *   get:
 *     summary: Get financial summary report
 *     tags: [Reports]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: startDate
 *         schema:
 *           type: string
 *           format: date-time
 *         description: Start date for report
 *       - in: query
 *         name: endDate
 *         schema:
 *           type: string
 *           format: date-time
 *         description: End date for report
 *       - in: query
 *         name: accountIds
 *         schema:
 *           type: string
 *         description: Comma-separated account IDs
 *       - in: query
 *         name: categories
 *         schema:
 *           type: string
 *         description: Comma-separated categories
 *       - in: query
 *         name: transactionTypes
 *         schema:
 *           type: string
 *         description: Comma-separated transaction types
 *     responses:
 *       200:
 *         description: Summary report retrieved successfully
 *       401:
 *         description: Authentication required
 */
export const getSummaryReport = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  const queryParams = reportQuerySchema.parse(req.query);
  
  // If filters supplied, generate comprehensive with filters then derive a summary-like payload
  if (queryParams.startDate || queryParams.endDate || queryParams.accountIds || queryParams.categories || queryParams.transactionTypes) {
    const filters = {
      startDate: queryParams.startDate ? new Date(queryParams.startDate) : undefined,
      endDate: queryParams.endDate ? new Date(queryParams.endDate) : undefined,
      accountIds: queryParams.accountIds,
      categories: queryParams.categories,
      transactionTypes: queryParams.transactionTypes,
    } as const;

    const data = await FinanceAggregator.aggregateTenantData(req.user.tenantId, filters);

    const totalBalance = Array.from(data.accountBalances.values()).reduce((sum, balance) => sum + balance, 0);
    const lastMonth = data.monthlyTrends[data.monthlyTrends.length - 1];

    const response = {
      totalBalance,
      monthlyIncome: lastMonth?.income ?? 0,
      monthlyExpenses: lastMonth?.expenses ?? 0,
      monthlyNet: lastMonth ? lastMonth.income - lastMonth.expenses : 0,
      topCategories: data.metrics.topExpenseCategories.slice(0, 3).map(c => ({ category: c.category, amount: c.amount })),
      budgetStatus: data.budgetAnalyses.slice(0, 5).map(b => ({ name: b.budgetName, status: b.status, utilization: b.utilizationPercentage })),
    };

    return res.status(200).json({
      message: 'Summary report retrieved successfully',
      data: response,
    });
  }

  const report = await FinanceAggregator.generateSummaryReport(req.user.tenantId);

  logger.info('Summary report generated', {
    userId: req.user.userId,
    tenantId: req.user.tenantId,
  });

  return res.status(200).json({
    message: 'Summary report retrieved successfully',
    data: report,
  });
});

/**
 * @swagger
 * /api/v1/reports/comprehensive:
 *   get:
 *     summary: Get comprehensive financial report
 *     tags: [Reports]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: startDate
 *         schema:
 *           type: string
 *           format: date-time
 *         description: Start date for report
 *       - in: query
 *         name: endDate
 *         schema:
 *           type: string
 *           format: date-time
 *         description: End date for report
 *       - in: query
 *         name: accountIds
 *         schema:
 *           type: string
 *         description: Comma-separated account IDs
 *       - in: query
 *         name: categories
 *         schema:
 *           type: string
 *         description: Comma-separated categories
 *       - in: query
 *         name: transactionTypes
 *         schema:
 *           type: string
 *         description: Comma-separated transaction types
 *     responses:
 *       200:
 *         description: Comprehensive report retrieved successfully
 *       401:
 *         description: Authentication required
 */
export const getComprehensiveReport = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  const queryParams = reportQuerySchema.parse(req.query);
  
  // Convert query params to filters
  const filters = {
    startDate: queryParams.startDate ? new Date(queryParams.startDate) : undefined,
    endDate: queryParams.endDate ? new Date(queryParams.endDate) : undefined,
    accountIds: queryParams.accountIds,
    categories: queryParams.categories,
    transactionTypes: queryParams.transactionTypes,
  };

  const report = await FinanceAggregator.aggregateTenantData(req.user.tenantId, filters);

  logger.info('Comprehensive report generated', {
    userId: req.user.userId,
    tenantId: req.user.tenantId,
  });

  return res.status(200).json({
    message: 'Comprehensive report retrieved successfully',
    data: report,
  });
});

/**
 * @swagger
 * /api/v1/reports/cash-flow:
 *   get:
 *     summary: Get cash flow analysis
 *     tags: [Reports]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: startDate
 *         schema:
 *           type: string
 *           format: date-time
 *         description: Start date for analysis
 *       - in: query
 *         name: endDate
 *         schema:
 *           type: string
 *           format: date-time
 *         description: End date for analysis
 *     responses:
 *       200:
 *         description: Cash flow analysis retrieved successfully
 *       401:
 *         description: Authentication required
 */
export const getCashFlowAnalysis = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  const queryParams = reportQuerySchema.parse(req.query);
  
  const filters = {
    startDate: queryParams.startDate ? new Date(queryParams.startDate) : undefined,
    endDate: queryParams.endDate ? new Date(queryParams.endDate) : undefined,
  };

  const data = await FinanceAggregator.aggregateTenantData(req.user.tenantId, filters);

  logger.info('Cash flow analysis generated', {
    userId: req.user.userId,
    tenantId: req.user.tenantId,
  });

  return res.status(200).json({
    message: 'Cash flow analysis retrieved successfully',
    data: data.cashFlow,
  });
});

/**
 * @swagger
 * /api/v1/reports/budget-performance:
 *   get:
 *     summary: Get budget performance analysis
 *     tags: [Reports]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: startDate
 *         schema:
 *           type: string
 *           format: date-time
 *         description: Start date for analysis
 *       - in: query
 *         name: endDate
 *         schema:
 *           type: string
 *           format: date-time
 *         description: End date for analysis
 *     responses:
 *       200:
 *         description: Budget performance analysis retrieved successfully
 *       401:
 *         description: Authentication required
 */
export const getBudgetPerformance = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  const queryParams = reportQuerySchema.parse(req.query);
  
  const filters = {
    startDate: queryParams.startDate ? new Date(queryParams.startDate) : undefined,
    endDate: queryParams.endDate ? new Date(queryParams.endDate) : undefined,
  };

  const data = await FinanceAggregator.aggregateTenantData(req.user.tenantId, filters);

  logger.info('Budget performance analysis generated', {
    userId: req.user.userId,
    tenantId: req.user.tenantId,
  });

  return res.status(200).json({
    message: 'Budget performance analysis retrieved successfully',
    data: {
      budgetAnalyses: data.budgetAnalyses,
      metrics: {
        totalBudgeted: data.budgetAnalyses.reduce((sum, budget) => sum + budget.allocatedAmount, 0),
        totalSpent: data.budgetAnalyses.reduce((sum, budget) => sum + budget.spentAmount, 0),
        averageUtilization: data.budgetAnalyses.length > 0 
          ? data.budgetAnalyses.reduce((sum, budget) => sum + budget.utilizationPercentage, 0) / data.budgetAnalyses.length 
          : 0,
        overBudgetCount: data.budgetAnalyses.filter(budget => budget.status === 'over-budget').length,
        onTrackCount: data.budgetAnalyses.filter(budget => budget.status === 'on-track').length,
        underBudgetCount: data.budgetAnalyses.filter(budget => budget.status === 'under-budget').length,
      },
    },
  });
});

/**
 * @swagger
 * /api/v1/reports/comparative:
 *   get:
 *     summary: Get comparative analysis between two periods
 *     tags: [Reports]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: period1Start
 *         required: true
 *         schema:
 *           type: string
 *           format: date-time
 *         description: Start date for period 1
 *       - in: query
 *         name: period1End
 *         required: true
 *         schema:
 *           type: string
 *           format: date-time
 *         description: End date for period 1
 *       - in: query
 *         name: period2Start
 *         required: true
 *         schema:
 *           type: string
 *           format: date-time
 *         description: Start date for period 2
 *       - in: query
 *         name: period2End
 *         required: true
 *         schema:
 *           type: string
 *           format: date-time
 *         description: End date for period 2
 *     responses:
 *       200:
 *         description: Comparative analysis retrieved successfully
 *       400:
 *         description: Invalid date parameters
 *       401:
 *         description: Authentication required
 */
export const getComparativeAnalysis = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  const { period1Start, period1End, period2Start, period2End } = req.query;

  if (!period1Start || !period1End || !period2Start || !period2End) {
    return res.status(400).json({
      error: 'All period parameters are required',
    });
  }

  const period1 = {
    start: new Date(period1Start as string),
    end: new Date(period1End as string),
  };

  const period2 = {
    start: new Date(period2Start as string),
    end: new Date(period2End as string),
  };

  const analysis = await FinanceAggregator.generateComparativeAnalysis(
    req.user.tenantId,
    period1,
    period2
  );

  logger.info('Comparative analysis generated', {
    userId: req.user.userId,
    tenantId: req.user.tenantId,
    period1: { start: period1.start, end: period1.end },
    period2: { start: period2.start, end: period2.end },
  });

  return res.status(200).json({
    message: 'Comparative analysis retrieved successfully',
    data: analysis,
  });
});
