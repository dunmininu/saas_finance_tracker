import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { 
  createBudgetSchema, 
  updateBudgetSchema, 
  budgetQuerySchema,
  PaginatedResponse,
  BudgetResponse 
} from '@/types/api.types';
import { asyncHandler } from '@/middlewares/error.middleware';
import { FinanceCalculator } from '@/services/finance/calculator';
import { FinanceValidator } from '@/services/finance/validator';
import { logger } from '@/utils/logger.utils';
import { NotFoundError } from '@/middlewares/error.middleware';

const prisma = new PrismaClient();

/**
 * @swagger
 * /api/v1/budgets:
 *   post:
 *     summary: Create a new budget
 *     tags: [Budgets]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - amount
 *               - period
 *               - startDate
 *               - endDate
 *             properties:
 *               name:
 *                 type: string
 *               amount:
 *                 type: number
 *               period:
 *                 type: string
 *                 enum: [monthly, quarterly, yearly]
 *               startDate:
 *                 type: string
 *                 format: date-time
 *               endDate:
 *                 type: string
 *                 format: date-time
 *               isActive:
 *                 type: boolean
 *     responses:
 *       201:
 *         description: Budget created successfully
 *       400:
 *         description: Validation error
 *       401:
 *         description: Authentication required
 */
export const createBudget = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  const validatedData = createBudgetSchema.parse(req.body);
  
  // Validate budget data
  await FinanceValidator.validateBudget(validatedData, req.user.tenantId);

  // Create budget
  const budget = await prisma.budget.create({
    data: {
      name: validatedData.name,
      amount: validatedData.amount,
      period: validatedData.period,
      isActive: validatedData.isActive ?? true,
      startDate: new Date(validatedData.startDate),
      endDate: new Date(validatedData.endDate),
      tenant: { connect: { id: req.user.tenantId } },
      user: { connect: { id: req.user.userId } },
    },
  });

  logger.info('Budget created', {
    budgetId: budget.id,
    userId: req.user.userId,
    tenantId: req.user.tenantId,
    amount: budget.amount,
    period: budget.period,
  });

  return res.status(201).json({
    message: 'Budget created successfully',
    data: { ...budget, amount: Number(budget.amount) },
  });
});

/**
 * @swagger
 * /api/v1/budgets:
 *   get:
 *     summary: Get all budgets with pagination and filters
 *     tags: [Budgets]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *         description: Page number
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *         description: Number of items per page
 *       - in: query
 *         name: isActive
 *         schema:
 *           type: boolean
 *         description: Filter by active status
 *       - in: query
 *         name: period
 *         schema:
 *           type: string
 *           enum: [monthly, quarterly, yearly]
 *         description: Filter by period
 *     responses:
 *       200:
 *         description: Budgets retrieved successfully
 *       401:
 *         description: Authentication required
 */
export const getBudgets = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  const queryParams = budgetQuerySchema.parse(req.query);
  const { page, limit, ...filters } = queryParams;

  // Build where clause
  const whereClause: any = { tenantId: req.user.tenantId };
  
  if (filters.isActive !== undefined) whereClause.isActive = filters.isActive;
  if (filters.period) whereClause.period = filters.period;

  // Get total count
  const total = await prisma.budget.count({ where: whereClause });

  // Get budgets with pagination
  const budgets = await prisma.budget.findMany({
    where: whereClause,
    orderBy: { createdAt: 'desc' },
    skip: (page - 1) * limit,
    take: limit,
  });

  const totalPages = Math.ceil(total / limit);

  const response: PaginatedResponse<BudgetResponse> = {
    data: budgets.map(b => ({
      ...b,
      amount: Number(b.amount),
      period: b.period as 'monthly' | 'quarterly' | 'yearly',
    })),
    pagination: {
      page,
      limit,
      total,
      totalPages,
      hasNext: page < totalPages,
      hasPrev: page > 1,
    },
  };

  return res.status(200).json({
    message: 'Budgets retrieved successfully',
    data: response,
  });
});

