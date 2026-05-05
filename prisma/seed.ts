import {
  CampaignStatus,
  DeliveryChannel,
  DeliveryStatus,
  IntegrationType,
  PrismaClient,
  RiskStatus,
  SignalSeverity
} from "@prisma/client";

const prisma = new PrismaClient();
const demoTargetEmail = process.env.DEMO_SLACK_USER_EMAIL ?? "jon.reyes@northstar.io";
const demoTargetName = process.env.DEMO_SLACK_USER_NAME ?? "Jon Reyes";

async function main() {
  await prisma.delivery.deleteMany();
  await prisma.riskSignal.deleteMany();
  await prisma.trainingCampaign.deleteMany();
  await prisma.userRiskProfile.deleteMany();
  await prisma.tenant.deleteMany();

  const tenant = await prisma.tenant.create({
    data: {
      name: "Northstar Finance",
      slug: "northstar-finance",
      riskProfiles: {
        create: [
          {
            email: "elena.park@northstar.io",
            displayName: "Elena Park",
            department: "Finance",
            currentScore: 88,
            status: RiskStatus.CRITICAL,
            lastSignalAt: minutesAgo(12),
            riskSignals: {
              create: [
                {
                  provider: IntegrationType.OKTA,
                  signalType: "mfa_disabled",
                  severity: SignalSeverity.CRITICAL,
                  scoreDelta: 32,
                  summary: "MFA disabled five minutes after password reset.",
                  metadataJson: {
                    source: "okta",
                    remediation: "Force step-up auth and manager review"
                  },
                  detectedAt: minutesAgo(12)
                }
              ]
            }
          },
          {
            email: "marcus.bell@northstar.io",
            displayName: "Marcus Bell",
            department: "Support",
            currentScore: 71,
            status: RiskStatus.HIGH,
            lastSignalAt: minutesAgo(39),
            riskSignals: {
              create: [
                {
                  provider: IntegrationType.SLACK,
                  signalType: "credential_lure_click",
                  severity: SignalSeverity.HIGH,
                  scoreDelta: 24,
                  summary: "User clicked a simulated payroll credential lure in Slack.",
                  metadataJson: {
                    source: "slack",
                    messageTemplate: "Payroll exception"
                  },
                  detectedAt: minutesAgo(39)
                }
              ]
            }
          },
          {
            email: "nina.shah@northstar.io",
            displayName: "Nina Shah",
            department: "Operations",
            currentScore: 52,
            status: RiskStatus.MEDIUM,
            lastSignalAt: minutesAgo(94),
            riskSignals: {
              create: [
                {
                  provider: IntegrationType.GOOGLE_WORKSPACE,
                  signalType: "new_device_login",
                  severity: SignalSeverity.MEDIUM,
                  scoreDelta: 14,
                  summary: "Dormant account accessed from a new browser fingerprint.",
                  metadataJson: {
                    source: "google-workspace",
                    city: "Austin"
                  },
                  detectedAt: minutesAgo(94)
                }
              ]
            }
          },
          {
            email: demoTargetEmail,
            displayName: demoTargetName,
            department: "Engineering",
            currentScore: 24,
            status: RiskStatus.LOW,
            lastSignalAt: minutesAgo(280),
            riskSignals: {
              create: [
                {
                  provider: IntegrationType.BROWSER_EXTENSION,
                  signalType: "unsafe_download_attempt",
                  severity: SignalSeverity.HIGH,
                  scoreDelta: 19,
                  summary: "Download blocked after visiting a spoofed vendor portal.",
                  metadataJson: {
                    source: "browser-extension",
                    blockedDomain: "payroIl-vendor-secure.example"
                  },
                  detectedAt: minutesAgo(127)
                }
              ]
            }
          }
        ]
      },
      trainingCampaigns: {
        create: [
          {
            title: "MFA Reset Hygiene",
            channel: DeliveryChannel.SLACK,
            status: CampaignStatus.READY,
            audienceRule: "Risk score >= 70 and recent identity signal",
            lessonPrompt:
              "Teach employees how to respond when identity controls change right after a password reset."
          },
          {
            title: "Payroll Phishing Follow-up",
            channel: DeliveryChannel.TEAMS,
            status: CampaignStatus.RUNNING,
            audienceRule: "Clicked lure in last 7 days",
            lessonPrompt:
              "Send a short follow-up lesson after someone interacts with a payroll-themed lure."
          },
          {
            title: "Suspicious Browser Prompt Primer",
            channel: DeliveryChannel.LMS,
            status: CampaignStatus.DRAFT,
            audienceRule: "Browser extension flagged risky prompt",
            lessonPrompt:
              "Explain how spoofed download prompts and fake update banners show up in the browser."
          }
        ]
      }
    },
    include: {
      riskProfiles: true,
      trainingCampaigns: true
    }
  });

  const [marcus] = tenant.riskProfiles.filter((profile) => profile.email === "marcus.bell@northstar.io");
  const payrollCampaign = tenant.trainingCampaigns.find(
    (campaign) => campaign.title === "Payroll Phishing Follow-up"
  );

  if (marcus && payrollCampaign) {
    await prisma.delivery.create({
      data: {
        campaignId: payrollCampaign.id,
        profileId: marcus.id,
        status: DeliveryStatus.SENT,
        sentAt: minutesAgo(18),
        channelMessageId: "teams-msg-001"
      }
    });
  }

  console.log("Seeded Signal Coach database.");
}

function minutesAgo(minutes: number) {
  return new Date(Date.now() - minutes * 60_000);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
