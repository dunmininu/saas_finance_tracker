import { z } from 'zod';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// Validation schemas
export const transactionSchema = z.object({
  accountId: z.string().uuid('Invalid account ID'),
  description: z.string().min(1, 'Description is required').max(255, 'Description too long'),
  amount: z.number().positive('Amount must be positive'),
  type: z.enum(['income', 'expense'], { errorMap: () => ({ message: 'Type must be income or expense' }) }),
  category: z.string().min(1, 'Category is required').max(100, 'Category too long'),
  transactionDate: z.date(),
  status: z.enum(['pending', 'completed', 'cancelled']).default('completed'),
  metadata: z.record(z.any()).optional(),
});

export const budgetSchema = z.object({
  name: z.string().min(1, 'Budget name is required').max(100, 'Budget name too long'),
  amount: z.number().positive('Budget amount must be positive'),
  period: z.enum(['monthly', 'quarterly', 'yearly'], { errorMap: () => ({ message: 'Invalid period' }) }),
  startDate: z.date(),
  endDate: z.date(),
  isActive: z.boolean().default(true),
});

export const accountSchema = z.object({
  name: z.string().min(1, 'Account name is required').max(100, 'Account name too long'),
  type: z.enum(['checking', 'savings', 'credit', 'investment', 'other'], { errorMap: () => ({ message: 'Invalid account type' }) }),
  balance: z.number(),
  currency: z.string().length(3, 'Currency must be 3 characters').default('USD'),
  isActive: z.boolean().default(true),
});

export class FinanceValidator {
  /**
   * Validate transaction data
   */
  static validateTransaction(data: any, tenantId: string) {
    const validatedData = transactionSchema.parse(data);
    
    // Additional business logic validation
    this.validateTransactionBusinessRules(validatedData, tenantId);
    
    return validatedData;
  }

  /**
   * Validate budget data
   */
  static validateBudget(data: any, tenantId: string) {
    const validatedData = budgetSchema.parse(data);
    
    // Additional business logic validation
    this.validateBudgetBusinessRules(validatedData, tenantId);
    
    return validatedData;
  }

  /**
   * Validate account data
   */
  static validateAccount(data: any, tenantId: string) {
    const validatedData = accountSchema.parse(data);
    
    // Additional business logic validation
    this.validateAccountBusinessRules(validatedData, tenantId);
    
    return validatedData;
  }

  /**
   * Validate transaction business rules
   */
  private static async validateTransactionBusinessRules(data: any, tenantId: string) {
    // Check if account exists and belongs to tenant
    const account = await prisma.account.findFirst({
      where: {
        id: data.accountId,
        tenantId,
        isActive: true,
      },
    });

    if (!account) {
      throw new Error('Account not found or inactive');
    }

    // Validate transaction date is not in the future
    if (data.transactionDate > new Date()) {
      throw new Error('Transaction date cannot be in the future');
    }

    // Validate amount is reasonable (not too large)
    if (data.amount > 1000000) {
      throw new Error('Transaction amount is too large');
    }

    // Validate category is not empty or too long
    if (!data.category.trim()) {
      throw new Error('Category cannot be empty');
    }

    // Validate description is not empty
    if (!data.description.trim()) {
      throw new Error('Description cannot be empty');
    }
  }

  /**
   * Validate budget business rules
   */
  private static async validateBudgetBusinessRules(data: any, tenantId: string) {
    // Check if budget name is unique for the tenant
    const existingBudget = await prisma.budget.findFirst({
      where: {
        name: data.name,
        tenantId,
        isActive: true,
      },
    });

    if (existingBudget) {
      throw new Error('Budget with this name already exists');
    }

    // Validate date range
    if (data.startDate >= data.endDate) {
      throw new Error('Start date must be before end date');
    }

    // Validate budget amount is reasonable
    if (data.amount > 1000000) {
      throw new Error('Budget amount is too large');
    }

    // Validate period consistency with date range
    const daysDiff = Math.ceil((data.endDate.getTime() - data.startDate.getTime()) / (1000 * 60 * 60 * 24));
    
    switch (data.period) {
      case 'monthly':
        if (daysDiff < 28 || daysDiff > 31) {
          throw new Error('Monthly budget should cover approximately 30 days');
        }
        break;
      case 'quarterly':
        if (daysDiff < 85 || daysDiff > 95) {
          throw new Error('Quarterly budget should cover approximately 90 days');
        }
        break;
      case 'yearly':
        if (daysDiff < 360 || daysDiff > 370) {
          throw new Error('Yearly budget should cover approximately 365 days');
        }
        break;
    }
  }

  /**
   * Validate account business rules
   */
  private static async validateAccountBusinessRules(data: any, tenantId: string) {
    // Check if account name is unique for the tenant
    const existingAccount = await prisma.account.findFirst({
      where: {
        name: data.name,
        tenantId,
        isActive: true,
      },
    });

    if (existingAccount) {
      throw new Error('Account with this name already exists');
    }

    // Validate balance is reasonable
    if (Math.abs(data.balance) > 1000000) {
      throw new Error('Account balance is too large');
    }

    // Validate currency format
    if (!/^[A-Z]{3}$/.test(data.currency)) {
      throw new Error('Currency must be a 3-letter ISO code');
    }
  }

  /**
   * Validate bulk transaction import
   */
  static validateBulkTransactions(transactions: any[], tenantId: string) {
    const errors: Array<{ index: number; error: string }> = [];
    
    transactions.forEach((transaction, index) => {
      try {
        this.validateTransaction(transaction, tenantId);
      } catch (error) {
        errors.push({
          index,
          error: error instanceof Error ? error.message : 'Validation failed',
        });
      }
    });

    if (errors.length > 0) {
      throw new Error(`Bulk import validation failed: ${JSON.stringify(errors)}`);
    }

    return transactions.map(t => transactionSchema.parse(t));
  }

  /**
   * Validate financial data consistency
   */
  static async validateDataConsistency(tenantId: string): Promise<{
    isValid: boolean;
    issues: string[];
  }> {
    const issues: string[] = [];

    // Check for orphaned transactions
    const orphanedTransactions = await prisma.transaction.findMany({
      where: {
        tenantId,
        account: null,
      },
    });

    if (orphanedTransactions.length > 0) {
      issues.push(`Found ${orphanedTransactions.length} transactions without valid accounts`);
    }

    // Check for negative account balances
    const accounts = await prisma.account.findMany({
      where: { tenantId },
    });

    for (const account of accounts) {
      const transactions = await prisma.transaction.findMany({
        where: { accountId: account.id },
        orderBy: { transactionDate: 'asc' },
      });

      let runningBalance = Number(account.balance);
      
      for (const transaction of transactions) {
        if (transaction.type === 'income') {
          runningBalance += Number(transaction.amount);
        } else {
          runningBalance -= Number(transaction.amount);
        }
      }

      if (runningBalance < 0) {
        issues.push(`Account ${account.name} has negative balance: ${runningBalance}`);
      }
    }

    // Check for overlapping budgets
    const budgets = await prisma.budget.findMany({
      where: { tenantId, isActive: true },
    });

    for (let i = 0; i < budgets.length; i++) {
      for (let j = i + 1; j < budgets.length; j++) {
        const budget1 = budgets[i];
        const budget2 = budgets[j];
        
        if (
          budget1.startDate < budget2.endDate &&
          budget1.endDate > budget2.startDate
        ) {
          issues.push(`Overlapping budgets: ${budget1.name} and ${budget2.name}`);
        }
      }
    }

    return {
      isValid: issues.length === 0,
      issues,
    };
  }
}
