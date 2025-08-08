### Key Data Flows & Sequences

#### 1) User Registration
```mermaid
sequenceDiagram
  autonumber
  participant U as Client
  participant A as AuthController
  participant S as AuthService
  participant P as Prisma
  participant J as JWT Utils

  U->>A: POST /auth/register
  A->>S: register(payload)
  S->>P: transaction(create Tenant, create User)
  P-->>S: user + tenant
  S->>J: generateTokenPair(user)
  J-->>S: access + refresh
  S-->>A: AuthResponse
  A-->>U: 201 Created (tokens, profile)
```

#### 2) Login
```mermaid
sequenceDiagram
  autonumber
  participant U as Client
  participant A as AuthController
  participant S as AuthService
  participant P as Prisma
  participant C as Crypto (bcrypt)
  participant J as JWT Utils

  U->>A: POST /auth/login
  A->>S: login(email, password)
  S->>P: find user by email
  P-->>S: user
  S->>C: compare(password, hash)
  C-->>S: valid?
  S->>J: generateTokenPair(user)
  J-->>S: tokens
  S-->>A: AuthResponse
  A-->>U: 200 OK (tokens, profile)
```

#### 3) Create Transaction
```mermaid
sequenceDiagram
  autonumber
  participant U as Client
  participant T as TransactionController
  participant V as Zod Validator
  participant P as Prisma
  participant B as Balance Helper

  U->>T: POST /api/v1/transactions
  T->>V: validate body
  V-->>T: valid
  T->>P: create Transaction (tenantId, userId)
  P-->>T: transaction
  T->>B: updateAccountBalance(accountId, amount, type)
  B->>P: update Account.balance
  P-->>B: updated account
  T-->>U: 201 Created (transaction)
```

#### 4) Reports Summary
```mermaid
sequenceDiagram
  autonumber
  participant U as Client
  participant R as ReportController
  participant A as FinanceAggregator
  participant P as Prisma
  participant C as FinanceCalculator

  U->>R: GET /api/v1/reports/summary
  R->>A: aggregateTenantData(tenantId, filters)
  A->>P: fetch accounts, transactions, budgets
  P-->>A: datasets
  A->>C: compute KPIs
  C-->>A: metrics
  A-->>R: summary
  R-->>U: 200 OK (KPIs)
```
