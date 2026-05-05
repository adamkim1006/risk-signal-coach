# Signal Coach

Signal Coach is a full-stack security awareness application that turns identity and behavioral risk signals into targeted follow-up training.

It combines:

- multi-tenant risk scoring
- live event ingestion
- targeted micro-lesson delivery
- Slack-based user coaching
- campaign launching for security teams

## Stack

- `TypeScript`
- `Next.js`
- `tRPC`
- `Prisma`
- `PostgreSQL`
- `Redis`
- `Tailwind CSS`
- `Radix UI`
- `Express`
- `pnpm`

## Core workflows

- Security events flow into the platform through a webhook gateway.
- User risk profiles update based on incoming signals.
- Security teams review recent signals and current user risk.
- Teams launch targeted micro-lessons for eligible users.
- Users receive short coaching flows in Slack.

## Repository structure

- `src/app`: Next.js UI
- `src/server/api`: typed tRPC routes
- `src/server/services`: application logic and orchestration
- `prisma/schema.prisma`: relational data model
- `prisma/seed.ts`: demo seed data
- `services/signal-gateway`: webhook ingestion and Slack delivery service

## Local setup

1. Copy `.env.example` to `.env`
2. Start infrastructure:

```bash
docker compose up -d
```

3. Install dependencies:

```bash
pnpm install
```

4. Generate Prisma client:

```bash
pnpm run db:generate
```

5. Push the schema into Postgres:

```bash
pnpm run db:push
```

6. Seed the database:

```bash
pnpm run db:seed
```

To reset the local dataset later, run `pnpm run db:seed` again.

7. Start the app:

```bash
pnpm run dev
```

8. Start the signal gateway in a second terminal:

```bash
cd services/signal-gateway
pnpm install
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/herd_poc" REDIS_URL="redis://localhost:6379" pnpm run dev
```

## Slack delivery

To enable Slack delivery, start the signal gateway with:

```bash
SLACK_BOT_TOKEN="xoxb-..." \
SLACK_ALERT_CHANNEL_ID="C0123456789" \
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/herd_poc" \
REDIS_URL="redis://localhost:6379" \
pnpm run dev
```

Required Slack scopes:

- `chat:write`
- `users:read.email`

Optional local seed overrides:

```bash
DEMO_SLACK_USER_EMAIL="you@example.com" \
DEMO_SLACK_USER_NAME="Your Name" \
pnpm run db:seed
```

That lets you map one seeded demo user to a real Slack account locally without hardcoding personal identifiers into the repository.

## Sending a test signal

```bash
curl -X POST http://localhost:4001/webhooks/provider-signal \
  -H "Content-Type: application/json" \
  -d '{
    "tenantSlug": "northstar-finance",
    "provider": "okta",
    "signalType": "impossible_travel_login",
    "severity": "high",
    "userEmail": "jon.reyes@northstar.io",
    "summary": "Impossible-travel login detected from a new location.",
    "scoreDelta": 18,
    "metadata": {
      "city": "Berlin",
      "ip": "203.0.113.42"
    }
  }'
```

If you reseeded with `DEMO_SLACK_USER_EMAIL`, replace `userEmail` in the request with that same value.

## Current product behavior

- The dashboard auto-refreshes every 5 seconds.
- The recent signal feed is scrollable and incrementally reveals more history.
- Slack delivery sends a short micro-lesson plus a lightweight knowledge-check follow-up.
- Campaign launching creates real delivery records in Postgres.

## Next directions

- role-based admin controls
- richer campaign authoring
- delivery analytics and completion tracking
- stronger real-time transport than polling
- expanded provider integrations
