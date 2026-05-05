"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";

import { Button } from "@/components/ui/button";

export interface LaunchCampaignState {
  message: string;
  tone: "success" | "info";
}

const initialState: LaunchCampaignState = {
  message: "",
  tone: "info"
};

export function CampaignLaunchForm({
  campaignId,
  targetCount,
  canLaunch,
  launchAction
}: {
  campaignId: string;
  targetCount: number;
  canLaunch: boolean;
  launchAction: (
    prevState: LaunchCampaignState,
    formData: FormData
  ) => Promise<LaunchCampaignState>;
}) {
  const [state, formAction] = useActionState(launchAction, initialState);

  return (
    <form action={formAction} className="mt-4">
      <input type="hidden" name="campaignId" value={campaignId} />
      <input type="hidden" name="targetCount" value={String(targetCount)} />
      <SubmitButton canLaunch={canLaunch} />
      {state.message ? (
        <p
          className={`mt-3 text-sm ${
            state.tone === "success" ? "text-signal" : "text-white/60"
          }`}
        >
          {state.message}
        </p>
      ) : null}
    </form>
  );
}

function SubmitButton({ canLaunch }: { canLaunch: boolean }) {
  const { pending } = useFormStatus();

  return (
    <Button className="w-full disabled:cursor-not-allowed disabled:opacity-50" type="submit" disabled={pending || !canLaunch}>
      {pending ? "Launching..." : canLaunch ? "Launch campaign" : "No recipients available"}
    </Button>
  );
}
