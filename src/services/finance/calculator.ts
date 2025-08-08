import { Prisma } from '@prisma/client';

type Transaction = Prisma.TransactionGetPayload<{}>;
type Account = Prisma.AccountGetPayload<{}>;
type Budget = Prisma.BudgetGetPayload<{}>;

export interface FinancialMetrics {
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
}

export interface CashFlowAnalysis {
  monthlyCashFlow: Array<{ month: string; income: number; expenses: number; net: number }>;
  cashFlowTrend: 'increasing' | 'decreasing' | 'stable';
  volatilityIndex: number;
  liquidityRatio: number;
}

export interface BudgetAnalysis {
  budgetId: string;
  budgetName: string;
  allocatedAmount: number;
  spentAmount: number;
  remainingAmount: number;
  utilizationPercentage: number;
  categoryBreakdown: Array<{ category: string; allocated: number; spent: number; remaining: number }>;
  status: 'on-track' | 'over-budget' | 'under-budget';
}

export class FinanceCalculator {
  /**
   * Calculate comprehensive financial metrics
   */
  static calculateFinancialMetrics(
    transactions: Transaction[],
    accounts: Account[],
    budgets: Budget[]
  ): FinancialMetrics {
    const totalIncome = transactions
      .filter(t => t.type === 'income' && Number(t.amount) > 0)
      .reduce((sum, t) => sum + Number(t.amount), 0);

    const totalExpenses = transactions
      .filter(t => t.type === 'expense' && Number(t.amount) > 0)
      .reduce((sum, t) => sum + Number(t.amount), 0);

    const netIncome = totalIncome - totalExpenses;
    const savingsRate = totalIncome > 0 ? (netIncome / totalIncome) * 100 : 0;

    // Calculate monthly averages
    const monthlyData = this.groupTransactionsByMonth(transactions);
    const averageMonthlyIncome = monthlyData.length > 0 
      ? monthlyData.reduce((sum, month) => sum + month.income, 0) / monthlyData.length 
      : 0;
    const averageMonthlyExpenses = monthlyData.length > 0 
      ? monthlyData.reduce((sum, month) => sum + month.expenses, 0) / monthlyData.length 
      : 0;

    // Top expense categories
    const categoryTotals = new Map<string, number>();
    transactions
      .filter(t => t.type === 'expense')
      .forEach(t => {
        const current = categoryTotals.get(t.category) || 0;
        categoryTotals.set(t.category, current + Number(t.amount));
      });

    const topExpenseCategories = Array.from(categoryTotals.entries())
      .map(([category, amount]) => ({
        category,
        amount,
        percentage: totalExpenses > 0 ? (amount / totalExpenses) * 100 : 0,
      }))
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 5);

    // Calculate trends (simple linear regression)
    const incomeTrend = this.calculateTrend(monthlyData.map(m => m.income));
    const expenseTrend = this.calculateTrend(monthlyData.map(m => m.expenses));

    // Budget utilization
    const totalBudgeted = budgets.reduce((sum, b) => sum + Number(b.amount), 0);
    const budgetUtilization = totalBudgeted > 0 ? (totalExpenses / totalBudgeted) * 100 : 0;

    // Emergency fund status (6 months of expenses)
    const emergencyFundTarget = averageMonthlyExpenses * 6;
    const totalAccountBalance = accounts.reduce((sum, a) => sum + Number(a.balance), 0);
    const emergencyFundStatus = emergencyFundTarget > 0 ? (totalAccountBalance / emergencyFundTarget) * 100 : 0;

    // Debt to income ratio
    const debtToIncomeRatio = totalIncome > 0 ? (totalExpenses / totalIncome) * 100 : 0;

