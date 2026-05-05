import { createTRPCRouter, publicProcedure } from "@/server/api/trpc";
import { getTenantSummary } from "@/server/services/dashboard";

export const tenantRouter = createTRPCRouter({
  summary: publicProcedure.query(async ({ ctx }) => {
    return getTenantSummary(ctx.tenantSlug);
  })
});
