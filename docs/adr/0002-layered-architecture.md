# ADR 0002: Layered backend, only controllers versioned, Joi for request validation

**Status:** Accepted · **Date:** 2026-11-29

## Context
The API ([`openapi.yaml`](../api/openapi.yaml)) is served by Node.js + Express (TypeScript) on PostgreSQL. It will start as `/api/v1`, and must be able to add a `/api/v2` later without duplicating business logic. Business rules (currency from country, salary on currency change, idempotent status, USD conversion, insights statistics) must be easy to unit-test without a database. Request bodies need strict validation: the contract forbids `currency` and `department` on writes and `status` on `PATCH /employees/{id}`, and validation errors must list every failing field.

## Options considered

| Criteria | **A. Layered, only controllers versioned** | B. Whole stack versioned per API version | C. Thin routes calling the ORM directly |
|----------|--------------------------------------------|------------------------------------------|-----------------------------------------|
| Adding v2 | New controller folder; services and repositories reused | Copy services, repositories and models | Copy route files with their queries |
| Business rules testable without a database | Yes: services take repository interfaces | Yes, but in every copy | No: rules mixed with queries |
| Duplication over time | Low | High | High |
| Where a version difference lives | Controller (shape); a named service method (behaviour) | Everywhere | Everywhere |
| Ceremony for a small app | Moderate (4 layers) | High | Low |

**Validation library:**

| Criteria | **Joi** | Zod | express-validator |
|----------|---------|-----|-------------------|
| Collects all errors | `abortEarly: false` | Yes by default | Yes |
| Rejects unknown keys | Default (`allowUnknown: false`) | `.strict()` | Manual |
| Custom messages per key | Yes | Yes | Yes |
| Static TypeScript types from schemas | Manual types | Inferred | Manual |
| Shared with the React form (ADR 0001) | Possible, heavier in the browser | Direct (`mantine-form-zod-resolver`) | No |

## Decision
- **Option A.** Requests flow one way: route → versioned controller → business service → repository → ORM model → PostgreSQL.
- **Only controllers and their Joi schemas are versioned** (`controllers/vN/`, `controllers/vN/validators/`). Routes, services, repositories and models are single, shared folders. A route file mounts each version's controller for its resource.
- **Joi for request validation on the API** through three reusable middlewares, `validateBody`, `validateQuery` and `validateParams`, writing to `req.valid.body`, `req.valid.query` and `req.valid.params`. They use `abortEarly: false`, **reject unknown fields in bodies and query strings with 400**, and map errors to `VALIDATION_ERROR` with every failing field (one message per field).
- **Zod stays in the browser** for instant form feedback. The API's Joi schemas are the authority.
- **`GET /health`** sits outside `/api/v1` and the auth slot, and follows the same layers (route → unversioned health controller → service → repository).
- Services hold every business rule, depend on repository interfaces, and throw typed domain errors. One error middleware maps them to HTTP.

## Why
- **v2 without copying:** a new API version only adds controllers and schemas, because the rules and queries don't change with the request shape.
- **Fast, reliable tests:** services are unit-tested against in-memory repositories, and only repositories need a database.
- **One place per concern:** HTTP shape in controllers, rules in services, SQL in repositories. A reviewer can check each layer's imports mechanically.
- **Joi** gives strict, explicit rejection of forbidden keys with readable messages, and is the stack you chose.

## Consequences
- There are four layers to wire up. A small composition root (`container.ts`) creates and injects them.
- Joi schemas don't produce TypeScript types, so each request type is declared once next to its schema and kept in step by the schema unit tests.
- **Supersedes part of ADR 0001:** ADR 0001's "validation is shared with the API" (Zod schemas shared through `mantine-form-zod-resolver`) **no longer holds**. The browser keeps Zod for the form; the API validates independently with Joi and is the authority. The two rule sets may drift, so server field errors are shown on the matching form field and contract tests pin the API. ADR 0001 and `components.md` are left unchanged; this ADR takes precedence on validation.
- Version-specific behaviour is added as new, behaviour-named service methods (or explicit options), never by copying a service and never by passing the API version into a service.
