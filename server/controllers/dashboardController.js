import Expense from "../models/Expense.js";
import Goal from "../models/Goal.js";
import Trip from "../models/Trip.js";
import Split from "../models/Split.js";
import LinkedAccount from "../models/LinkedAccount.js";
import PaymentConnection from "../models/PaymentConnection.js";
import PaymentTransaction from "../models/PaymentTransaction.js";

const STAGES = [
  { name: "Survivor", color: "bg-red-500" },
  { name: "Stabilizing", color: "bg-orange-500" },
  { name: "Balancer", color: "bg-yellow-500" },
  { name: "Builder", color: "bg-green-500" },
  { name: "Strategist", color: "bg-blue-500" },
  { name: "Architect", color: "bg-indigo-500" },
  { name: "Elite", color: "bg-purple-500" },
];

const computeStage = ({ totalIncome, totalExpense, goals, accountsCount, transactionsCount }) => {
  let score = 15;
  if (transactionsCount >= 1) score += 10;
  if (transactionsCount >= 5) score += 10;
  if (accountsCount >= 1) score += 10;
  if (goals.length >= 1) score += 15;
  if (totalIncome > 0) {
    const savingsRate = (totalIncome - totalExpense) / totalIncome;
    if (savingsRate >= 0.3) score += 25;
    else if (savingsRate >= 0.15) score += 15;
    else if (savingsRate > 0) score += 8;
  }
  if (goals.some((g) => g.achieved || g.progress >= 50)) score += 15;

  const progress = Math.max(5, Math.min(100, Math.round(score)));
  const index = Math.min(Math.floor(progress / (100 / STAGES.length)), STAGES.length - 1);
  const currentStage = STAGES[index];
  const nextStage = STAGES[Math.min(index + 1, STAGES.length - 1)];

  return { progress, currentStage, nextStage };
};

const buildInsights = ({ expenses, goals, trips, splits, payzoConnections, totalIncome, totalExpense }) => {
  const insights = [];
  const unconfirmedCount = expenses.filter((e) => e.type === "Expense" && e.category === "Uncategorized").length;

  if (unconfirmedCount > 0) {
    insights.push({
      icon: "⚠️",
      title: `${unconfirmedCount} uncategorized expense${unconfirmedCount > 1 ? "s" : ""}`,
      message: "Head to IntelliTrack to confirm categories so your spending breakdown stays accurate.",
    });
  }

  const categoryTotals = {};
  expenses
    .filter((e) => e.type === "Expense")
    .forEach((e) => {
      categoryTotals[e.category] = (categoryTotals[e.category] || 0) + e.amount;
    });

  const topCategory = Object.entries(categoryTotals).sort(([, a], [, b]) => b - a)[0];
  if (topCategory) {
    insights.push({
      icon: "📊",
      title: `Top spend: ${topCategory[0]}`,
      message: `You have spent ₹${topCategory[1].toLocaleString()} in ${topCategory[0]} so far.`,
    });
  }

  if (totalIncome > 0) {
    const savingsRate = Math.round(((totalIncome - totalExpense) / totalIncome) * 100);
    insights.push({
      icon: savingsRate >= 20 ? "💰" : "📉",
      title: savingsRate >= 20 ? "Healthy savings pace" : "Watch your monthly margin",
      message:
        savingsRate >= 20
          ? `You are saving ${savingsRate}% of your logged income (₹${(totalIncome - totalExpense).toLocaleString()} net).`
          : `Your expenses are ${100 - savingsRate}% of logged income. Review discretionary categories to boost savings.`,
    });
  }

  goals.slice(0, 2).forEach((goal) => {
    insights.push({
      icon: goal.achieved ? "🏆" : "🎯",
      title: `${goal.title} (${goal.progress}%)`,
      message: goal.achieved
        ? `Goal achieved! You reached ₹${goal.targetAmount.toLocaleString()}.`
        : `₹${goal.savedAmount.toLocaleString()} saved out of ₹${goal.targetAmount.toLocaleString()}.`,
    });
  });

  trips.slice(0, 1).forEach((trip) => {
    insights.push({
      icon: "✈️",
      title: `Trip plan: ${trip.name}`,
      message: `${trip.destination} • ${trip.days} days • Budget ₹${Number(trip.budget || 0).toLocaleString()}. Check your Itenera checklist.`,
    });
  });

  const activeSplits = splits.filter((s) => s.status !== "settled");
  if (activeSplits.length > 0) {
    insights.push({
      icon: "👥",
      title: `${activeSplits.length} active split bill${activeSplits.length > 1 ? "s" : ""}`,
      message: "Open Divido to review who owes who and mark settled bills.",
    });
  }

  const pendingFamily = payzoConnections.filter((c) => !c.verified);
  if (pendingFamily.length > 0) {
    insights.push({
      icon: "💳",
      title: `${pendingFamily.length} pending Payzo invite${pendingFamily.length > 1 ? "s" : ""}`,
      message: "Verify or resend invites in Payzo to enable family transfers.",
    });
  }

  if (insights.length === 0) {
    insights.push({
      icon: "✨",
      title: "Welcome to Pocket Planner",
      message: "Add an expense in IntelliTrack, create a dream in Visiona, or plan a trip in Itenera to unlock personalized daily insights.",
    });
  }

  return insights;
};

