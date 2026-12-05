import api from "./api";

export const askAI = async (message, history = []) => {
  try {
    const { data } = await api.post("/guide/ask", { message, history });
    return data.reply;
  } catch (error) {
    console.error("PocketGuide error:", error);
    return error?.userMessage || "PocketGuide is having trouble responding right now. Please try again.";
  }
};
