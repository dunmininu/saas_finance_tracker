import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { 
  createTransactionSchema, 
  updateTransactionSchema, 
  transactionQuerySchema,
  PaginatedResponse,
  TransactionResponse 
} from '@/types/api.types';
import { asyncHandler } from '@/middlewares/error.middleware';
import { FinanceCalculator } from '@/services/finance/calculator';
import { FinanceValidator } from '@/services/finance/validator';
import { logger } from '@/utils/logger.utils';
import { NotFoundError } from '@/middlewares/error.middleware';

const prisma = new PrismaClient();

/**
 * @swagger
 * /api/v1/transactions:
 *   post:
 *     summary: Create a new transaction
 *     tags: [Transactions]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - accountId
 *               - description
 *               - amount
 *               - type
 *               - category
 *               - transactionDate
 *             properties:
 *               accountId:
 *                 type: string
 *                 format: uuid
 *               description:
 *                 type: string
 *               amount:
 *                 type: number
 *               type:
 *                 type: string
 *                 enum: [income, expense]
 *               category:
 *                 type: string
 *               transactionDate:
 *                 type: string
 *                 format: date-time
 *               status:
 *                 type: string
 *                 enum: [pending, completed, cancelled]
 *               metadata:
 *                 type: object
 *     responses:
 *       201:
 *         description: Transaction created successfully
 *       400:
 *         description: Validation error
 *       401:
 *         description: Authentication required
 */
export const createTransaction = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  const validatedData = createTransactionSchema.parse(req.body);
  
  // Validate transaction data
  await FinanceValidator.validateTransaction(validatedData, req.user.tenantId);

  // Create transaction
  const transaction = await prisma.transaction.create({
    data: {
      account: { connect: { id: validatedData.accountId } },
      user: { connect: { id: req.user.userId } },
      tenant: { connect: { id: req.user.tenantId } },
      description: validatedData.description,
      amount: validatedData.amount,
      type: validatedData.type,
      category: validatedData.category,
      status: validatedData.status ?? 'completed',
      metadata: validatedData.metadata,
      transactionDate: new Date(validatedData.transactionDate),
    },
  });

  // Update account balance
  await updateAccountBalance(transaction.accountId, Number(transaction.amount), transaction.type as 'income' | 'expense');

  logger.info('Transaction created', {
    transactionId: transaction.id,
    userId: req.user.userId,
    tenantId: req.user.tenantId,
    amount: transaction.amount,
    type: transaction.type,
  });

  return res.status(201).json({
    message: 'Transaction created successfully',
    data: transaction,
  });
});

/**
 * @swagger
 * /api/v1/transactions:
 *   get:
 *     summary: Get all transactions with pagination and filters
 *     tags: [Transactions]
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
 *         name: accountId
 *         schema:
 *           type: string
 *         description: Filter by account ID
 *       - in: query
 *         name: category
 *         schema:
 *           type: string
 *         description: Filter by category
 *       - in: query
 *         name: type
 *         schema:
 *           type: string
 *           enum: [income, expense]
 *         description: Filter by transaction type
 *     responses:
 *       200:
 *         description: Transactions retrieved successfully
 *       401:
 *         description: Authentication required
 */
export const getTransactions = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  const queryParams = transactionQuerySchema.parse(req.query);
  const { page, limit, ...filters } = queryParams;

  // Build where clause
  const whereClause: any = { tenantId: req.user.tenantId };
  
  if (filters.accountId) whereClause.accountId = filters.accountId;
  if (filters.category) whereClause.category = filters.category;
  if (filters.type) whereClause.type = filters.type;
  if (filters.status) whereClause.status = filters.status;
  
  if (filters.startDate || filters.endDate) {
    whereClause.transactionDate = {};
    if (filters.startDate) whereClause.transactionDate.gte = new Date(filters.startDate);
    if (filters.endDate) whereClause.transactionDate.lte = new Date(filters.endDate);
  }

  // Get total count
  const total = await prisma.transaction.count({ where: whereClause });

  // Get transactions with pagination
  const transactions = await prisma.transaction.findMany({
    where: whereClause,
    orderBy: { transactionDate: 'desc' },
    skip: (page - 1) * limit,
    take: limit,
    include: {
      account: {
        select: {
          id: true,
          name: true,
          type: true,
        },
      },
    },
  });

  const totalPages = Math.ceil(total / limit);

  const response: PaginatedResponse<TransactionResponse> = {
    data: transactions.map(t => ({
      id: t.id,
      accountId: t.accountId,
      description: t.description,
      amount: Number(t.amount),
      type: t.type as 'income' | 'expense',
      category: t.category,
      transactionDate: t.transactionDate,
      status: t.status as 'pending' | 'completed' | 'cancelled',
      metadata: (t.metadata ?? {}) as Record<string, any>,
      createdAt: t.createdAt,
      updatedAt: t.updatedAt,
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
    message: 'Transactions retrieved successfully',
    data: response,
  });
});