export const getDashboard = async (req, res) => {
  try {
    const [expenses, goals, trips, splits, linkedAccountsCount, payzoConnections, payzoTransactions] =
      await Promise.all([
        Expense.find({ user: req.user._id }).sort({ date: -1, createdAt: -1 }),
        Goal.find({ user: req.user._id }).sort({ createdAt: -1 }),
        Trip.find({ user: req.user._id }).sort({ createdAt: -1 }),
        Split.find({ user: req.user._id }).sort({ createdAt: -1 }),
        LinkedAccount.countDocuments({ user: req.user._id }),
        PaymentConnection.find({ user: req.user._id }),
        PaymentTransaction.find({ user: req.user._id }),
      ]);

    let totalIncome = 0;
    let totalExpense = 0;
    const categoryTotals = {};
    const monthly = {};

    expenses.forEach((expense) => {
      if (expense.type === "Income") {
        totalIncome += expense.amount;
      } else {
        totalExpense += expense.amount;
        categoryTotals[expense.category] = (categoryTotals[expense.category] || 0) + expense.amount;
        const month = new Date(expense.date).toLocaleString("default", { month: "short" });
        monthly[month] = (monthly[month] || 0) + expense.amount;
      }
    });

    const balance = totalIncome - totalExpense;
    const savingsRate = totalIncome > 0 ? Math.round((balance / totalIncome) * 100) : 0;
    const recentExpenses = expenses.slice(0, 5);
    const highestExpense =
      expenses.filter((e) => e.type === "Expense").length > 0
        ? expenses
            .filter((e) => e.type === "Expense")
            .reduce((a, b) => (a.amount > b.amount ? a : b))
        : null;

    const stage = computeStage({
      totalIncome,
      totalExpense,
      goals,
      accountsCount: linkedAccountsCount,
      transactionsCount: expenses.length,
    });

    const insights = buildInsights({
      expenses,
      goals,
      trips,
      splits,
      payzoConnections,
      totalIncome,
      totalExpense,
    });

    res.json({
      success: true,
      summary: {
        totalIncome,
        totalExpense,
        balance,
        savingsRate,
        transactions: expenses.length,
        linkedAccounts: linkedAccountsCount,
        goalsCount: goals.length,
        tripsCount: trips.length,
        activeSplitsCount: splits.filter((s) => s.status !== "settled").length,
        payzoConnectionsCount: payzoConnections.length,
        payzoTransactionsCount: payzoTransactions.length,
      },
      stage,
      recentExpenses,
      categoryBreakdown: categoryTotals,
      monthly,
      highestExpense,
      goals: goals.slice(0, 4),
      trips: trips.slice(0, 3),
      insights,
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      message: "Server Error",
    });
  }
};
