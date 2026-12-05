import api from "./api";

const normalizeThread = (thread) => ({
  ...thread,
  id: thread._id || thread.id,
  createdAt: thread.createdAt ? new Date(thread.createdAt).toLocaleDateString() : "",
});

export const getChatThreads = async () => {
  const { data } = await api.get("/chats");
  return (data.threads || []).map(normalizeThread);
};

export const createChatThread = async (name) => {
  const { data } = await api.post("/chats", { name });
  return normalizeThread(data.thread);
};

export const renameChatThread = async (id, name) => {
  const { data } = await api.put(`/chats/${id}`, { name });
  return normalizeThread(data.thread);
};

export const deleteChatThread = async (id) => {
  await api.delete(`/chats/${id}`);
};

export const sendChatMessage = async (id, message) => {
  const { data } = await api.post(`/chats/${id}/messages`, { message });
  return {
    thread: normalizeThread(data.thread),
    reply: data.reply,
  };
};