/**
 * @swagger
 * /api/v1/transactions/{id}:
 *   get:
 *     summary: Get a specific transaction
 *     tags: [Transactions]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Transaction ID
 *     responses:
 *       200:
 *         description: Transaction retrieved successfully
 *       404:
 *         description: Transaction not found
 *       401:
 *         description: Authentication required
 */
export const getTransaction = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  const { id } = req.params;

  const transaction = await prisma.transaction.findFirst({
    where: {
      id,
      tenantId: req.user.tenantId,
    },
    include: {
      account: {
        select: {
          id: true,
          name: true,
          type: true,
        },
      },
    },
  });

  if (!transaction) {
    throw new NotFoundError('Transaction');
  }

  return res.status(200).json({
    message: 'Transaction retrieved successfully',
    data: transaction,
  });
});

/**
 * @swagger
 * /api/v1/transactions/{id}:
 *   put:
 *     summary: Update a transaction
 *     tags: [Transactions]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Transaction ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               description:
 *                 type: string
 *               amount:
 *                 type: number
 *               type:
 *                 type: string
 *                 enum: [income, expense]
 *               category:
 *                 type: string
 *               transactionDate:
 *                 type: string
 *                 format: date-time
 *               status:
 *                 type: string
 *                 enum: [pending, completed, cancelled]
 *     responses:
 *       200:
 *         description: Transaction updated successfully
 *       404:
 *         description: Transaction not found
 *       401:
 *         description: Authentication required
 */
export const updateTransaction = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  const { id } = req.params;
  const validatedData = updateTransactionSchema.parse(req.body);

  // Check if transaction exists
  const existingTransaction = await prisma.transaction.findFirst({
    where: {
      id,
      tenantId: req.user.tenantId,
    },
  });

  if (!existingTransaction) {
    throw new NotFoundError('Transaction');
  }

  // Update transaction
  const updatedTransaction = await prisma.transaction.update({
    where: { id },
    data: {
      ...validatedData,
      ...(validatedData.transactionDate && {
        transactionDate: new Date(validatedData.transactionDate),
      }),
    },
  });

  // Update account balances if any of accountId, amount or type changed
  const originalAccountId = existingTransaction.accountId;
  const originalAmount = Number(existingTransaction.amount);
  const originalType = existingTransaction.type as 'income' | 'expense';

  const newAccountId = updatedTransaction.accountId;
  const newAmount = Number(updatedTransaction.amount);
  const newType = updatedTransaction.type as 'income' | 'expense';

  const accountChanged = newAccountId !== originalAccountId;
  const amountChanged = newAmount !== originalAmount;
  const typeChanged = newType !== originalType;

  if (accountChanged || amountChanged || typeChanged) {
    // Reverse the original impact
    await updateAccountBalance(originalAccountId, -originalAmount, originalType);

    // Apply the new impact
    await updateAccountBalance(newAccountId, newAmount, newType);
  }

  logger.info('Transaction updated', {
    transactionId: id,
    userId: req.user.userId,
    tenantId: req.user.tenantId,
  });

  return res.status(200).json({
    message: 'Transaction updated successfully',
    data: updatedTransaction,
  });
});

/**
 * @swagger
 * /api/v1/transactions/{id}:
 *   delete:
 *     summary: Delete a transaction
 *     tags: [Transactions]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Transaction ID
 *     responses:
 *       200:
 *         description: Transaction deleted successfully
 *       404:
 *         description: Transaction not found
 *       401:
 *         description: Authentication required
 */
export const deleteTransaction = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  const { id } = req.params;

  // Check if transaction exists
  const transaction = await prisma.transaction.findFirst({
    where: {
      id,
      tenantId: req.user.tenantId,
    },
  });

  if (!transaction) {
    throw new NotFoundError('Transaction');
  }

  // Delete transaction
  await prisma.transaction.delete({
    where: { id },
  });

  // Update account balance
  await updateAccountBalance(transaction.accountId, -Number(transaction.amount), transaction.type as 'income' | 'expense');

  logger.info('Transaction deleted', {
    transactionId: id,
    userId: req.user.userId,
    tenantId: req.user.tenantId,
  });

  return res.status(200).json({
    message: 'Transaction deleted successfully',
  });
});

/**
 * Helper function to update account balance
 */
async function updateAccountBalance(accountId: string, amount: number, type: 'income' | 'expense') {
  const account = await prisma.account.findUnique({
    where: { id: accountId },
  });

  if (!account) return;

  const balanceChange = type === 'income' ? amount : -amount;
  const newBalance = Number(account.balance) + balanceChange;

  await prisma.account.update({
    where: { id: accountId },
    data: { balance: newBalance },
  });
}
