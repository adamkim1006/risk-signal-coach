import { CampaignLaunchForm, type LaunchCampaignState } from "@/components/dashboard/campaign-launch-form";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

interface TrainingPanelProps {
  campaigns: Array<{
    id: string;
    title: string;
    audienceRule: string;
    status: "READY" | "RUNNING" | "DRAFT";
    channel: "SLACK" | "TEAMS" | "LMS";
    queuedRecipients: number;
    eligibleRecipients: number;
    availableRecipients: number;
  }>;
  launchAction: (
    prevState: LaunchCampaignState,
    formData: FormData
  ) => Promise<LaunchCampaignState>;
}

export function TrainingPanel({ campaigns, launchAction }: TrainingPanelProps) {
  return (
    <Card className="h-full">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-white">Micro-lesson launcher</h2>
          <p className="mt-1 text-sm text-white/60">
            Launch targeted follow-up lessons based on current risk posture and recent user activity.
          </p>
        </div>
        <div className="rounded-full border border-white/10 bg-white/5 px-4 py-2 text-xs font-semibold uppercase tracking-[0.16em] text-white/60">
          Active campaigns
        </div>
      </div>

      <div className="mt-6 space-y-4">
        {campaigns.map((campaign) => (
          <div key={campaign.id} className="rounded-2xl border border-white/8 bg-white/[0.03] p-4">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={campaign.status}>{campaign.status}</Badge>
              <Badge variant={campaign.channel}>{campaign.channel}</Badge>
            </div>
            <h3 className="mt-3 text-base font-semibold text-white">{campaign.title}</h3>
            <p className="mt-2 text-sm text-white/70">{campaign.audienceRule}</p>
            <div className="mt-4 grid grid-cols-3 gap-3 text-sm">
              <MetricChip label="Eligible" value={campaign.eligibleRecipients} />
              <MetricChip label="Queued" value={campaign.queuedRecipients} />
              <MetricChip label="Available" value={campaign.availableRecipients} />
            </div>
            <CampaignLaunchForm
              campaignId={campaign.id}
              targetCount={Math.max(1, campaign.availableRecipients)}
              canLaunch={campaign.availableRecipients > 0}
              launchAction={launchAction}
            />
          </div>
        ))}
      </div>
    </Card>
  );
}

function MetricChip({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-2xl border border-white/8 bg-ink/40 px-3 py-3">
      <p className="text-[10px] uppercase tracking-[0.18em] text-white/35">{label}</p>
      <p className="mt-2 text-sm font-semibold text-white">{value}</p>
    </div>
  );
}
