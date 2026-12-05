import ChatThread from "../models/ChatThread.js";
import Expense from "../models/Expense.js";
import Goal from "../models/Goal.js";
import Trip from "../models/Trip.js";
import Split from "../models/Split.js";
import { generateGeneralPocketGuideReply } from "../services/pocketGuideService.js";

const buildPocketGuideContext = async (userId) => {
  const [expenses, goals, trips, splits] = await Promise.all([
    Expense.find({ user: userId }).sort({ date: -1 }).limit(50),
    Goal.find({ user: userId }).sort({ createdAt: -1 }),
    Trip.find({ user: userId }).sort({ createdAt: -1 }),
    Split.find({ user: userId }).sort({ createdAt: -1 }),
  ]);

  let totalIncome = 0;
  let totalExpense = 0;
  const categories = {};

  expenses.forEach((e) => {
    if (e.type === "Income") {
      totalIncome += e.amount;
    } else {
      totalExpense += e.amount;
      categories[e.category] = (categories[e.category] || 0) + e.amount;
    }
  });

  const topEntry = Object.entries(categories).sort(([, a], [, b]) => b - a)[0];

  return {
    summary: {
      totalIncome,
      totalExpense,
      balance: totalIncome - totalExpense,
    },
    topCategory: topEntry ? { name: topEntry[0], amount: topEntry[1] } : null,
    categories,
    goals: goals.map((g) => ({
      title: g.title,
      targetAmount: g.targetAmount,
      savedAmount: g.savedAmount,
      progress: g.progress,
      achieved: g.achieved,
    })),
    trips: trips.map((t) => ({
      name: t.name,
      destination: t.destination,
      budget: t.budget,
      days: t.days,
      travellers: t.travellers,
    })),
    activeSplitsCount: splits.filter((s) => s.status !== "settled").length,
  };
};

export const getThreads = async (req, res) => {
  const threads = await ChatThread.find({ user: req.user._id }).sort({ updatedAt: -1 });
  res.json({ success: true, count: threads.length, threads });
};

export const createThread = async (req, res) => {
  const name = (req.body.name || "New Chat").trim();
  const thread = await ChatThread.create({
    user: req.user._id,
    name,
    messages: [
      {
        sender: "bot",
        text: "Hi! I'm PocketGuide 👋\n\nI can help you understand spending, savings, investments, trips, goals, bill splitting (Divido), and financial planning.\n\nAsk me anything.",
      },
    ],
  });
  res.status(201).json({ success: true, thread });
};

export const renameThread = async (req, res) => {
  const name = (req.body.name || "").trim();
  if (!name) {
    return res.status(400).json({ success: false, message: "Chat name is required." });
  }

  const thread = await ChatThread.findOneAndUpdate(
    { _id: req.params.id, user: req.user._id },
    { name },
    { new: true }
  );

  if (!thread) {
    return res.status(404).json({ success: false, message: "Chat thread not found." });
  }

  res.json({ success: true, thread });
};

export const deleteThread = async (req, res) => {
  const thread = await ChatThread.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!thread) {
    return res.status(404).json({ success: false, message: "Chat thread not found." });
  }
  res.json({ success: true, message: "Chat thread deleted." });
};

export const sendMessageToThread = async (req, res) => {
  const message = (req.body.message || "").trim();
  if (!message) {
    return res.status(400).json({ success: false, message: "Message cannot be empty." });
  }

  const thread = await ChatThread.findOne({ _id: req.params.id, user: req.user._id });
  if (!thread) {
    return res.status(404).json({ success: false, message: "Chat thread not found." });
  }

  thread.messages.push({ sender: "user", text: message });

  const context = await buildPocketGuideContext(req.user._id);
  const reply = await generateGeneralPocketGuideReply({
    user: req.user,
    context,
    message,
    history: thread.messages,
  });

  thread.messages.push({ sender: "bot", text: reply });
  await thread.save();

  res.json({ success: true, thread, reply });
};

export const askPocketGuideStandalone = async (req, res) => {
  const message = (req.body.message || "").trim();
  if (!message) {
    return res.status(400).json({ success: false, message: "Message cannot be empty." });
  }

  const context = await buildPocketGuideContext(req.user._id);
  const reply = await generateGeneralPocketGuideReply({
    user: req.user,
    context,
    message,
    history: Array.isArray(req.body.history) ? req.body.history : [],
  });

  res.json({ success: true, reply });
};
