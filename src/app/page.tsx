import { ActivityFeed } from "@/components/dashboard/activity-feed";
import { Hero } from "@/components/dashboard/hero";
import { LiveRefreshIndicator } from "@/components/dashboard/live-refresh-indicator";
import { RiskOverview } from "@/components/dashboard/risk-overview";
import { TrainingPanel } from "@/components/dashboard/training-panel";
import { revalidatePath, unstable_noStore as noStore } from "next/cache";
import { appRouter } from "@/server/api/root";
import { createTRPCContext } from "@/server/api/trpc";

export default async function Page() {
  noStore();

  const tenantSlug = "northstar-finance";
  const caller = appRouter.createCaller(
    await createTRPCContext({
      headers: new Headers([["x-tenant-slug", tenantSlug]])
    })
  );

  async function launchCampaignAction(
    _prevState: { message: string; tone: "success" | "info" },
    formData: FormData
  ) {
    "use server";

    const campaignId = String(formData.get("campaignId") ?? "");
    const targetCount = Number(formData.get("targetCount") ?? "1");

    if (!campaignId || Number.isNaN(targetCount)) {
      return {
        message: "Unable to launch the campaign because the form payload was incomplete.",
        tone: "info" as const
      };
    }

    const actionCaller = appRouter.createCaller(
      await createTRPCContext({
        headers: new Headers([["x-tenant-slug", tenantSlug]])
      })
    );

    const result = await actionCaller.training.launchCampaign({
      campaignId,
      targetCount
    });

    const message =
      result.launchResult.launchedCount > 0
        ? `Queued ${result.launchResult.launchedCount} recipients for ${result.launchResult.campaignTitle}`
        : `No new recipients were available for ${result.launchResult.campaignTitle}`;

    revalidatePath("/");

    return {
      message,
      tone: result.launchResult.launchedCount > 0 ? ("success" as const) : ("info" as const)
    };
  }

  const [summary, profiles, signals, campaigns] = await Promise.all([
    caller.tenant.summary(),
    caller.risk.listProfiles(),
    caller.risk.recentSignals({ limit: 8 }),
    caller.training.listCampaigns()
  ]);

  return (
    <main className="min-h-screen bg-ink text-white">
      <div className="pointer-events-none absolute inset-0 bg-grid bg-[length:36px_36px] opacity-[0.08]" />
      <div className="relative mx-auto max-w-7xl px-6 py-10 sm:px-8 lg:px-10">
        <Hero {...summary} />
        <LiveRefreshIndicator />

        <div className="mt-8 grid gap-6 lg:grid-cols-[1.4fr_0.9fr]">
          <RiskOverview profiles={profiles} />
          <div className="grid gap-6">
            <ActivityFeed signals={signals} />
            <TrainingPanel campaigns={campaigns} launchAction={launchCampaignAction} />
          </div>
        </div>
      </div>
    </main>
  );
}
