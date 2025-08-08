# SaaS Finance Tracker API

A comprehensive, multi-tenant SaaS finance tracking API built with Node.js, TypeScript, Express, and PostgreSQL. Features advanced financial analytics, budget management, and real-time reporting capabilities.

## Features

- **Multi-tenant Architecture**: Isolated data per tenant with row-level security
- **Advanced Financial Analytics**: Cash flow analysis, budget tracking, and KPI calculations
- **JWT Authentication**: Secure token-based authentication with refresh tokens
- **Comprehensive API**: Full CRUD operations for transactions, budgets, and accounts
- **Real-time Reporting**: Financial summaries, comparative analysis, and trend tracking
- **Type Safety**: Built with TypeScript for enhanced developer experience
- **Docker Support**: Containerized deployment with Docker Compose
- **Comprehensive Testing**: Unit and integration tests with Jest
- **API Documentation**: Auto-generated Swagger/OpenAPI documentation

## Architecture

### High-Level Components

```mermaid
graph TB
    subgraph "Client Layer"
        Web[Web App]
        Mobile[Mobile App]
    end
    
    subgraph "API Layer"
        API[Express API]
        Auth[Auth Service]
        Finance[Finance Service]
        Reports[Report Service]
    end
    
    subgraph "Data Layer"
        Prisma[Prisma ORM]
        Cache[Redis Cache]
    end
    
    subgraph "Database Layer"
        PostgreSQL[(PostgreSQL)]
        PgBouncer[PgBouncer]
    end
    
    Web --> API
    Mobile --> API
    API --> Auth
    API --> Finance
    API --> Reports
    Auth --> Prisma
    Finance --> Prisma
    Reports --> Prisma
    Prisma --> PostgreSQL
    API --> Cache
```

### Database Schema

The application uses a multi-tenant PostgreSQL database with the following key entities:

- **Tenants**: Multi-tenant isolation
- **Users**: Authentication and authorization
- **Accounts**: Financial accounts (checking, savings, credit, etc.)
- **Transactions**: Income and expense records
- **Budgets**: Budget planning and tracking
- **Snapshots**: Historical balance tracking

## Tech Stack

- **Runtime**: Node.js 20 LTS
- **Framework**: Express.js 4.19+
- **Language**: TypeScript 5.6+
- **Database**: PostgreSQL 15
- **ORM**: Prisma 5.10+
- **Authentication**: JWT (access + refresh tokens)
- **Validation**: Zod 3.23+
- **Testing**: Jest 29.7+ + Supertest 7.0+
- **Documentation**: Swagger/OpenAPI
- **Containerization**: Docker + Docker Compose
- **Caching**: Redis 4.6+
- **Logging**: Pino 9.5+
- **Security**: Helmet 8.0+, Rate Limiting, CORS
- **Linting**: ESLint 9.17+ (Flat Config)
- **Formatting**: Prettier 3.3+

## Quick Start

### Prerequisites

- Node.js 20+
- Docker and Docker Compose
- PostgreSQL 15 (if running locally)

### Using Docker (Recommended)

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd saas_finance_tracker
   ```

2. **Copy environment file**
   ```bash
   cp env.example .env
   ```

3. **Start the application**
   ```bash
   docker-compose up -d
   ```

4. **Run database migrations**
   ```bash
   docker-compose exec api npm run db:migrate
   ```

5. **Seed the database**
   ```bash
   docker-compose exec api npm run db:seed
   ```

6. **Access the application**
   - API: http://localhost:3000
   - API Documentation: http://localhost:3000/api-docs
   - Health Check: http://localhost:3000/health
   - pgAdmin: http://localhost:5050 (admin@finance-tracker.com / admin123)
   - Redis Commander: http://localhost:8081

### Local Development

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Set up environment variables**
   ```bash
   cp env.example .env
   # Edit .env with your configuration
   ```

3. **Generate Prisma client**
   ```bash
   npm run db:generate
   ```

4. **Run database migrations**
   ```bash
   npm run db:migrate
   ```

5. **Seed the database**
   ```bash
   npm run db:seed
   ```

6. **Start development server**
   ```bash
   npm run dev
   ```

## Authentication

The API uses JWT-based authentication with access and refresh tokens.

### Sample Login Credentials

After seeding the database, you can use these credentials:

- **Admin User**: `admin@finance-tracker.com` / `Admin123!`
- **Regular User**: `user@finance-tracker.com` / `User123!`

### Authentication Flow

1. **Register**: `POST /api/v1/auth/register`
2. **Login**: `POST /api/v1/auth/login`
3. **Refresh Token**: `POST /api/v1/auth/refresh`
4. **Logout**: `POST /api/v1/auth/logout`

## API Documentation

### Base URL
```
http://localhost:3000/api/v1
```

### Key Endpoints

#### Authentication
- `POST /auth/register` - Register new user and tenant
- `POST /auth/login` - User login
- `POST /auth/refresh` - Refresh access token
- `POST /auth/logout` - User logout
- `GET /auth/profile` - Get user profile

#### Transactions
- `GET /transactions` - List transactions (with pagination and filters)
- `POST /transactions` - Create new transaction
- `GET /transactions/:id` - Get specific transaction
- `PUT /transactions/:id` - Update transaction
- `DELETE /transactions/:id` - Delete transaction

#### Budgets
- `GET /budgets` - List budgets
- `POST /budgets` - Create new budget
- `GET /budgets/:id` - Get specific budget
- `PUT /budgets/:id` - Update budget
- `DELETE /budgets/:id` - Delete budget
- `GET /budgets/:id/analysis` - Get budget analysis

#### Reports
- `GET /reports/summary` - Financial summary report
- `GET /reports/comprehensive` - Comprehensive financial report
- `GET /reports/cash-flow` - Cash flow analysis
- `GET /reports/budget-performance` - Budget performance analysis
- `GET /reports/comparative` - Comparative analysis between periods

### Request/Response Examples

#### Create Transaction
```bash
curl -X POST http://localhost:3000/api/v1/transactions \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "accountId": "account-id",
    "description": "Grocery Shopping",
    "amount": 150.00,
    "type": "expense",
    "category": "Food & Dining",
    "transactionDate": "2024-01-15T10:00:00Z"
  }'
