import { z } from 'zod';

// Transaction types
export const createTransactionSchema = z.object({
  accountId: z.string().uuid('Invalid account ID'),
  description: z.string().min(1, 'Description is required').max(255, 'Description too long'),
  amount: z.number().positive('Amount must be positive'),
  type: z.enum(['income', 'expense'], { errorMap: () => ({ message: 'Type must be income or expense' }) }),
  category: z.string().min(1, 'Category is required').max(100, 'Category too long'),
  transactionDate: z.string().datetime().or(z.date()),
  status: z.enum(['pending', 'completed', 'cancelled']).default('completed'),
  metadata: z.record(z.any()).optional(),
});

export const updateTransactionSchema = createTransactionSchema.partial();

export const transactionQuerySchema = z.object({
  page: z.string().transform(Number).default('1'),
  limit: z.string().transform(Number).default('20'),
  accountId: z.string().uuid().optional(),
  category: z.string().optional(),
  type: z.enum(['income', 'expense']).optional(),
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),
  status: z.enum(['pending', 'completed', 'cancelled']).optional(),
});

export type CreateTransactionRequest = z.infer<typeof createTransactionSchema>;
export type UpdateTransactionRequest = z.infer<typeof updateTransactionSchema>;
export type TransactionQueryParams = z.infer<typeof transactionQuerySchema>;

// Budget types
export const createBudgetSchema = z.object({
  name: z.string().min(1, 'Budget name is required').max(100, 'Budget name too long'),
  amount: z.number().positive('Budget amount must be positive'),
  period: z.enum(['monthly', 'quarterly', 'yearly'], { errorMap: () => ({ message: 'Invalid period' }) }),
  startDate: z.string().datetime().or(z.date()),
  endDate: z.string().datetime().or(z.date()),
  isActive: z.boolean().default(true),
});

export const updateBudgetSchema = createBudgetSchema.partial();

export const budgetQuerySchema = z.object({
  page: z.string().transform(Number).default('1'),
  limit: z.string().transform(Number).default('20'),
  isActive: z.string().transform(val => val === 'true').optional(),
  period: z.enum(['monthly', 'quarterly', 'yearly']).optional(),
});

export type CreateBudgetRequest = z.infer<typeof createBudgetSchema>;
export type UpdateBudgetRequest = z.infer<typeof updateBudgetSchema>;
export type BudgetQueryParams = z.infer<typeof budgetQuerySchema>;

// Account types
export const createAccountSchema = z.object({
  name: z.string().min(1, 'Account name is required').max(100, 'Account name too long'),
  type: z.enum(['checking', 'savings', 'credit', 'investment', 'other'], { errorMap: () => ({ message: 'Invalid account type' }) }),
  balance: z.number(),
  currency: z.string().length(3, 'Currency must be 3 characters').default('USD'),
  isActive: z.boolean().default(true),
});

export const updateAccountSchema = createAccountSchema.partial();

export const accountQuerySchema = z.object({
  page: z.string().transform(Number).default('1'),
  limit: z.string().transform(Number).default('20'),
  type: z.enum(['checking', 'savings', 'credit', 'investment', 'other']).optional(),
  isActive: z.string().transform(val => val === 'true').optional(),
});

export type CreateAccountRequest = z.infer<typeof createAccountSchema>;
export type UpdateAccountRequest = z.infer<typeof updateAccountSchema>;
export type AccountQueryParams = z.infer<typeof accountQuerySchema>;

// Report types
export const reportQuerySchema = z.object({
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),
  accountIds: z.string().transform(val => val.split(',')).optional(),
  categories: z.string().transform(val => val.split(',')).optional(),
  transactionTypes: z.string().transform(val => val.split(',') as ('income' | 'expense')[]).optional(),
});

export type ReportQueryParams = z.infer<typeof reportQuerySchema>;

// Pagination types
export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}

// API Response types
export interface ApiResponse<T = any> {
  message: string;
  data?: T;
  error?: string;
  statusCode?: number;
}

export interface TransactionResponse {
  id: string;
  accountId: string;
  description: string;
  amount: number | string;
  type: 'income' | 'expense';
  category: string;
  transactionDate: Date;
  status: 'pending' | 'completed' | 'cancelled';
  metadata?: Record<string, any>;
  createdAt: Date;
  updatedAt: Date;
}

export interface BudgetResponse {
  id: string;
  name: string;
  amount: number | string;
  period: 'monthly' | 'quarterly' | 'yearly';
  startDate: Date;
  endDate: Date;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface AccountResponse {
  id: string;
  name: string;
  type: 'checking' | 'savings' | 'credit' | 'investment' | 'other';
  balance: number | string;
  currency: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface FinancialReportResponse {
  metrics: {
    totalIncome: number;
    totalExpenses: number;
    netIncome: number;
    savingsRate: number;
    averageMonthlyIncome: number;
    averageMonthlyExpenses: number;
    topExpenseCategories: Array<{ category: string; amount: number; percentage: number }>;
    incomeTrend: number;
    expenseTrend: number;
    budgetUtilization: number;
    emergencyFundStatus: number;
    debtToIncomeRatio: number;
  };
  cashFlow: {
    monthlyCashFlow: Array<{ month: string; income: number; expenses: number; net: number }>;
    cashFlowTrend: 'increasing' | 'decreasing' | 'stable';
    volatilityIndex: number;
    liquidityRatio: number;
  };
  budgetAnalyses: Array<{
    budgetId: string;
    budgetName: string;
    allocatedAmount: number;
    spentAmount: number;
    remainingAmount: number;
    utilizationPercentage: number;
    categoryBreakdown: Array<{ category: string; allocated: number; spent: number; remaining: number }>;
    status: 'on-track' | 'over-budget' | 'under-budget';
  }>;
  accountBalances: Record<string, number>;
  recentTransactions: TransactionResponse[];
  categoryBreakdown: Array<{ category: string; total: number; count: number; percentage: number }>;
  monthlyTrends: Array<{ month: string; income: number; expenses: number; net: number }>;
}

export interface SummaryReportResponse {
  totalBalance: number;
  monthlyIncome: number;
  monthlyExpenses: number;
  monthlyNet: number;
  topCategories: Array<{ category: string; amount: number }>;
  budgetStatus: Array<{ name: string; status: string; utilization: number }>;
}
