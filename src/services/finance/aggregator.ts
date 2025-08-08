import { PrismaClient, Prisma } from '@prisma/client';

type Transaction = Prisma.TransactionGetPayload<{}>;
type Account = Prisma.AccountGetPayload<{}>;
type Budget = Prisma.BudgetGetPayload<{}>;
import { FinanceCalculator, FinancialMetrics, CashFlowAnalysis, BudgetAnalysis } from './calculator';

const prisma = new PrismaClient();

export interface AggregatedFinancialData {
  metrics: FinancialMetrics;
  cashFlow: CashFlowAnalysis;
  budgetAnalyses: BudgetAnalysis[];
  accountBalances: Map<string, number>;
  recentTransactions: Transaction[];
  categoryBreakdown: Array<{ category: string; total: number; count: number; percentage: number }>;
  monthlyTrends: Array<{ month: string; income: number; expenses: number; net: number }>;
}

export interface ReportFilters {
  startDate?: Date;
  endDate?: Date;
  accountIds?: string[];
  categories?: string[];
  transactionTypes?: ('income' | 'expense')[];
}

export class FinanceAggregator {
  /**
   * Aggregate comprehensive financial data for a tenant
   */
  static async aggregateTenantData(
    tenantId: string,
    filters: ReportFilters = {}
  ): Promise<AggregatedFinancialData> {
    // Build where clause for tenant isolation
    const whereClause: any = { tenantId };
    
    // Apply date filters
    if (filters.startDate || filters.endDate) {
      whereClause.transactionDate = {};
      if (filters.startDate) whereClause.transactionDate.gte = filters.startDate;
      if (filters.endDate) whereClause.transactionDate.lte = filters.endDate;
    }

    // Apply account filters
    if (filters.accountIds && filters.accountIds.length > 0) {
      whereClause.accountId = { in: filters.accountIds };
    }

    // Apply category filters
    if (filters.categories && filters.categories.length > 0) {
      whereClause.category = { in: filters.categories };
    }

    // Apply transaction type filters
    if (filters.transactionTypes && filters.transactionTypes.length > 0) {
      whereClause.type = { in: filters.transactionTypes };
    }

    // Fetch all required data
    const [transactions, accounts, budgets] = await Promise.all([
      prisma.transaction.findMany({
        where: whereClause,
        orderBy: { transactionDate: 'desc' },
      }),
      prisma.account.findMany({
        where: { tenantId },
      }),
      prisma.budget.findMany({
        where: { tenantId },
      }),
    ]);

    // Calculate metrics
    const metrics = FinanceCalculator.calculateFinancialMetrics(transactions, accounts, budgets);
    const cashFlow = FinanceCalculator.analyzeCashFlow(transactions);
    const accountBalances = FinanceCalculator.calculateRunningBalance(transactions);

    // Analyze budgets
    const budgetAnalyses = budgets.map(budget => 
      FinanceCalculator.analyzeBudget(budget, transactions)
    );

    // Get recent transactions
    const recentTransactions = transactions.slice(0, 10);

    // Calculate category breakdown
    const categoryBreakdown = this.calculateCategoryBreakdown(transactions);

    // Calculate monthly trends
    const monthlyTrends = this.calculateMonthlyTrends(transactions);

    return {
      metrics,
      cashFlow,
      budgetAnalyses,
      accountBalances,
      recentTransactions,
      categoryBreakdown,
      monthlyTrends,
    };
  }

