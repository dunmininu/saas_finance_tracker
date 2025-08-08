### High-Level Architecture

This document presents the core components of the multi-tenant SaaS finance tracker backend.

```mermaid
graph TD
  A[Client Apps (Web/Mobile/Postman)] -->|HTTPS/JSON| B[Express API]
  subgraph API Layer
    B --> C[Routes]
    C --> D[Controllers]
    D --> E[Middlewares\n- Auth (JWT)\n- Rate Limit\n- CORS\n- Helmet\n- Request Logger]
    D --> F[Services]
    F --> G[Finance Services\n- Calculator\n- Aggregator\n- Validator]
    F --> H[Auth Service]
    F --> I[Data Access (Prisma)]
  end

  I --> J[(PostgreSQL)]
  I -. pooled .-> K[PgBouncer]
  D --> L[Zod Validation]
  D --> M[Swagger UI / OpenAPI]
  D --> N[Pino Logger]
  D --> O[Redis (Cache / Sessions)]

  subgraph CI/CD
    P[GitHub Actions] --> Q[Tests & Lint]
    Q --> R[Docker Build]
    R --> S[Container Registry]
  end

  S -->|Deploy| B
```

#### Components
- Express API: Routes, controllers, middlewares, Swagger.
- Auth: JWT (access/refresh), bcrypt, role/permission checks.
- Finance: Pure TypeScript calculators and aggregators.
- Data: Prisma ORM to PostgreSQL, multi-tenant via tenantId.
- Infra: Docker, PgBouncer, Redis, CI.
- Observability: Pino logs, request IDs, health checks.