```

#### Get Financial Summary
```bash
curl -X GET http://localhost:3000/api/v1/reports/summary \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

## Testing

### Run Tests
```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Run tests with coverage
npm run test:coverage

# Run specific test file
npm test -- tests/unit/services/finance-calculator.test.ts
```

### Test Structure
- **Unit Tests**: `tests/unit/` - Service and utility function tests
- **Integration Tests**: `tests/integration/` - API endpoint tests
- **Test Setup**: `tests/setup.ts` - Global test configuration

## Deployment

### Docker Deployment

1. **Build the image**
   ```bash
   docker build -t saas-finance-tracker .
   ```

2. **Run with Docker Compose**
   ```bash
   docker-compose up -d
   ```

### Environment Variables

Required environment variables:

```bash
# Application
NODE_ENV=production
PORT=3000

# Database
DATABASE_URL=postgresql://user:password@host:5432/database

# JWT
JWT_SECRET=your-super-secret-jwt-key
JWT_REFRESH_SECRET=your-super-secret-refresh-key

# Redis
REDIS_URL=redis://host:6379

# Security
BCRYPT_SALT_ROUNDS=12
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
```

## Financial Analytics

The application provides comprehensive financial analytics:

### Key Metrics
- **Total Income/Expenses**: Aggregate financial flows
- **Net Income**: Income minus expenses
- **Savings Rate**: Percentage of income saved
- **Emergency Fund Status**: 6-month expense coverage
- **Debt-to-Income Ratio**: Financial health indicator

### Cash Flow Analysis
- **Monthly Trends**: Income and expense patterns
- **Volatility Index**: Financial stability measure
- **Liquidity Ratio**: Cash flow coverage

### Budget Performance
- **Utilization Percentage**: Budget spending vs. allocation
- **Category Breakdown**: Spending by category
- **Status Tracking**: On-track, over-budget, or under-budget

## Security Features

- **JWT Authentication**: Secure token-based auth
- **Password Hashing**: bcrypt with configurable salt rounds
- **Rate Limiting**: DDoS protection
- **CORS Protection**: Cross-origin request security
- **Input Validation**: Zod schema validation
- **SQL Injection Protection**: Prisma ORM
- **XSS Protection**: Helmet security headers
- **Multi-tenant Isolation**: Row-level security

## Roadmap

### Phase 1: Core Features ✅
- [x] Multi-tenant architecture
- [x] Authentication and authorization
- [x] Transaction management
- [x] Budget tracking
- [x] Financial analytics
- [x] API documentation

### Phase 2: Advanced Features
- [ ] Stripe payment integration
- [ ] Webhook support
- [ ] Real-time notifications
- [ ] Advanced reporting
- [ ] Data export/import

### Phase 3: Enterprise Features
- [ ] Multi-currency support
- [ ] Advanced analytics dashboard
- [ ] Mobile app API
- [ ] Third-party integrations
- [ ] Advanced security features

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

### Development Guidelines

- Follow TypeScript best practices
- Write comprehensive tests
- Update API documentation
- Follow the existing code style
- Add proper error handling

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🆘 Support

For support and questions:

- Email: support@finance-tracker.com
- Documentation: http://localhost:3000/api-docs
- Issues: GitHub Issues
- Discussions: GitHub Discussions

## Acknowledgments

- [Express.js](https://expressjs.com/) - Web framework
- [Prisma](https://www.prisma.io/) - Database toolkit
- [Jest](https://jestjs.io/) - Testing framework
- [Docker](https://www.docker.com/) - Containerization
- [PostgreSQL](https://www.postgresql.org/) - Database
