import { z } from "zod";

import { createTRPCRouter, publicProcedure } from "@/server/api/trpc";
import { getRecentSignals, getRiskProfiles } from "@/server/services/dashboard";

export const riskRouter = createTRPCRouter({
  listProfiles: publicProcedure.query(async ({ ctx }) => {
    return getRiskProfiles(ctx.tenantSlug);
  }),

  recentSignals: publicProcedure
    .input(
      z
        .object({
          limit: z.number().min(1).max(20).default(4)
        })
        .optional()
    )
    .query(async ({ input, ctx }) => {
      const limit = input?.limit ?? 4;
      return getRecentSignals(ctx.tenantSlug, limit);
    })
});
