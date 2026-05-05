import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { formatRelativeMinutes } from "@/lib/utils";

interface RiskOverviewProps {
  profiles: Array<{
    id: string;
    displayName: string;
    email: string;
    department: string;
    currentScore: number;
    status: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
    dominantRisk: string;
    lastSignalMinutesAgo: number;
    urgencyBand: string;
  }>;
}

export function RiskOverview({ profiles }: RiskOverviewProps) {
  return (
    <Card>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold text-white">User risk overview</h2>
          <p className="mt-1 text-sm text-white/60">
            Profiles prioritized by current score and fresh identity or phishing signals.
          </p>
        </div>
      </div>

      <div className="space-y-4">
        {profiles.map((profile) => (
          <div
            key={profile.id}
            className="rounded-2xl border border-white/8 bg-white/[0.03] p-4 transition hover:border-white/15"
          >
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-3">
                  <h3 className="text-base font-semibold text-white">{profile.displayName}</h3>
                  <Badge variant={profile.status}>{profile.status}</Badge>
                  <span className="text-sm text-white/40">{profile.department}</span>
                </div>
                <p className="mt-1 text-sm text-white/55">{profile.email}</p>
                <p className="mt-3 text-sm text-white/75">{profile.dominantRisk}</p>
              </div>

              <div className="grid grid-cols-3 gap-3 text-right">
                <MiniMetric label="Score" value={String(profile.currentScore)} />
                <MiniMetric label="Freshness" value={formatRelativeMinutes(profile.lastSignalMinutesAgo)} />
                <MiniMetric label="Response" value={profile.urgencyBand} />
              </div>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}

function MiniMetric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-white/8 bg-ink/40 px-3 py-3">
      <p className="text-[10px] uppercase tracking-[0.18em] text-white/35">{label}</p>
      <p className="mt-2 text-sm font-semibold text-white">{value}</p>
    </div>
  );
}
