import { WebClient } from "@slack/web-api";

const botToken = process.env.SLACK_BOT_TOKEN;
const alertChannelId = process.env.SLACK_ALERT_CHANNEL_ID;

const slack = botToken ? new WebClient(botToken) : null;

export async function sendSlackSignalAlert(input: {
  tenantSlug: string;
  userEmail: string;
  provider: string;
  severity: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  signalType: string;
  summary: string;
  scoreDelta: number;
  nextScore: number;
  nextStatus: string;
}) {
  if (!slack) {
    return {
      sent: false,
      reason: "Slack credentials not configured"
    };
  }

  const severityEmoji =
    input.severity === "CRITICAL"
      ? ":rotating_light:"
      : input.severity === "HIGH"
        ? ":warning:"
        : input.severity === "MEDIUM"
          ? ":large_blue_circle:"
          : ":white_circle:";

  const lesson = buildMicrolesson(input);

  const slackUser = await slack.users.lookupByEmail({
    email: input.userEmail
  });

  const userId = slackUser.user?.id;

  if (!userId) {
    return {
      sent: false,
      reason: `No Slack user was found for ${input.userEmail}`
    };
  }

  const introMessage = await slack.chat.postMessage({
    channel: userId,
    text: `${lesson.title} — quick security coaching follow-up.`,
    blocks: [
      {
        type: "header",
        text: {
          type: "plain_text",
          text: `${severityEmoji} ${lesson.title}`
        }
      },
      {
        type: "section",
        text: {
          type: "mrkdwn",
          text:
            `We detected a new *${input.severity.toLowerCase()}* security signal tied to your account.\n\n` +
            `*What happened*\n${input.summary}\n\n` +
            `*Why this matters*\n${lesson.whyItMatters}`
        }
      },
      {
        type: "section",
        fields: [
          {
            type: "mrkdwn",
            text: `*Provider:*\n${input.provider}`
          },
          {
            type: "mrkdwn",
            text: `*Signal Type:*\n${input.signalType}`
          },
          {
            type: "mrkdwn",
            text: `*Risk Score Impact:*\n+${input.scoreDelta}`
          },
          {
            type: "mrkdwn",
            text: `*Updated Score:*\n${input.nextScore} (${input.nextStatus})`
          }
        ]
      },
      {
        type: "section",
        text: {
          type: "mrkdwn",
          text:
            `*What to do next*\n` +
            `• ${lesson.steps[0]}\n` +
            `• ${lesson.steps[1]}\n` +
            `• ${lesson.steps[2]}`
        }
      },
      {
        type: "section",
        text: {
          type: "mrkdwn",
          text: `*Knowledge check*\n${lesson.knowledgeCheck}`
        }
      }
    ]
  });

  await slack.chat.postMessage({
    channel: userId,
    thread_ts: introMessage.ts,
    text: "Knowledge check and completion",
    blocks: [
      {
        type: "section",
        text: {
          type: "mrkdwn",
          text:
            "*Quick knowledge check*\n" +
            "Which of these is the safest next step after this kind of signal?"
        }
      },
      {
        type: "section",
        text: {
          type: "mrkdwn",
          text: `1. ${lesson.quizOptions[0]}\n2. ${lesson.quizOptions[1]}\n3. ${lesson.quizOptions[2]}`
        }
      },
      {
        type: "section",
        text: {
          type: "mrkdwn",
          text:
            `*Suggested answer*\n${lesson.correctAnswer}\n\n` +
            `*Why*\n${lesson.answerExplanation}`
        }
      },
      {
        type: "context",
        elements: [
          {
            type: "mrkdwn",
            text: "Status: completed"
          }
        ]
      }
    ]
  });

  if (alertChannelId) {
    await slack.chat.postMessage({
      channel: alertChannelId,
      text: `${severityEmoji} Microlesson sent to ${input.userEmail} after ${input.signalType}`,
      blocks: [
        {
          type: "section",
          text: {
            type: "mrkdwn",
            text:
              `${severityEmoji} Sent a Slack microlesson to *${input.userEmail}* after a *${input.severity}* signal.\n` +
              `*Signal:* ${input.signalType}\n*Provider:* ${input.provider}\n*Updated score:* ${input.nextScore} (${input.nextStatus})`
          }
        }
      ]
    });
  }

  return {
    sent: true,
    recipientSlackUserId: userId,
    alertedChannel: Boolean(alertChannelId)
  };
}

