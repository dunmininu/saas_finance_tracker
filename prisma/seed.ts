import { PrismaClient } from '@prisma/client';
import { hashPassword } from '../src/utils/crypto.utils';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seeding...');

  // Create sample tenant
  const tenant = await prisma.tenant.create({
    data: {
      name: 'Sample Finance Company',
      slug: 'sample-finance-company',
    },
  });

  console.log('✅ Created tenant:', tenant.name);

  // Create admin user
  const adminPassword = await hashPassword('Admin123!');
  const adminUser = await prisma.user.create({
    data: {
      email: 'admin@finance-tracker.com',
      passwordHash: adminPassword,
      firstName: 'Admin',
      lastName: 'User',
      role: 'admin',
      tenantId: tenant.id,
      isActive: true,
    },
  });

  console.log('✅ Created admin user:', adminUser.email);

  // Create regular user
  const userPassword = await hashPassword('User123!');
  const regularUser = await prisma.user.create({
    data: {
      email: 'user@finance-tracker.com',
      passwordHash: userPassword,
      firstName: 'Regular',
      lastName: 'User',
      role: 'user',
      tenantId: tenant.id,
      isActive: true,
    },
  });

  console.log('✅ Created regular user:', regularUser.email);

  // Create sample accounts
  const accounts = await Promise.all([
    prisma.account.create({
      data: {
        name: 'Main Checking',
        type: 'checking',
        balance: 5000.00,
        currency: 'USD',
        tenantId: tenant.id,
        userId: adminUser.id,
        isActive: true,
      },
    }),
    prisma.account.create({
      data: {
        name: 'Savings Account',
        type: 'savings',
        balance: 15000.00,
        currency: 'USD',
        tenantId: tenant.id,
        userId: adminUser.id,
        isActive: true,
      },
    }),
    prisma.account.create({
      data: {
        name: 'Credit Card',
        type: 'credit',
        balance: -2500.00,
        currency: 'USD',
        tenantId: tenant.id,
        userId: adminUser.id,
        isActive: true,
      },
    }),
  ]);

  console.log('✅ Created accounts:', accounts.map(a => a.name));

  // Create sample transactions
  const transactions = await Promise.all([
    // Income transactions
    prisma.transaction.create({
      data: {
        accountId: accounts[0].id,
        userId: adminUser.id,
        tenantId: tenant.id,
        description: 'Salary Payment',
        amount: 5000.00,
        type: 'income',
        category: 'Salary',
        transactionDate: new Date('2024-01-15'),
        status: 'completed',
      },
    }),
    prisma.transaction.create({
      data: {
        accountId: accounts[0].id,
        userId: adminUser.id,
        tenantId: tenant.id,
        description: 'Freelance Project',
        amount: 1500.00,
        type: 'income',
        category: 'Freelance',
        transactionDate: new Date('2024-01-20'),
        status: 'completed',
      },
    }),
    // Expense transactions
    prisma.transaction.create({
      data: {
        accountId: accounts[0].id,
        userId: adminUser.id,
        tenantId: tenant.id,
        description: 'Grocery Shopping',
        amount: 250.00,
        type: 'expense',
        category: 'Food & Dining',
        transactionDate: new Date('2024-01-18'),
        status: 'completed',
      },
    }),
    prisma.transaction.create({
      data: {
        accountId: accounts[0].id,
        userId: adminUser.id,
        tenantId: tenant.id,
        description: 'Gas Station',
        amount: 45.00,
        type: 'expense',
        category: 'Transportation',
        transactionDate: new Date('2024-01-19'),
        status: 'completed',
      },
    }),
    prisma.transaction.create({
      data: {
        accountId: accounts[0].id,
        userId: adminUser.id,
        tenantId: tenant.id,
        description: 'Netflix Subscription',
        amount: 15.99,
        type: 'expense',
        category: 'Entertainment',
        transactionDate: new Date('2024-01-20'),
        status: 'completed',
      },
    }),
    prisma.transaction.create({
      data: {
        accountId: accounts[2].id,
        userId: adminUser.id,
        tenantId: tenant.id,
        description: 'Online Shopping',
        amount: 150.00,
        type: 'expense',
        category: 'Shopping',
        transactionDate: new Date('2024-01-21'),
        status: 'completed',
      },
    }),
    prisma.transaction.create({
      data: {
        accountId: accounts[0].id,
        userId: adminUser.id,
        tenantId: tenant.id,
        description: 'Restaurant Dinner',
        amount: 85.50,
        type: 'expense',
        category: 'Food & Dining',
        transactionDate: new Date('2024-01-22'),
        status: 'completed',
      },
    }),
    prisma.transaction.create({
      data: {
        accountId: accounts[0].id,
        userId: adminUser.id,
        tenantId: tenant.id,
        description: 'Utility Bill',
        amount: 120.00,
        type: 'expense',
        category: 'Utilities',
        transactionDate: new Date('2024-01-23'),
        status: 'completed',
      },
    }),
  ]);

  console.log('✅ Created transactions:', transactions.length);

  // Create sample budgets
  const budgets = await Promise.all([
    prisma.budget.create({
      data: {
        name: 'Monthly Budget',
        amount: 3000.00,
        period: 'monthly',
        startDate: new Date('2024-01-01'),
        endDate: new Date('2024-01-31'),
        tenantId: tenant.id,
        userId: adminUser.id,
        isActive: true,
      },
    }),
    prisma.budget.create({
      data: {
        name: 'Food & Dining Budget',
        amount: 500.00,
        period: 'monthly',
        startDate: new Date('2024-01-01'),
        endDate: new Date('2024-01-31'),
        tenantId: tenant.id,
        userId: adminUser.id,
        isActive: true,
      },
    }),
    prisma.budget.create({
      data: {
        name: 'Entertainment Budget',
        amount: 200.00,
        period: 'monthly',
        startDate: new Date('2024-01-01'),
        endDate: new Date('2024-01-31'),
        tenantId: tenant.id,
        userId: adminUser.id,
        isActive: true,
      },
    }),
  ]);

  console.log('✅ Created budgets:', budgets.map(b => b.name));

  // Create budget categories
  const budgetCategories = await Promise.all([
    prisma.budgetCategory.create({
      data: {
        budgetId: budgets[1].id,
        category: 'Food & Dining',
        amount: 500.00,
        spent: 335.50, // 250 + 85.50
      },
    }),
    prisma.budgetCategory.create({
      data: {
        budgetId: budgets[2].id,
        category: 'Entertainment',
        amount: 200.00,
        spent: 15.99, // Netflix
      },
    }),
  ]);

  console.log('✅ Created budget categories:', budgetCategories.length);

  // Create sample snapshots
  const snapshots = await Promise.all([
    prisma.snapshot.create({
      data: {
        accountId: accounts[0].id,
        tenantId: tenant.id,
        balance: 5000.00,
        snapshotDate: new Date('2024-01-15'),
        metadata: {
          note: 'After salary payment',
        },
      },
    }),
    prisma.snapshot.create({
      data: {
        accountId: accounts[1].id,
        tenantId: tenant.id,
        balance: 15000.00,
        snapshotDate: new Date('2024-01-15'),
        metadata: {
          note: 'Monthly savings snapshot',
        },
      },
    }),
  ]);

  console.log('✅ Created snapshots:', snapshots.length);

  console.log('🎉 Database seeding completed successfully!');
  console.log('\n📋 Sample Data Summary:');
  console.log(`- Tenant: ${tenant.name}`);
  console.log(`- Users: ${adminUser.email}, ${regularUser.email}`);
  console.log(`- Accounts: ${accounts.length}`);
  console.log(`- Transactions: ${transactions.length}`);
  console.log(`- Budgets: ${budgets.length}`);
  console.log(`- Budget Categories: ${budgetCategories.length}`);
  console.log(`- Snapshots: ${snapshots.length}`);
  console.log('\n🔑 Login Credentials:');
  console.log(`- Admin: admin@finance-tracker.com / Admin123!`);
  console.log(`- User: user@finance-tracker.com / User123!`);
}

main()
  .catch((e) => {
    console.error('❌ Error during seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
