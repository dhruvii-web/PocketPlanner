import api from "./api";

const normalizeReminder = (r) => ({
  ...r,
  id: r._id || r.id,
});

export const getReminders = async () => {
  const { data } = await api.get("/reminders");
  return (data.reminders || []).map(normalizeReminder);
};

export const createReminder = async (payload) => {
  const { data } = await api.post("/reminders", payload);
  return normalizeReminder(data.reminder);
};

export const updateReminder = async (id, payload) => {
  const { data } = await api.put(`/reminders/${id}`, payload);
  return normalizeReminder(data.reminder);
};

export const deleteReminder = async (id) => {
  await api.delete(`/reminders/${id}`);
};
