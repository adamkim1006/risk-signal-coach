import { Card } from "@/components/ui/card";

interface HeroProps {
  tenantName: string;
  activeUsers: number;
  highRiskUsers: number;
  campaignsToday: number;
  automationCoverage: string;
}

export function Hero(props: HeroProps) {
  return (
    <Card className="overflow-hidden bg-[radial-gradient(circle_at_top_left,_rgba(114,183,255,0.28),_transparent_30%),linear-gradient(135deg,_rgba(255,255,255,0.08),_rgba(255,255,255,0.03))]">
      <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl">
          <p className="mb-3 text-xs font-semibold uppercase tracking-[0.24em] text-signal">
            Risk Signal Control Plane
          </p>
          <h1 className="text-4xl font-semibold tracking-tight text-white sm:text-5xl">
            Continuous security coaching, routed by live identity and messaging risk.
          </h1>
          <p className="mt-4 max-w-xl text-sm leading-7 text-white/70 sm:text-base">
            Multi-tenant risk scoring, event-triggered micro-lessons, and cross-channel delivery
            help security teams respond quickly when identity and behavioral risk starts to shift.
          </p>
        </div>

        <div className="grid min-w-[280px] grid-cols-2 gap-3">
          <Metric label="Tenant" value={props.tenantName} />
          <Metric label="Active users" value={String(props.activeUsers)} />
          <Metric label="High risk" value={String(props.highRiskUsers)} />
          <Metric label="Automation" value={props.automationCoverage} />
          <Metric label="Campaigns today" value={String(props.campaignsToday)} className="col-span-2" />
        </div>
      </div>
    </Card>
  );
}

function Metric({
  label,
  value,
  className
}: {
  label: string;
  value: string;
  className?: string;
}) {
  return (
    <div className={className}>
      <div className="rounded-2xl border border-white/10 bg-ink/50 p-4">
        <p className="text-xs uppercase tracking-[0.18em] text-white/45">{label}</p>
        <p className="mt-2 text-xl font-semibold text-white">{value}</p>
      </div>
    </div>
  );
}
