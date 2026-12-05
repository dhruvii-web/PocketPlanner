import Goal from "../models/Goal.js";

const buildGoalPayload = (body, existing = null) => {
  const title = (body.title ?? body.name ?? existing?.title ?? "").trim();
  const targetAmount = Number(body.targetAmount ?? existing?.targetAmount ?? 0);
  const savedAmount = Math.max(0, Number(body.savedAmount ?? body.investedAmount ?? existing?.savedAmount ?? 0));
  const monthlyInvestment = Math.max(0, Number(body.monthlyInvestment ?? existing?.monthlyInvestment ?? 0));
  const progress = targetAmount > 0 ? Math.min(100, Math.round((savedAmount / targetAmount) * 100)) : 0;
  const achieved = targetAmount > 0 && savedAmount >= targetAmount;
  const status = achieved ? "Completed" : body.status || existing?.status || "In Progress";

  return {
    title,
    category: body.category ?? existing?.category ?? "General",
    targetAmount,
    savedAmount,
    frequency: body.frequency ?? existing?.frequency ?? "monthly",
    monthlyInvestment,
    reminderFrequency: body.reminderFrequency ?? existing?.reminderFrequency ?? "daily",
    targetDate: body.targetDate ?? existing?.targetDate ?? "",
    priority: body.priority ?? existing?.priority ?? "Medium",
    progress,
    achieved,
    status,
  };
};

export const getGoals = async (req, res) => {
  const goals = await Goal.find({ user: req.user._id }).sort({ createdAt: -1 });

  res.json({
    success: true,
    count: goals.length,
    goals,
  });
};

export const createGoal = async (req, res) => {
  const payload = buildGoalPayload(req.body);

  if (!payload.title || payload.targetAmount <= 0) {
    return res.status(400).json({
      success: false,
      message: "Dream title and a positive targetAmount are required.",
    });
  }

  const goal = await Goal.create({
    user: req.user._id,
    ...payload,
  });

  res.status(201).json({
    success: true,
    message: "Goal created successfully.",
    goal,
  });
};

export const updateGoal = async (req, res) => {
  const existing = await Goal.findOne({ _id: req.params.id, user: req.user._id });

  if (!existing) {
    return res.status(404).json({
      success: false,
      message: "Goal not found.",
    });
  }

  const payload = buildGoalPayload(req.body, existing);

  if (!payload.title || payload.targetAmount <= 0) {
    return res.status(400).json({
      success: false,
      message: "Dream title and a positive targetAmount are required.",
    });
  }

  Object.assign(existing, payload);
  await existing.save();

  res.json({
    success: true,
    message: "Goal updated successfully.",
    goal: existing,
  });
};

export const deleteGoal = async (req, res) => {
  const goal = await Goal.findOneAndDelete({ _id: req.params.id, user: req.user._id });

  if (!goal) {
    return res.status(404).json({
      success: false,
      message: "Goal not found.",
    });
  }

  res.json({
    success: true,
    message: "Goal deleted successfully.",
  });
};