    return {
      totalIncome,
      totalExpenses,
      netIncome,
      savingsRate,
      averageMonthlyIncome,
      averageMonthlyExpenses,
      topExpenseCategories,
      incomeTrend,
      expenseTrend,
      budgetUtilization,
      emergencyFundStatus,
      debtToIncomeRatio,
    };
  }

  /**
   * Analyze cash flow patterns
   */
  static analyzeCashFlow(transactions: Transaction[]): CashFlowAnalysis {
    const monthlyData = this.groupTransactionsByMonth(transactions);
    
    const monthlyCashFlow = monthlyData.map(month => ({
      month: month.month,
      income: month.income,
      expenses: month.expenses,
      net: month.income - month.expenses,
    }));

    // Calculate cash flow trend
    const netCashFlows = monthlyCashFlow.map(m => m.net);
    const trend = this.calculateTrend(netCashFlows);
    const cashFlowTrend = trend > 0.05 ? 'increasing' : trend < -0.05 ? 'decreasing' : 'stable';

    // Calculate volatility index (standard deviation of net cash flow)
    const volatilityIndex = this.calculateVolatility(netCashFlows);

    // Calculate liquidity ratio (cash flow coverage)
    const avgMonthlyExpenses = monthlyData.reduce((sum, m) => sum + m.expenses, 0) / monthlyData.length;
    const avgMonthlyIncome = monthlyData.reduce((sum, m) => sum + m.income, 0) / monthlyData.length;
    const liquidityRatio = avgMonthlyExpenses > 0 ? avgMonthlyIncome / avgMonthlyExpenses : 0;

    return {
      monthlyCashFlow,
      cashFlowTrend,
      volatilityIndex,
      liquidityRatio,
    };
  }

  /**
   * Analyze budget performance
   */
  static analyzeBudget(
    budget: Budget,
    transactions: Transaction[]
  ): BudgetAnalysis {
    const budgetTransactions = transactions.filter(t => 
      t.transactionDate >= budget.startDate && 
      t.transactionDate <= budget.endDate
    );

    const spentAmount = budgetTransactions
      .filter(t => t.type === 'expense')
      .reduce((sum, t) => sum + Number(t.amount), 0);

    const remainingAmount = Number(budget.amount) - spentAmount;
    const utilizationPercentage = Number(budget.amount) > 0 ? (spentAmount / Number(budget.amount)) * 100 : 0;

    // Category breakdown
    const categoryBreakdown = this.calculateBudgetCategoryBreakdown(budgetTransactions, budget);

    // Determine budget status
    let status: 'on-track' | 'over-budget' | 'under-budget';
    if (utilizationPercentage > 100) {
      status = 'over-budget';
    } else if (utilizationPercentage < 80) {
      status = 'under-budget';
    } else {
      status = 'on-track';
    }

    return {
      budgetId: budget.id,
      budgetName: budget.name,
      allocatedAmount: Number(budget.amount),
      spentAmount,
      remainingAmount,
      utilizationPercentage,
      categoryBreakdown,
      status,
    };
  }

  /**
   * Calculate running balance for accounts
   */
  static calculateRunningBalance(transactions: Transaction[]): Map<string, number> {
    const accountBalances = new Map<string, number>();
    
    // Sort transactions by date
    const sortedTransactions = transactions.sort((a, b) => 
      new Date(a.transactionDate).getTime() - new Date(b.transactionDate).getTime()
    );

    sortedTransactions.forEach(transaction => {
      const currentBalance = accountBalances.get(transaction.accountId) || 0;
      const amount = transaction.type === 'income' ? Number(transaction.amount) : -Number(transaction.amount);
      accountBalances.set(transaction.accountId, currentBalance + amount);
    });

    return accountBalances;
  }

  /**
   * Group transactions by month for trend analysis
   */
  private static groupTransactionsByMonth(transactions: Transaction[]): Array<{
    month: string;
    income: number;
    expenses: number;
  }> {
    const monthlyData = new Map<string, { income: number; expenses: number }>();

    transactions.forEach(transaction => {
      const month = new Date(transaction.transactionDate).toISOString().slice(0, 7); // YYYY-MM
      const current = monthlyData.get(month) || { income: 0, expenses: 0 };
      
      if (transaction.type === 'income') {
        current.income += Number(transaction.amount);
      } else {
        current.expenses += Number(transaction.amount);
      }
      
      monthlyData.set(month, current);
    });

    return Array.from(monthlyData.entries())
      .map(([month, data]) => ({ month, ...data }))
      .sort((a, b) => a.month.localeCompare(b.month));
  }

  /**
   * Calculate simple linear trend
   */
  private static calculateTrend(values: number[]): number {
    if (values.length < 2) return 0;
    
    const n = values.length;
    const sumX = (n * (n - 1)) / 2;
    const sumY = values.reduce((sum, val) => sum + val, 0);
    const sumXY = values.reduce((sum, val, index) => sum + (index * val), 0);
    const sumX2 = values.reduce((sum, _, index) => sum + (index * index), 0);
    
    const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
    return slope;
  }

  /**
   * Calculate volatility (standard deviation)
   */
  private static calculateVolatility(values: number[]): number {
    if (values.length < 2) return 0;
    
    const mean = values.reduce((sum, val) => sum + val, 0) / values.length;
    const variance = values.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / values.length;
    return Math.sqrt(variance);
  }

  /**
   * Calculate budget category breakdown
   */
  private static calculateBudgetCategoryBreakdown(
    transactions: Transaction[],
    budget: Budget
  ): Array<{ category: string; allocated: number; spent: number; remaining: number }> {
    const categorySpent = new Map<string, number>();
    
    transactions
      .filter(t => t.type === 'expense')
      .forEach(t => {
        const current = categorySpent.get(t.category) || 0;
        categorySpent.set(t.category, current + Number(t.amount));
      });

    // For simplicity, assume equal allocation across categories
    // In a real implementation, you'd have budget categories table
    const totalBudget = Number(budget.amount);
    const categoryCount = categorySpent.size || 1;
    const allocatedPerCategory = totalBudget / categoryCount;

    return Array.from(categorySpent.entries()).map(([category, spent]) => ({
      category,
      allocated: allocatedPerCategory,
      spent,
      remaining: allocatedPerCategory - spent,
    }));
  }
}