function buildMicrolesson(input: {
  signalType: string;
  provider: string;
  summary: string;
}) {
  if (input.signalType === "impossible_travel_login") {
    return {
      title: "Identity Verification Check-in",
      whyItMatters:
        "Impossible-travel events can indicate account sharing, session theft, or unauthorized access from a new location.",
      steps: [
        "Confirm whether you recently signed in from the reported location or device.",
        "If the activity was unexpected, reset your password and re-check your MFA settings.",
        "Report the event to your security team if you cannot confidently explain the sign-in."
      ],
      knowledgeCheck:
        "If you see a sign-in alert from a location you do not recognize, what is the first thing you should verify before retrying access?",
      quizOptions: [
        "Confirm whether the sign-in came from one of your devices or an expected travel location.",
        "Ignore the alert if you can still access your account normally.",
        "Retry the same sign-in flow several times to see if the alert clears itself."
      ],
      correctAnswer:
        "Confirm whether the sign-in came from one of your devices or an expected travel location.",
      answerExplanation:
        "Verification comes first. Retrying or ignoring the alert can delay response if the sign-in was not legitimate."
    };
  }

  if (input.signalType === "credential_lure_click") {
    return {
      title: "Phishing Follow-up Lesson",
      whyItMatters:
        "Credential lures are designed to create urgency so users reveal passwords or MFA codes before they pause and verify context.",
      steps: [
        "Do not re-open the message or site until you verify the sender through a trusted channel.",
        "Reset any credentials that may have been entered into the spoofed page.",
        "Report the message so similar lures can be blocked for the rest of the organization."
      ],
      knowledgeCheck:
        "What clues usually distinguish an urgent payroll or benefits message from a spoofed credential lure?",
      quizOptions: [
        "Verify the sender and destination URL through a trusted internal channel before taking action.",
        "Assume internal-looking payroll requests are legitimate if they sound urgent.",
        "Forward the suspicious link to coworkers to ask whether they think it looks safe."
      ],
      correctAnswer:
        "Verify the sender and destination URL through a trusted internal channel before taking action.",
      answerExplanation:
        "Credential lures rely on urgency and familiarity. Verification through a trusted channel breaks that pattern."
    };
  }

  if (input.signalType === "mfa_disabled") {
    return {
      title: "MFA Reset Hygiene",
      whyItMatters:
        "When MFA settings change near a password reset, attackers sometimes try to create a short window where they can sign in without a second factor.",
      steps: [
        "Review your MFA methods and confirm that each enrolled device belongs to you.",
        "Re-enable any disabled factor before continuing with sensitive work.",
        "Contact security immediately if the MFA change was not initiated by you."
      ],
      knowledgeCheck:
        "Why is a password reset followed by an MFA change considered a higher-risk sequence than either event alone?",
      quizOptions: [
        "Because it can create a short window where an attacker tries to remove strong authentication after taking over credentials.",
        "Because MFA changes always happen automatically after every password reset.",
        "Because password resets are safe, but MFA changes are never security-relevant."
      ],
      correctAnswer:
        "Because it can create a short window where an attacker tries to remove strong authentication after taking over credentials.",
      answerExplanation:
        "The sequence matters. Combined identity events often reveal a more meaningful risk pattern than a single event on its own."
    };
  }

  return {
    title: "Security Awareness Follow-up",
    whyItMatters:
      "Behavioral and identity signals help detect when extra coaching or verification may be needed before a small issue turns into an incident.",
    steps: [
      "Pause and verify whether the recent activity matches your normal workflow.",
      "Check with your team or security contact before retrying anything that feels unusual.",
      "Use trusted internal channels to report suspicious events quickly."
    ],
    knowledgeCheck:
      "What is the safest next step when a security event seems unusual but you are not sure whether it is legitimate?",
    quizOptions: [
      "Pause and verify the activity through a trusted internal path before proceeding.",
      "Assume it is harmless if the system still lets you continue.",
      "Wait a few days and see if the event happens again before telling anyone."
    ],
    correctAnswer:
      "Pause and verify the activity through a trusted internal path before proceeding.",
    answerExplanation:
      "Fast verification is usually safer than either blind trust or passive waiting."
  };
}
