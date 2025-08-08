### Folder / Module Layout

```text
.
├── src/
│   ├── app.ts
│   ├── index.ts
│   ├── config/
│   │   └── environment.ts
│   ├── controllers/
│   │   ├── auth.controller.ts
│   │   ├── transaction.controller.ts
│   │   ├── budget.controller.ts
│   │   └── report.controller.ts
│   ├── middlewares/
│   │   ├── auth.middleware.ts
│   │   ├── error.middleware.ts
│   │   └── request-logger.middleware.ts
│   ├── routes/
│   │   ├── auth.routes.ts
│   │   ├── transaction.routes.ts
│   │   ├── budget.routes.ts
│   │   └── report.routes.ts
│   ├── services/
│   │   ├── auth.service.ts
│   │   └── finance/
│   │       ├── calculator.ts
│   │       ├── aggregator.ts
│   │       └── validator.ts
│   ├── types/
│   │   ├── api.types.ts
│   │   └── auth.types.ts
│   └── utils/
│       ├── crypto.utils.ts
│       ├── jwt.utils.ts
│       └── logger.utils.ts
│
├── prisma/
│   ├── schema.prisma
│   └── seed.ts
│
├── tests/
│   ├── setup.ts
│   ├── integration/
│   │   └── auth.test.ts
│   └── unit/
│       └── services/
│           └── finance-calculator.test.ts
│
├── docs/
│   ├── ARCHITECTURE.md
│   ├── ERD.md
│   ├── SEQUENCES.md
│   └── FOLDER_STRUCTURE.md
│
├── .github/
│   └── workflows/
│       └── ci.yml
│
├── Dockerfile
├── docker-compose.yml
├── env.example
├── jest.config.js
├── package.json
├── tsconfig.json
└── README.md
```

- `controllers/`: HTTP handlers with Swagger JSDoc.
- `services/`: Business logic (auth, finance).
- `middlewares/`: Cross-cutting concerns (auth, errors, logging).
- `utils/`: Crypto, JWT, logging helpers.
- `types/`: Zod schemas and shared TS types.
- `prisma/`: schema, migrations, seed.
- `docs/`: architecture and diagrams.
