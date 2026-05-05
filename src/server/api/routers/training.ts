import { z } from "zod";

import { enqueueTrainingDispatch } from "@/lib/redis";
import { createTRPCRouter, publicProcedure } from "@/server/api/trpc";
import { getTrainingCampaigns, launchCampaignForTenant } from "@/server/services/dashboard";

export const trainingRouter = createTRPCRouter({
  listCampaigns: publicProcedure.query(async ({ ctx }) => {
    return getTrainingCampaigns(ctx.tenantSlug);
  }),

  launchCampaign: publicProcedure
    .input(
      z.object({
        campaignId: z.string(),
        targetCount: z.number().min(1)
      })
    )
    .mutation(async ({ input, ctx }) => {
      const launchResult = await launchCampaignForTenant(
        ctx.tenantSlug,
        input.campaignId,
        input.targetCount
      );

      const queued = await enqueueTrainingDispatch({
        tenantSlug: ctx.tenantSlug,
        campaignId: input.campaignId,
        targetCount: launchResult.launchedCount,
        queuedAt: new Date().toISOString()
      });

      return {
        ok: true,
        queued,
        launchResult
      };
    })
});