/**
 * @swagger
 * /api/v1/budgets/{id}:
 *   get:
 *     summary: Get a specific budget
 *     tags: [Budgets]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Budget ID
 *     responses:
 *       200:
 *         description: Budget retrieved successfully
 *       404:
 *         description: Budget not found
 *       401:
 *         description: Authentication required
 */
export const getBudget = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  const { id } = req.params;

  const budget = await prisma.budget.findFirst({
    where: {
      id,
      tenantId: req.user.tenantId,
    },
  });

  if (!budget) {
    throw new NotFoundError('Budget');
  }

  return res.status(200).json({
    message: 'Budget retrieved successfully',
    data: { ...budget, amount: budget ? Number((budget as any).amount) : 0 },
  });
});

/**
 * @swagger
 * /api/v1/budgets/{id}:
 *   put:
 *     summary: Update a budget
 *     tags: [Budgets]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Budget ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *               amount:
 *                 type: number
 *               period:
 *                 type: string
 *                 enum: [monthly, quarterly, yearly]
 *               startDate:
 *                 type: string
 *                 format: date-time
 *               endDate:
 *                 type: string
 *                 format: date-time
 *               isActive:
 *                 type: boolean
 *     responses:
 *       200:
 *         description: Budget updated successfully
 *       404:
 *         description: Budget not found
 *       401:
 *         description: Authentication required
 */
export const updateBudget = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  const { id } = req.params;
  const validatedData = updateBudgetSchema.parse(req.body);

  // Check if budget exists
  const existingBudget = await prisma.budget.findFirst({
    where: {
      id,
      tenantId: req.user.tenantId,
    },
  });

  if (!existingBudget) {
    throw new NotFoundError('Budget');
  }

  // Update budget
  const updatedBudget = await prisma.budget.update({
    where: { id },
    data: {
      ...validatedData,
      ...(validatedData.startDate && {
        startDate: new Date(validatedData.startDate),
      }),
      ...(validatedData.endDate && {
        endDate: new Date(validatedData.endDate),
      }),
    },
  });

  logger.info('Budget updated', {
    budgetId: id,
    userId: req.user.userId,
    tenantId: req.user.tenantId,
  });

  return res.status(200).json({
    message: 'Budget updated successfully',
    data: { ...updatedBudget, amount: Number(updatedBudget.amount) },
  });
});

/**
 * @swagger
 * /api/v1/budgets/{id}:
 *   delete:
 *     summary: Delete a budget
 *     tags: [Budgets]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Budget ID
 *     responses:
 *       200:
 *         description: Budget deleted successfully
 *       404:
 *         description: Budget not found
 *       401:
 *         description: Authentication required
 */
export const deleteBudget = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  const { id } = req.params;

  // Check if budget exists
  const budget = await prisma.budget.findFirst({
    where: {
      id,
      tenantId: req.user.tenantId,
    },
  });

  if (!budget) {
    throw new NotFoundError('Budget');
  }

  // Delete budget
  await prisma.budget.delete({
    where: { id },
  });

  logger.info('Budget deleted', {
    budgetId: id,
    userId: req.user.userId,
    tenantId: req.user.tenantId,
  });

  return res.status(200).json({
    message: 'Budget deleted successfully',
  });
});

/**
 * @swagger
 * /api/v1/budgets/{id}/analysis:
 *   get:
 *     summary: Get budget analysis
 *     tags: [Budgets]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Budget ID
 *     responses:
 *       200:
 *         description: Budget analysis retrieved successfully
 *       404:
 *         description: Budget not found
 *       401:
 *         description: Authentication required
 */
export const getBudgetAnalysis = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  const { id } = req.params;

  // Get budget
  const budget = await prisma.budget.findFirst({
    where: {
      id,
      tenantId: req.user.tenantId,
    },
  });

  if (!budget) {
    throw new NotFoundError('Budget');
  }

  // Get transactions for budget period
  const transactions = await prisma.transaction.findMany({
    where: {
      tenantId: req.user.tenantId,
      transactionDate: {
        gte: budget.startDate,
        lte: budget.endDate,
      },
    },
  });

  // Calculate budget analysis
  const analysis = FinanceCalculator.analyzeBudget(budget, transactions);

  return res.status(200).json({
    message: 'Budget analysis retrieved successfully',
    data: analysis,
  });
});
