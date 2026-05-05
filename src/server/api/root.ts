import { createTRPCRouter } from "@/server/api/trpc";
import { riskRouter } from "@/server/api/routers/risk";
import { tenantRouter } from "@/server/api/routers/tenant";
import { trainingRouter } from "@/server/api/routers/training";

export const appRouter = createTRPCRouter({
  tenant: tenantRouter,
  risk: riskRouter,
  training: trainingRouter
});

export type AppRouter = typeof appRouter;
