# Commission Quote App

A staff member enters loan details and receives a commission quote from an
external Vendor. The Vendor's API isn't available yet, so this repo also
contains a Mock Vendor API that stands in for it behind the agreed contract.

## Architecture

```
Browser (Next.js, :4001)
   │  POST /api/commission-quotes   — no credential required
   ▼
BFF (Express, :4002)                — holds the Vendor api-key
   │  POST /commission-quotes       — sends the `api-key` header
   ▼
Mock Vendor API (Express, :4003)    — verifies the key, simulates instability
```

The BFF is the only thing that knows the Vendor's `api-key`, and that is the
reason there are three tiers rather than two. Letting the browser call the
Vendor directly would be simpler and would still satisfy the stated contract,
but the key would then travel in client-side requests where any user of the
app could read it — not acceptable for a credential to a vendor system, even
a mock one.

Both backends use a `controller → service → client` layering. There is no
repository layer because nothing is persisted; the BFF's
`clients/vendor.client.ts` occupies that slot.

## Prerequisites

- Node.js >= 24 (enforced via `engine-strict`)

## Setup

```bash
git clone git@github.com:davidxiaobj/commission-quote-app.git

cd commission-quote-app

pnpm install

# Each app has its own .env.example; copy each one next to itself.
cp apps/bff/.env.example              apps/bff/.env
cp apps/mock-vendor-api/.env.example  apps/mock-vendor-api/.env
cp apps/web/.env.example              apps/web/.env.local
```

can click "Generate Quote" continously to generate working/loading/failure scenarios

The two backend `.env` files must carry the **same** `VENDOR_API_KEY` — it is
the shared secret the BFF presents and the Mock Vendor verifies. The defaults
already match, so the copies above work as-is.

`apps/web/.env.local` deliberately holds no secret: its only variable is
`NEXT_PUBLIC_BFF_URL`, and `NEXT_PUBLIC_*` values are inlined into the browser
bundle.

## Running

```bash
pnpm dev
```

Starts all three apps in parallel:

| App             | URL                     |
| --------------- | ----------------------- |
| Web             | http://localhost:4001   |
| BFF             | http://localhost:4002   |
| Mock Vendor API | http://localhost:4003   |

The ports are a contiguous block in request order.

## Testing

```bash
pnpm test       # 56 tests across the four packages
pnpm typecheck  # tsc --noEmit everywhere
pnpm lint       # eslint, from one shared flat config
```

## Commission formula

All three inputs affect the quote — an input the contract accepts, validates,
and transmits but which cannot influence the output would be a design defect.

| Risk band | Base rate |
| --------- | --------- |
| LOW       | 1.5%      |
| MEDIUM    | 2.5%      |
| HIGH      | 4%        |

| Loan term        | Multiplier |
| ---------------- | ---------- |
| up to 12 months  | x0.5       |
| 13 – 60 months   | x1.0       |
| over 60 months   | x1.5       |

`commissionRate = round(baseRate × multiplier, 4)`, and
`totalCommission = round(loanAmount × commissionRate, 2)`.

## Assumptions

The brief fixes the request/response fields but not their semantics, so:

- `riskBand` is `LOW | MEDIUM | HIGH`, chosen directly by the user rather than
  derived from other loan data.
- The rates and term bands above are invented, and documented here precisely
  because they are.
- `loanTermInMonths` must be a whole number from 1 to 480.
- Single currency (AUD, implicit). Money is a plain rounded `number`, not a
  Money type or integer cents — there is no ledger, no accumulation across
  quotes, and no reconciliation, so a formal money type would be speculative.
- The Mock Vendor fails on ~15% of requests and responds slowly (past the
  BFF's 5s timeout) on a further ~10%. Both surface to the user as the same
  retryable message.

## Edge cases handled

- Invalid input (non-positive amount, non-integer or out-of-range term, no
  risk band selected) is caught client-side before any request is sent, and
  re-validated server-side in the BFF — the client is never trusted.
- Vendor 5xx and vendor timeout both surface as a retryable error banner,
  distinct from inline field errors. Retry resends the last submission, so
  nothing has to be re-typed.
- A missing or invalid Vendor `api-key` is reported to the user as the same
  generic "vendor unavailable" — they can't act on it — but is logged at
  `error` rather than `warn` server-side, because it means *we* are
  misconfigured rather than the vendor being flaky.
- A vendor 200 carrying a malformed body is rejected by the shared schema and
  reported as a vendor error instead of crashing. The browser applies the same
  schema to the BFF's response, so a drifted contract surfaces as an error
  rather than rendering "NaN%".
- A malformed JSON request body is answered with the documented JSON error
  shape. Without an error handler `express.json()` throws before any route
  runs and Express replies with an HTML stack trace containing absolute
  filesystem paths — both an information leak and a broken contract.
- A server-side validation failure lands on the fields it names. If it names
  none the form can show, it falls back to a banner — with no Retry either
  way, since resending the same rejected payload would fail identically.

## Project layout

```
apps/
  web/               Next.js UI (App Router, Tailwind, shadcn/ui)
  bff/               Express BFF — holds the api-key, maps vendor failures
  mock-vendor-api/   Express stand-in for the real Vendor
packages/
  shared/            zod schemas + inferred types, the single source of
                     contract truth for all three apps
```

## AI usage

I used Claude Code(with skills) as the design and implementation engine throughout.

#### 1. Used it to iterate on the requirements, architecture, directory structure and best practices, to produce a spec and a plan, to review both

#### 2. AI mainly implement features and tests according to the plan.