import { FinanceCalculator } from '../../../src/services/finance/calculator';
import { Prisma } from '@prisma/client';

type Transaction = Prisma.TransactionGetPayload<{}>;
type Account = Prisma.AccountGetPayload<{}>;
type Budget = Prisma.BudgetGetPayload<{}>;

// Helper function to create Decimal values
const createDecimal = (value: number) => new Prisma.Decimal(value);

describe('FinanceCalculator', () => {
  const mockTransactions: Transaction[] = [
    {
      id: '1',
      tenantId: 'tenant1',
      accountId: 'account1',
      userId: 'user1',
      description: 'Salary',
      amount: createDecimal(5000),
      type: 'income',
      category: 'Salary',
      transactionDate: new Date('2024-01-15'),
      status: 'completed',
      metadata: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    {
      id: '2',
      tenantId: 'tenant1',
      accountId: 'account1',
      userId: 'user1',
      description: 'Grocery Shopping',
      amount: createDecimal(250),
      type: 'expense',
      category: 'Food & Dining',
      transactionDate: new Date('2024-01-18'),
      status: 'completed',
      metadata: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    {
      id: '3',
      tenantId: 'tenant1',
      accountId: 'account1',
      userId: 'user1',
      description: 'Gas Station',
      amount: createDecimal(45),
      type: 'expense',
      category: 'Transportation',
      transactionDate: new Date('2024-01-19'),
      status: 'completed',
      metadata: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  ];

  const mockAccounts: Account[] = [
    {
      id: 'account1',
      tenantId: 'tenant1',
      userId: 'user1',
      name: 'Main Checking',
      type: 'checking',
      balance: createDecimal(5000),
      currency: 'USD',
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  ];

  const mockBudgets: Budget[] = [
    {
      id: 'budget1',
      tenantId: 'tenant1',
      userId: 'user1',
      name: 'Monthly Budget',
      amount: createDecimal(3000),
      period: 'monthly',
      startDate: new Date('2024-01-01'),
      endDate: new Date('2024-01-31'),
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  ];

  describe('calculateFinancialMetrics', () => {
    it('should calculate correct financial metrics', () => {
      const metrics = FinanceCalculator.calculateFinancialMetrics(
        mockTransactions,
        mockAccounts,
        mockBudgets
      );

      expect(metrics.totalIncome).toBe(5000);
      expect(metrics.totalExpenses).toBe(295); // 250 + 45
      expect(metrics.netIncome).toBe(4705); // 5000 - 295
      expect(metrics.savingsRate).toBe(94.1); // (4705 / 5000) * 100
      expect(metrics.topExpenseCategories).toHaveLength(2);
      expect(metrics.topExpenseCategories[0].category).toBe('Food & Dining');
      expect(metrics.topExpenseCategories[0].amount).toBe(250);
    });

    it('should handle empty transactions', () => {
      const metrics = FinanceCalculator.calculateFinancialMetrics(
        [],
        mockAccounts,
        mockBudgets
      );

      expect(metrics.totalIncome).toBe(0);
      expect(metrics.totalExpenses).toBe(0);
      expect(metrics.netIncome).toBe(0);
      expect(metrics.savingsRate).toBe(0);
    });

    it('should calculate emergency fund status correctly', () => {
      const metrics = FinanceCalculator.calculateFinancialMetrics(
        mockTransactions,
        mockAccounts,
        mockBudgets
      );

      // Average monthly expenses: 295 (only one month of data)
      // Emergency fund target: 295 * 6 = 1770
      // Current balance: 5000
      // Emergency fund status: (5000 / 1770) * 100 = 282.5%
      expect(metrics.emergencyFundStatus).toBeGreaterThan(100);
    });
  });

  describe('analyzeCashFlow', () => {
    it('should analyze cash flow correctly', () => {
      const cashFlow = FinanceCalculator.analyzeCashFlow(mockTransactions);

      expect(cashFlow.monthlyCashFlow).toHaveLength(1);
      expect(cashFlow.monthlyCashFlow[0].income).toBe(5000);
      expect(cashFlow.monthlyCashFlow[0].expenses).toBe(295);
      expect(cashFlow.monthlyCashFlow[0].net).toBe(4705);
      expect(cashFlow.cashFlowTrend).toBe('stable'); // Only one month of data
      expect(cashFlow.volatilityIndex).toBe(0); // Only one data point
    });

    it('should handle empty transactions', () => {
      const cashFlow = FinanceCalculator.analyzeCashFlow([]);

      expect(cashFlow.monthlyCashFlow).toHaveLength(0);
      expect(cashFlow.cashFlowTrend).toBe('stable');
      expect(cashFlow.volatilityIndex).toBe(0);
    });
  });

  describe('analyzeBudget', () => {
    it('should analyze budget correctly', () => {
      const budget = mockBudgets[0];
      const analysis = FinanceCalculator.analyzeBudget(budget, mockTransactions);

      expect(analysis.budgetId).toBe(budget.id);
      expect(analysis.budgetName).toBe(budget.name);
      expect(analysis.allocatedAmount).toBe(3000);
      expect(analysis.spentAmount).toBe(295); // Only expenses in budget period
      expect(analysis.remainingAmount).toBe(2705); // 3000 - 295
      expect(analysis.utilizationPercentage).toBe(9.83); // (295 / 3000) * 100
      expect(analysis.status).toBe('under-budget'); // Less than 80% utilized
    });

    it('should handle budget with no transactions', () => {
      const budget = mockBudgets[0];
      const analysis = FinanceCalculator.analyzeBudget(budget, []);

      expect(analysis.spentAmount).toBe(0);
      expect(analysis.remainingAmount).toBe(3000);
      expect(analysis.utilizationPercentage).toBe(0);
      expect(analysis.status).toBe('under-budget');
    });
  });

  describe('calculateRunningBalance', () => {
    it('should calculate running balance correctly', () => {
      const balances = FinanceCalculator.calculateRunningBalance(mockTransactions);

      expect(balances.get('account1')).toBe(4705); // 5000 income - 295 expenses
    });

    it('should handle empty transactions', () => {
      const balances = FinanceCalculator.calculateRunningBalance([]);

      expect(balances.size).toBe(0);
    });
  });
});
