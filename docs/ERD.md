### Entity-Relationship Diagram (PostgreSQL)

Reflects the Prisma schema with multi-tenant via tenantId on each table.

```mermaid
erDiagram
  TENANT ||--o{ USER : has
  TENANT ||--o{ ACCOUNT : has
  TENANT ||--o{ TRANSACTION : has
  TENANT ||--o{ BUDGET : has
  TENANT ||--o{ SNAPSHOT : has
  BUDGET ||--o{ BUDGET_CATEGORY : has
  USER ||--o{ ACCOUNT : owns
  USER ||--o{ TRANSACTION : creates
  USER ||--o{ BUDGET : owns
  ACCOUNT ||--o{ TRANSACTION : posts

  TENANT {
    uuid id PK
    string name
    datetime createdAt
    datetime updatedAt
  }

  USER {
    uuid id PK
    uuid tenantId FK
    string email
    string passwordHash
    string role
    datetime lastLogin
    datetime createdAt
    datetime updatedAt
  }

  ACCOUNT {
    uuid id PK
    uuid tenantId FK
    uuid userId FK
    string name
    string type  // checking | savings | credit | investment | other
    decimal balance
    string currency
    boolean isActive
    datetime createdAt
    datetime updatedAt
  }

  TRANSACTION {
    uuid id PK
    uuid tenantId FK
    uuid userId FK
    uuid accountId FK
    string description
    decimal amount
    string type // income | expense
    string category
    datetime transactionDate
    string status // pending | completed | cancelled
    json metadata
    datetime createdAt
    datetime updatedAt
  }

  BUDGET {
    uuid id PK
    uuid tenantId FK
    uuid userId FK
    string name
    decimal amount
    string period // monthly | quarterly | yearly
    datetime startDate
    datetime endDate
    boolean isActive
    datetime createdAt
    datetime updatedAt
  }

  BUDGET_CATEGORY {
    uuid id PK
    uuid tenantId FK
    uuid userId FK
    uuid budgetId FK
    string category
    decimal limit
    datetime createdAt
    datetime updatedAt
  }

  SNAPSHOT {
    uuid id PK
    uuid tenantId FK
    datetime takenAt
    json data
  }
```

Notes:
- All entities include `tenantId` for multi-tenancy.
- Indexes recommended on `(tenantId, createdAt)` and frequent filters.
