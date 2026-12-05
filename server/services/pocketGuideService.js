import { GoogleGenerativeAI } from "@google/generative-ai";

const getModel = () => {
  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_GEMINI_API_KEY;

  if (!apiKey) {
    return null;
  }

  const genAI = new GoogleGenerativeAI(apiKey);

  return genAI.getGenerativeModel({
    model: process.env.GEMINI_MODEL || "gemini-2.5-flash",
  });
};

const buildTripFallbackReply = ({ trip, prompt }) => {
  const budget = Number(trip?.budget || 0);
  const days = Math.max(1, Number(trip?.days || 1));
  const travellers = Math.max(1, Number(trip?.travellers || 1));
  const dailyBudget = Math.round(budget / days);
  const perPersonBudget = Math.round(budget / travellers);

  return [
    `Here is a practical plan for ${trip?.name || "your trip"} to ${trip?.destination || "your destination"}:`,
    `• Budget pace: ₹${dailyBudget.toLocaleString()} per day across ${days} days (₹${perPersonBudget.toLocaleString()} per traveller).`,
    `• Suggested split: ~40% stay & transit, ~30% food & local travel, ~20% activities, ~10% emergency buffer.`,
    `• Checklist tip: Lock flights and stay first, verify visa/ID documents, and track shared expenses in Divido.`,
    prompt ? `\nRegarding "${prompt}": focus on booking refundable stays early to keep your per-day budget under ₹${dailyBudget.toLocaleString()}.` : "",
  ]
    .filter(Boolean)
    .join("\n");
};

const buildGeneralFallbackReply = ({ user, context, message }) => {
  const totalIncome = Number(context?.summary?.totalIncome || 0);
  const totalExpense = Number(context?.summary?.totalExpense || 0);
  const balance = totalIncome - totalExpense;
  const savingsRate = totalIncome > 0 ? Math.round((balance / totalIncome) * 100) : 0;
  const goalsCount = context?.goals?.length || 0;
  const tripsCount = context?.trips?.length || 0;
  const topCategory = context?.topCategory;

  const lines = [
    `Hi ${user?.fullName || "there"} — here is a grounded snapshot based on your Pocket Planner records:`,
  ];

  if (totalIncome > 0 || totalExpense > 0) {
    lines.push(
      `• Cashflow: Income ₹${totalIncome.toLocaleString()} vs Expenses ₹${totalExpense.toLocaleString()} (Net balance ₹${balance.toLocaleString()}, savings rate ~${savingsRate}%).`
    );
  } else {
    lines.push("• Cashflow: You haven't logged expenses or income in IntelliTrack yet. Start by adding your monthly income and regular expenses.");
  }

  if (topCategory?.name) {
    lines.push(`• Highest spending category: ${topCategory.name} at ₹${Number(topCategory.amount || 0).toLocaleString()}.`);
  }

  if (goalsCount > 0) {
    const activeGoal = context.goals[0];
    lines.push(
      `• Goal focus: "${activeGoal.title}" is at ${activeGoal.progress || 0}% (₹${Number(activeGoal.savedAmount || 0).toLocaleString()} / ₹${Number(activeGoal.targetAmount || 0).toLocaleString()}).`
    );
  }

  if (tripsCount > 0) {
    const nextTrip = context.trips[0];
    lines.push(`• Upcoming trip: ${nextTrip.name} (${nextTrip.destination}) with a ₹${Number(nextTrip.budget || 0).toLocaleString()} budget.`);
  }

  const lower = String(message || "").toLowerCase();
  if (lower.includes("invest") || lower.includes("sip") || lower.includes("save") || lower.includes("gold")) {
    lines.push(
      "• Suggested next step: Keep at least 3–6 months of core expenses in an emergency fund or liquid FD, then channel monthly surplus into diversified index funds / SIPs aligned with your Visiona timelines."
    );
  } else if (lower.includes("trip") || lower.includes("travel")) {
    lines.push(
      "• Travel tip: Separate trip savings into a Visiona goal and track shared group costs inside Itenera & Divido."
    );
  } else {
    lines.push(
      "• Next action: Try categorizing any unconfirmed IntelliTrack expenses and setting a monthly contribution target in Visiona."
    );
  }

  lines.push(
    "\nPocketGuide Note: This suggestion is based on your financial activity and general market context. Please make decisions carefully."
  );

  return lines.join("\n");
};

export const generatePocketGuideReply = async ({ trip, messages = [], prompt }) => {
  const model = getModel();

  if (!model) {
    return buildTripFallbackReply({ trip, prompt });
  }

  const context = {
    trip,
    recentMessages: messages.slice(-12),
  };

  const instruction = `
You are PocketGuide, the AI trip assistant inside Pocket Planner.

Help with:
- trip planning
- family or group coordination
- budgets and packing
- local travel decisions
- itinerary suggestions
- chat-based help for the trip group

Keep responses concise, practical, and friendly.
When trip context is missing, ask one clarifying question.

Trip context:
${JSON.stringify(context, null, 2)}

User message:
${prompt}
`;

  try {
    const result = await model.generateContent(instruction);
    return result.response.text();
  } catch (error) {
    console.warn("PocketGuide Gemini trip fallback used:", error.message);
    return buildTripFallbackReply({ trip, prompt });
  }
};

export const generateGeneralPocketGuideReply = async ({ user, context, message, history = [] }) => {
  const model = getModel();

  if (!model) {
    return buildGeneralFallbackReply({ user, context, message });
  }

  const prompt = `
You are PocketGuide, an intelligent personal finance assistant inside Pocket Planner.

Tone: Professional, calm, practical, concise, easy to understand.
Use USER CONTEXT to personalize your answer. Never guarantee returns.

USER CONTEXT:
${JSON.stringify(context, null, 2)}

RECENT CONVERSATION:
${JSON.stringify(history.slice(-8), null, 2)}

USER QUESTION:
${message}

If giving investment or financial suggestions include:
"PocketGuide Note: This suggestion is based on your financial activity and general market context. Please make decisions carefully."
`;

  try {
    const result = await model.generateContent(prompt);
    return result.response.text();
  } catch (error) {
    console.warn("PocketGuide Gemini chat fallback used:", error.message);
    return buildGeneralFallbackReply({ user, context, message });
  }
};
