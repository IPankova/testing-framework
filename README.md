# QA Automation Framework

A production-shaped Playwright + TypeScript test automation platform for the [Restful Booker Platform](https://github.com/ivanradevecollect/qa-lead-test) — a microservice-based hotel booking demo.

---

## Prerequisites

- **Docker** (only requirement for a clean-machine run)
- **Node.js 20+** (optional, for local development without Docker)

## One-Command Run (Docker)

```bash
docker compose -f docker-compose.e2e.yml up --build --abort-on-container-exit --exit-code-from playwright
```

This single command builds the container, installs dependencies via `npm ci`, and runs the full suite against the configured environment. No other prerequisites are needed beyond Docker.

To switch environment, set `TARGET_ENV` before running:

**Linux / macOS / WSL:**
```bash
TARGET_ENV=staging docker compose -f docker-compose.e2e.yml up --build --abort-on-container-exit --exit-code-from playwright
```

**Windows (PowerShell):**
```powershell
$env:TARGET_ENV = 'staging'; docker compose -f docker-compose.e2e.yml up --build --abort-on-container-exit --exit-code-from playwright
```

## Local Development

```bash
npm install
npx playwright install --with-deps chromium
npm test
```

## Switching Environments

Set `ENV` or `TARGET_ENV` — no code changes required:

```bash
ENV=dev npm test          # local instance (default)
ENV=staging npm test      # staging cluster
TARGET_ENV=prod npm test  # production-like
```

Secrets are injected via environment variables (never committed):

```bash
STAGING_PASSWORD=secret123 ENV=staging npm test
PROD_PASSWORD=secret123 TARGET_ENV=prod npm test
```

---

## Design Document

### Part A — Solution Documentation

#### Stack Choice & Trade-offs

| Choice | Rationale |
|--------|-----------|
| **Playwright** | First-class multi-browser support, built-in API testing (`request` context), auto-waiting, trace/video on failure, parallel workers, official Docker images. |
| **TypeScript** | Type safety catches integration mismatches (API payloads, config shape) at compile time. IDE autocompletion accelerates onboarding. |
| **Page Object Model** | Encapsulates selectors and actions; multiple engineers can work on different pages without merge conflicts. |
| **Custom Fixtures (layered)** | Playwright's fixture system provides dependency injection with automatic setup/teardown. Layered fixtures (`authenticatedUser` → `apiSetup`) keep tests declarative and avoid boilerplate. |
| **Typed API Clients (BaseApiClient)** | Abstract base class handles request lifecycle, error translation, and context disposal. Concrete clients (Auth, Booking, Room, Message) are thin and focused. A team member can add a new service client in minutes. |

**Trade-offs accepted:**
- Single browser (Chromium) to keep feedback loop fast — multi-browser would be a CI matrix expansion, not a code change.

#### Test Data Strategy

| Concern | Approach |
|---------|----------|
| **Isolation** | Each test creates its own data via API fixtures and tears it down in the fixture's cleanup phase. Tests never share mutable state. |
| **Seeding** | The `apiSetupFixture` creates rooms via the Room API before UI tests run. The `bookingDataFixture` creates bookings with randomized future dates to avoid calendar collisions. |
| **Cleanup** | Fixtures use Playwright's `use()` callback pattern — cleanup runs even on test failure. UI tests that create data (e.g., admin creates a room) perform explicit API cleanup in a `finally` block. |
| **Date handling** | The `futureDate()` helper generates dates 30–330 days ahead with random offsets, preventing collisions between parallel workers. |
| **Naming** | `randomString()` prefixes entities with identifiable names (e.g., `UI-Room-abc123`) so orphaned data is easy to identify and purge. |

#### Secrets Injection

**Current simulation:**
- `.env.dev` contains non-sensitive local defaults (committed).
- `.env.staging` / `.env.prod` reference `${STAGING_PASSWORD}` / `${PROD_PASSWORD}` — resolved from shell environment at runtime.
- The `config/env.ts` loader prioritizes: `process.env` → `.env.<environment>` file → hardcoded fallback.

**Production (EKS) approach:**
- Kubernetes `Secret` objects mounted as environment variables in the Playwright Job pod.
- ConfigMaps provide non-sensitive config (URLs, feature flags).
- The test image is environment-agnostic; the only inputs are `TARGET_ENV` + injected secrets.
- No `.env` files deployed to clusters — they exist only for local developer convenience.

#### What Was Cut (Time Box)

| Omitted | What I'd Add |
|---------|--------------|
| Multi-browser matrix | `projects` array in `playwright.config.ts` with Firefox/WebKit; triggered in nightly CI, not per-PR. |
| Reporting integration | Allure or custom reporter pushing results to a dashboard (Grafana)
| Retry annotations | `test.describe.configure({ retries: N })` per-flake-prone area + quarantine tag. |
| Storage state auth | `storageState` fixture to reuse authenticated browser state across tests in the same worker. |
| GitHub Actions workflow | YAML pipeline with matrix strategy, artifact upload, and Slack notification. |

---

### Part B — Judgment Questions

#### 1. Scaling to CI/CD

**Pipeline placement:**

```
PR opened/updated → lint + unit tests → deploy to ephemeral namespace → E2E suite (smoke) → merge
Post-merge to main → deploy to staging namespace → full E2E suite → promote artifact
Scheduled (nightly) → full suite × multi-browser against staging → report to Slack/dashboard
```

**Environment strategy:**
- Each PR gets an ephemeral EKS namespace with its own DB seed.
- The Playwright job runs as a Kubernetes `Job` in the same namespace — network calls stay cluster-internal (fast, no ingress latency).
- `TARGET_ENV` is set by the pipeline; secrets come from a Vault-injected sidecar or K8s Secrets.

**Parallelism:**
- Playwright's `fullyParallel: true` with `workers: 4` (configurable per environment).
- CI matrix fans out by test shard: `npx playwright test --shard=1/4`, `--shard=2/4`, etc.
- Each shard is a separate pod — horizontal scaling is linear.

**Test data at scale:**
- Each shard/worker operates on isolated data created via API fixtures.
- No shared mutable state between workers — eliminates ordering dependencies.
- Cleanup is fixture-driven; orphan data is purged by a scheduled CronJob (matches the `UI-Room-` / `Automation` naming convention).

**Flake management (see next section):**
- Auto-retry in CI (`retries: 2`).
- Tests that pass on retry are flagged, not failed.

#### 2. Flake Detection Mechanism

**Signal captured per test execution:**

```
TestExecution {
  test_id:        string    // unique test identifier (file + title)
  run_id:         string    // CI pipeline run
  attempt:        number    // 1, 2, 3 (retry attempts)
  status:         pass | fail | skip
  duration_ms:    number
  failure_reason: string?   // error message + stack trace
  environment:    string    // dev | staging | prod
  timestamp:      ISO8601
}
```

**Detection logic:**

A test is auto-flagged as **flaky** when ANY of:

1. **Retry-then-pass rate > 0%** over the last 20 runs:
   `(runs where attempt > 1 AND final_status = pass) / total_runs > 0`

2. **Alternating pass/fail pattern** — 3+ status changes in the last 10 runs (not monotonically failing = not a real regression).

3. **Timing variance** — coefficient of variation (`stddev / mean`) of `duration_ms` exceeds 0.5 over the last 20 runs (indicates environmental sensitivity).

**Classification output:**

| State | Condition | Action |
|-------|-----------|--------|
| **Stable** | 100% pass rate, low timing variance | Normal — blocks PR on failure |
| **Flaky** | Matches any flake signal above | Quarantined — logged but does not block merge; assigned to on-call for investigation |
| **Broken** | 100% fail rate over last 5+ runs | Blocks pipeline; triggers alert |
| **Healing** | Was flaky, now 10 consecutive passes | Auto-removed from quarantine |

**Implementation sketch:**
- A lightweight service (or DB table) ingests test results from CI (via reporter plugin or webhook).
- A scheduled job computes the classification per test every hour.
- Results surface in a dashboard and annotate PRs ("⚠️ 2 flaky tests passed on retry").
- Quarantine is a tag (`@flaky`) applied via a config file that the CI job reads to adjust `retries` and blocking behavior.

---

## Project Structure

```
qa-automation-framework/
├── api-clients/          # Typed API clients (one per microservice)
│   ├── baseApiClient.ts  # Abstract base with request lifecycle management
│   ├── authApiClient.ts
│   ├── bookingApiClient.ts
│   ├── roomApiClient.ts
│   └── messageApiClient.ts
├── config/
│   └── env.ts            # Environment-aware config loader
├── fixtures/             # Playwright custom fixtures (layered)
│   ├── authenticatedUserFixture.ts   # Base: auth token via API
│   ├── apiSetupFixture.ts            # Extends auth: creates test room
│   ├── bookingDataFixture.ts         # Standalone: booking lifecycle
│   └── roomDataFixture.ts            # Standalone: room queries
├── pages/                # Page Object Models
│   ├── adminPage.ts
│   ├── homePage.ts
│   └── reservationPage.ts
├── tests/
│   ├── ui/               # E2E browser tests
│   │   ├── booking-flow.spec.ts
│   │   └── room-management.spec.ts
│   └── api/              # API-level tests
│       ├── auth-api.spec.ts
│       ├── booking-api.spec.ts
│       ├── room-api.spec.ts
│       └── negative-scenarios.spec.ts
├── types/
│   └── api.ts            # Shared TypeScript interfaces
├── utils/
│   └── helpers.ts        # Date, string utilities
├── .env.dev / .env.staging / .env.prod
├── Dockerfile
├── docker-compose.e2e.yml
├── playwright.config.ts
└── tsconfig.json
```
