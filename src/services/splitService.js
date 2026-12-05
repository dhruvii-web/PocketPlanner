import api from "./api";

const normalizeSplit = (split) => ({
  ...split,
  id: split._id || split.id,
  name: split.groupName || split.name || "",
  totalAmount: Number(split.totalAmount || 0),
  description: split.description || "",
  status: split.status || "active",
  members: Array.isArray(split.members) ? split.members : [],
  expenses: Array.isArray(split.expenses) ? split.expenses : [],
  settlements: Array.isArray(split.settlements) ? split.settlements : [],
  pendingPayments: Array.isArray(split.pendingPayments) ? split.pendingPayments : [],
});

export const getSplits = async () => {
  const { data } = await api.get("/splits");
  return (data.splits || []).map(normalizeSplit);
};

export const createSplit = async (payload) => {
  const { data } = await api.post("/splits", {
    groupName: payload.name,
    description: payload.description || "",
    totalAmount: Number(payload.totalAmount || 0),
    status: payload.status || "active",
    members: payload.members || [],
    expenses: payload.expenses || [],
    settlements: payload.settlements || [],
    pendingPayments: payload.pendingPayments || [],
  });
  return normalizeSplit(data.split);
};

export const updateSplit = async (id, payload) => {
  const { data } = await api.put(`/splits/${id}`, {
    groupName: payload.name,
    description: payload.description,
    totalAmount: payload.totalAmount !== undefined ? Number(payload.totalAmount) : undefined,
    status: payload.status,
    members: payload.members,
    expenses: payload.expenses,
    settlements: payload.settlements,
    pendingPayments: payload.pendingPayments,
  });
  return normalizeSplit(data.split);
};

export const deleteSplit = async (id) => {
  await api.delete(`/splits/${id}`);
};
