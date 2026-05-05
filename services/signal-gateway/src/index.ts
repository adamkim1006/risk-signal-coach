import express from "express";
import Redis from "ioredis";
import { randomUUID } from "node:crypto";
import { z } from "zod";

import { closeSql, sql } from "./db.js";
import { sendSlackSignalAlert } from "./slack.js";

const app = express();
app.use(express.json());

const signalSchema = z.object({
  tenantSlug: z.string(),
  provider: z.enum(["okta", "google-workspace", "slack", "teams"]),
  signalType: z.string(),
  severity: z.enum(["low", "medium", "high", "critical"]),
  userEmail: z.string().email(),
  summary: z.string(),
  scoreDelta: z.number().int().positive(),
  metadata: z.record(z.any()).optional()
});

const redis = process.env.REDIS_URL ? new Redis(process.env.REDIS_URL) : null;

app.post("/webhooks/provider-signal", async (req, res) => {
  const parsed = signalSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({
      ok: false,
      errors: parsed.error.flatten()
    });
  }

  const payload = {
    ...parsed.data,
    receivedAt: new Date().toISOString()
  };

  const [tenant] = await sql<
    Array<{ id: string }>
  >`select id from "Tenant" where slug = ${payload.tenantSlug} limit 1`;

  if (!tenant) {
    return res.status(404).json({
      ok: false,
      error: `Tenant ${payload.tenantSlug} was not found`
    });
  }

  const [profile] = await sql<
    Array<{ id: string; currentScore: number }>
  >`
    select urp.id, urp."currentScore"
    from "UserRiskProfile" urp
    where urp."tenantId" = ${tenant.id}
      and lower(urp.email) = lower(${payload.userEmail})
    limit 1
  `;

  if (!profile) {
    return res.status(404).json({
      ok: false,
      error: `User ${payload.userEmail} was not found for tenant ${payload.tenantSlug}`
    });
  }

  const normalizedSeverity = mapSeverity(payload.severity);
  const normalizedProvider = mapProvider(payload.provider);
  const nextScore = Math.min(100, profile.currentScore + payload.scoreDelta);
  const nextStatus = deriveRiskStatus(nextScore);

  await sql.begin(async (tx) => {
    await tx`
      insert into "RiskSignal" (
        id,
        "profileId",
        provider,
        "signalType",
        severity,
        "scoreDelta",
        summary,
        "metadataJson",
        "detectedAt"
      ) values (
        ${randomUUID()},
        ${profile.id},
        ${normalizedProvider},
        ${payload.signalType},
        ${normalizedSeverity},
        ${payload.scoreDelta},
        ${payload.summary},
        ${JSON.stringify({
          source: "signal-gateway",
          ...payload.metadata
        })}::jsonb,
        now()
      )
    `;

    await tx`
      update "UserRiskProfile"
      set
        "currentScore" = ${nextScore},
        status = ${nextStatus},
        "lastSignalAt" = now(),
        "updatedAt" = now()
      where id = ${profile.id}
    `;
  });

  if (redis) {
    await redis.lpush("signals:ingest", JSON.stringify(payload));
  }

  const slackResult = await sendSlackSignalAlert({
    tenantSlug: payload.tenantSlug,
    userEmail: payload.userEmail,
    provider: normalizedProvider,
    severity: normalizedSeverity,
    signalType: payload.signalType,
    summary: payload.summary,
    scoreDelta: payload.scoreDelta,
    nextScore,
    nextStatus
  }).catch((error) => ({
    sent: false,
    reason: error instanceof Error ? error.message : "Unknown Slack error"
  }));

  return res.status(202).json({
    ok: true,
    queued: Boolean(redis),
    slack: slackResult,
    payload,
    profile: {
      id: profile.id,
      nextScore,
      nextStatus
    }
  });
});

app.get("/health", (_req, res) => {
  res.json({ ok: true });
});

const port = Number(process.env.PORT ?? 4001);
app.listen(port, () => {
  console.log(`signal-gateway listening on ${port}`);
});

process.on("SIGINT", async () => {
  await closeSql();
  if (redis) {
    redis.disconnect();
  }
  process.exit(0);
});

function mapSeverity(severity: "low" | "medium" | "high" | "critical") {
  switch (severity) {
    case "low":
      return "LOW";
    case "medium":
      return "MEDIUM";
    case "high":
      return "HIGH";
    case "critical":
      return "CRITICAL";
  }
}

function mapProvider(provider: "okta" | "google-workspace" | "slack" | "teams") {
  switch (provider) {
    case "okta":
      return "OKTA";
    case "google-workspace":
      return "GOOGLE_WORKSPACE";
    case "slack":
      return "SLACK";
    case "teams":
      return "MICROSOFT_TEAMS";
  }
}

function deriveRiskStatus(score: number) {
  if (score >= 80) return "CRITICAL";
  if (score >= 60) return "HIGH";
  if (score >= 35) return "MEDIUM";
  return "LOW";
}
