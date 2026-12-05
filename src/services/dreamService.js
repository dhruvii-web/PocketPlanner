import api from "./api";

const normalizeDream = (goal) => ({
  ...goal,
  id: goal._id || goal.id,
  name: goal.title || goal.name || "",
  investedAmount: Number(goal.savedAmount ?? goal.investedAmount ?? 0),
  targetAmount: Number(goal.targetAmount ?? 0),
  monthlyInvestment: Number(goal.monthlyInvestment ?? 0),
  frequency: goal.frequency || "monthly",
  reminderFrequency: goal.reminderFrequency || "daily",
  achieved: Boolean(goal.achieved || goal.status === "Completed"),
});

export const getDreams = async () => {
  const { data } = await api.get("/goals");
  return (data.goals || []).map(normalizeDream);
};

export const createDream = async (payload) => {
  const { data } = await api.post("/goals", {
    title: payload.name,
    targetAmount: Number(payload.targetAmount),
    savedAmount: Number(payload.investedAmount || 0),
    frequency: payload.frequency || "monthly",
    monthlyInvestment: Number(payload.monthlyInvestment || 0),
    reminderFrequency: payload.reminderFrequency || "daily",
    category: payload.category || "Dream",
    priority: payload.priority || "Medium",
  });
  return normalizeDream(data.goal);
};

export const updateDream = async (id, payload) => {
  const { data } = await api.put(`/goals/${id}`, {
    title: payload.name,
    targetAmount: payload.targetAmount !== undefined ? Number(payload.targetAmount) : undefined,
    savedAmount: payload.investedAmount !== undefined ? Number(payload.investedAmount) : undefined,
    frequency: payload.frequency,
    monthlyInvestment: payload.monthlyInvestment !== undefined ? Number(payload.monthlyInvestment) : undefined,
    reminderFrequency: payload.reminderFrequency,
  });
  return normalizeDream(data.goal);
};

export const deleteDream = async (id) => {
  await api.delete(`/goals/${id}`);
};