  /**
   * Generate summary report for dashboard
   */
  static async generateSummaryReport(tenantId: string): Promise<{
    totalBalance: number;
    monthlyIncome: number;
    monthlyExpenses: number;
    monthlyNet: number;
    topCategories: Array<{ category: string; amount: number }>;
    budgetStatus: Array<{ name: string; status: string; utilization: number }>;
  }> {
    const currentMonth = new Date();
    const startOfMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1);
    const endOfMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0);

    const filters: ReportFilters = {
      startDate: startOfMonth,
      endDate: endOfMonth,
    };

    const data = await this.aggregateTenantData(tenantId, filters);

    // Calculate total balance across all accounts
    const totalBalance = Array.from(data.accountBalances.values()).reduce((sum, balance) => sum + balance, 0);

    // Get current month's data
    const currentMonthData = data.monthlyTrends.find(trend => 
      trend.month === currentMonth.toISOString().slice(0, 7)
    );

    const monthlyIncome = currentMonthData?.income || 0;
    const monthlyExpenses = currentMonthData?.expenses || 0;
    const monthlyNet = monthlyIncome - monthlyExpenses;

    // Top expense categories
    const topCategories = data.metrics.topExpenseCategories
      .slice(0, 3)
      .map(cat => ({ category: cat.category, amount: cat.amount }));

    // Budget status summary
    const budgetStatus = data.budgetAnalyses
      .slice(0, 5)
      .map(budget => ({
        name: budget.budgetName,
        status: budget.status,
        utilization: budget.utilizationPercentage,
      }));

    return {
      totalBalance,
      monthlyIncome,
      monthlyExpenses,
      monthlyNet,
      topCategories,
      budgetStatus,
    };
  }

  /**
   * Generate comparative analysis
   */
  static async generateComparativeAnalysis(
    tenantId: string,
    period1: { start: Date; end: Date },
    period2: { start: Date; end: Date }
  ): Promise<{
    period1: AggregatedFinancialData;
    period2: AggregatedFinancialData;
    comparison: {
      incomeChange: number;
      expenseChange: number;
      netChange: number;
      savingsRateChange: number;
    };
  }> {
    const [period1Data, period2Data] = await Promise.all([
      this.aggregateTenantData(tenantId, { startDate: period1.start, endDate: period1.end }),
      this.aggregateTenantData(tenantId, { startDate: period2.start, endDate: period2.end }),
    ]);

    const comparison = {
      incomeChange: this.calculatePercentageChange(
        period1Data.metrics.totalIncome,
        period2Data.metrics.totalIncome
      ),
      expenseChange: this.calculatePercentageChange(
        period1Data.metrics.totalExpenses,
        period2Data.metrics.totalExpenses
      ),
      netChange: this.calculatePercentageChange(
        period1Data.metrics.netIncome,
        period2Data.metrics.netIncome
      ),
      savingsRateChange: period2Data.metrics.savingsRate - period1Data.metrics.savingsRate,
    };

    return {
      period1: period1Data,
      period2: period2Data,
      comparison,
    };
  }

  /**
   * Calculate category breakdown
   */
  private static calculateCategoryBreakdown(transactions: Transaction[]): Array<{
    category: string;
    total: number;
    count: number;
    percentage: number;
  }> {
    const categoryMap = new Map<string, { total: number; count: number }>();

    transactions.forEach(transaction => {
      const current = categoryMap.get(transaction.category) || { total: 0, count: 0 };
      current.total += Number(transaction.amount);
      current.count += 1;
      categoryMap.set(transaction.category, current);
    });

    const totalAmount = transactions.reduce((sum, t) => sum + Number(t.amount), 0);

    return Array.from(categoryMap.entries())
      .map(([category, data]) => ({
        category,
        total: data.total,
        count: data.count,
        percentage: totalAmount > 0 ? (data.total / totalAmount) * 100 : 0,
      }))
      .sort((a, b) => b.total - a.total);
  }

  /**
   * Calculate monthly trends
   */
  private static calculateMonthlyTrends(transactions: Transaction[]): Array<{
    month: string;
    income: number;
    expenses: number;
    net: number;
  }> {
    const monthlyData = new Map<string, { income: number; expenses: number }>();

    transactions.forEach(transaction => {
      const month = new Date(transaction.transactionDate).toISOString().slice(0, 7);
      const current = monthlyData.get(month) || { income: 0, expenses: 0 };
      
      if (transaction.type === 'income') {
        current.income += Number(transaction.amount);
      } else {
        current.expenses += Number(transaction.amount);
      }
      
      monthlyData.set(month, current);
    });

    return Array.from(monthlyData.entries())
      .map(([month, data]) => ({
        month,
        income: data.income,
        expenses: data.expenses,
        net: data.income - data.expenses,
      }))
      .sort((a, b) => a.month.localeCompare(b.month));
  }

  /**
   * Calculate percentage change between two values
   */
  private static calculatePercentageChange(oldValue: number, newValue: number): number {
    if (oldValue === 0) return newValue === 0 ? 0 : 100;
    return ((newValue - oldValue) / oldValue) * 100;
  }
}
