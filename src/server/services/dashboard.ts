import { CampaignStatus, DeliveryStatus } from "@prisma/client";

import { prisma } from "@/server/db/client";

const severityWeight = {
  LOW: 1,
  MEDIUM: 2,
  HIGH: 3,
  CRITICAL: 4
} as const;

export async function getTenantSummary(tenantSlug: string) {
  const tenant = await prisma.tenant.findUniqueOrThrow({
    where: { slug: tenantSlug },
    include: {
      _count: {
        select: {
          riskProfiles: true,
          trainingCampaigns: true
        }
      },
      riskProfiles: {
        select: {
          status: true
        }
      }
    }
  });

  const highRiskUsers = tenant.riskProfiles.filter((profile) =>
    ["HIGH", "CRITICAL"].includes(profile.status)
  ).length;

  return {
    tenantName: tenant.name,
    tenantSlug: tenant.slug,
    activeUsers: tenant._count.riskProfiles,
    highRiskUsers,
    campaignsToday: tenant._count.trainingCampaigns,
    automationCoverage: "78%"
  };
}

export async function getRiskProfiles(tenantSlug: string) {
  const profiles = await prisma.userRiskProfile.findMany({
    where: {
      tenant: {
        slug: tenantSlug
      }
    },
    orderBy: {
      currentScore: "desc"
    },
    include: {
      riskSignals: {
        orderBy: {
          detectedAt: "desc"
        },
        take: 1
      }
    }
  });

  return profiles.map((profile) => ({
    id: profile.id,
    displayName: profile.displayName,
    email: profile.email,
    department: profile.department,
    currentScore: profile.currentScore,
    status: profile.status,
    dominantRisk: profile.riskSignals[0]?.summary ?? "No active signal summary",
    lastSignalMinutesAgo: profile.lastSignalAt
      ? minutesBetween(new Date(), profile.lastSignalAt)
      : 0,
    urgencyBand:
      profile.currentScore >= 80
        ? "Immediate action"
        : profile.currentScore >= 60
          ? "Escalate today"
          : "Monitor"
  }));
}

export async function getRecentSignals(tenantSlug: string, limit: number) {
  const signals = await prisma.riskSignal.findMany({
    where: {
      profile: {
        tenant: {
          slug: tenantSlug
        }
      }
    },
    orderBy: [
      {
        detectedAt: "desc"
      },
      {
        id: "desc"
      }
    ],
    take: limit,
    include: {
      profile: {
        select: {
          displayName: true
        }
      }
    }
  });

  return signals.map((signal) => ({
    id: signal.id,
    provider: formatProvider(signal.provider),
    signalType: signal.signalType,
    severity: signal.severity,
    summary: `${signal.summary} (${signal.profile.displayName})`,
    scoreDelta: signal.scoreDelta,
    detectedMinutesAgo: minutesBetween(new Date(), signal.detectedAt),
    impactWeight: severityWeight[signal.severity] * signal.scoreDelta
  }));
}

export async function getTrainingCampaigns(tenantSlug: string) {
  const campaigns = await prisma.trainingCampaign.findMany({
    where: {
      tenant: {
        slug: tenantSlug
      }
    },
    orderBy: [
      {
        status: "asc"
      },
      {
        createdAt: "desc"
      }
    ],
    include: {
      deliveries: {
        where: {
          status: {
            in: [DeliveryStatus.QUEUED, DeliveryStatus.SENT]
          }
        }
      },
      tenant: {
        include: {
          riskProfiles: {
            select: {
              id: true,
              currentScore: true
            }
          }
        }
      }
    }
  });

  return campaigns.map((campaign) => {
    const queuedRecipients = campaign.deliveries.length;
    const eligibleRecipients = getEligibleProfileIdsForCampaign(campaign).length;
    const availableRecipients = Math.max(0, eligibleRecipients - queuedRecipients);

    return {
      id: campaign.id,
      title: campaign.title,
      audienceRule: campaign.audienceRule,
      status: campaign.status,
      channel: campaign.channel,
      queuedRecipients,
      eligibleRecipients,
      availableRecipients
    };
  });
}

export async function launchCampaignForTenant(
  tenantSlug: string,
  campaignId: string,
  targetCount: number
) {
  const campaign = await prisma.trainingCampaign.findFirstOrThrow({
    where: {
      id: campaignId,
      tenant: {
        slug: tenantSlug
      }
    },
    include: {
      deliveries: {
        select: {
          profileId: true
        }
      }
    }
  });

  const existingProfileIds = new Set(campaign.deliveries.map((delivery) => delivery.profileId));

  const targetProfiles = await prisma.userRiskProfile.findMany({
    where: {
      tenant: {
        slug: tenantSlug
      }
    },
    orderBy: {
      currentScore: "desc"
    }
  });

  const eligibleProfileIds = new Set(getEligibleProfileIdsForCampaign(campaign, targetProfiles));
  const launchableProfiles = targetProfiles
    .filter((profile) => eligibleProfileIds.has(profile.id) && !existingProfileIds.has(profile.id))
    .slice(0, targetCount);

  if (launchableProfiles.length === 0) {
    return {
      launchedCount: 0,
      campaignTitle: campaign.title
    };
  }

  await prisma.$transaction([
    prisma.delivery.createMany({
      data: launchableProfiles.map((profile) => ({
        campaignId: campaign.id,
        profileId: profile.id,
        status: DeliveryStatus.QUEUED
      })),
      skipDuplicates: true
    }),
    prisma.trainingCampaign.update({
      where: {
        id: campaign.id
      },
      data: {
        status: campaign.status === CampaignStatus.DRAFT ? CampaignStatus.READY : CampaignStatus.RUNNING,
        scheduledFor: new Date()
      }
    })
  ]);

  return {
    launchedCount: launchableProfiles.length,
    campaignTitle: campaign.title
  };
}

function minutesBetween(later: Date, earlier: Date) {
  return Math.max(0, Math.round((later.getTime() - earlier.getTime()) / 60_000));
}

function formatProvider(provider: string) {
  switch (provider) {
    case "GOOGLE_WORKSPACE":
      return "Google Workspace";
    case "MICROSOFT_TEAMS":
      return "Microsoft Teams";
    case "BROWSER_EXTENSION":
      return "Browser Extension";
    case "OKTA":
      return "Okta";
    case "SLACK":
      return "Slack";
    default:
      return provider;
  }
}

function getEligibleProfileIdsForCampaign(
  campaign: {
    title: string;
    audienceRule: string;
    deliveries?: Array<{ profileId: string }>;
    tenant?: {
      riskProfiles: Array<{ id: string; currentScore: number }>;
    };
  },
  profilesOverride?: Array<{ id: string; currentScore: number }>
) {
  const profiles = profilesOverride ?? campaign.tenant?.riskProfiles ?? [];

  if (campaign.title === "MFA Reset Hygiene") {
    return profiles.filter((profile) => profile.currentScore >= 70).map((profile) => profile.id);
  }

  if (campaign.title === "Payroll Phishing Follow-up") {
    return profiles.filter((profile) => profile.currentScore >= 60).map((profile) => profile.id);
  }

  if (campaign.title === "Suspicious Browser Prompt Primer") {
    return profiles.filter((profile) => profile.currentScore >= 20).map((profile) => profile.id);
  }

  return profiles.map((profile) => profile.id);
}
