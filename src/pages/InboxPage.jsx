import { useEffect, useState } from "react";
import FormattedText from "../components/FormattedText";
import { getDashboard } from "../services/dashboardService";
import {
  createChatThread,
  deleteChatThread,
  getChatThreads,
  renameChatThread,
  sendChatMessage,
} from "../services/chatService";
import { getSpaces, saveToSpace } from "../services/spaceService";

const InboxPage = () => {
  const [chatThreads, setChatThreads] = useState([]);
  const [selectedThreadId, setSelectedThreadId] = useState("daily-insights");
  const [insights, setInsights] = useState([]);
  const [spaces, setSpaces] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [openMenuId, setOpenMenuId] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [editingName, setEditingName] = useState("");
  const [saveModal, setSaveModal] = useState({ open: false, text: "", sourceTitle: "" });
  const [spaceTitle, setSpaceTitle] = useState("");
  const [statusMessage, setStatusMessage] = useState("");

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        setLoading(true);
        const [threadsData, dashData, spacesData] = await Promise.all([
          getChatThreads(),
          getDashboard().catch(() => ({ insights: [] })),
          getSpaces().catch(() => []),
        ]);
        if (!active) return;
        setChatThreads(threadsData);
        setInsights(dashData?.insights || []);
        setSpaces(spacesData);
      } catch (error) {
        console.error(error);
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, []);

  const showToast = (msg) => {
    setStatusMessage(msg);
    setTimeout(() => setStatusMessage(""), 3000);
  };

  const currentThread = chatThreads.find((t) => t.id === selectedThreadId);
  const messages = currentThread?.messages || [];
  const isInsightsChat = selectedThreadId === "daily-insights";

  const createNewChat = async () => {
    try {
      const created = await createChatThread(`Chat ${chatThreads.length + 1}`);
      setChatThreads((prev) => [created, ...prev]);
      setSelectedThreadId(created.id);
    } catch (error) {
      showToast(error?.userMessage || "Could not create chat.");
    }
  };

  const handleDeleteThread = async (threadId) => {
    try {
      await deleteChatThread(threadId);
      const updated = chatThreads.filter((t) => t.id !== threadId);
      setChatThreads(updated);
      setOpenMenuId(null);
      if (selectedThreadId === threadId) {
        setSelectedThreadId(updated.length > 0 ? updated[0].id : "daily-insights");
      }
    } catch (error) {
      showToast(error?.userMessage || "Could not delete chat.");
    }
  };

  const startRename = (thread) => {
    setEditingId(thread.id);
    setEditingName(thread.name);
    setOpenMenuId(null);
  };

  const submitRename = async (threadId) => {
    if (!editingName.trim()) {
      setEditingId(null);
      return;
    }
    try {
      const updated = await renameChatThread(threadId, editingName.trim());
      setChatThreads((prev) => prev.map((t) => (t.id === threadId ? updated : t)));
      setEditingId(null);
    } catch (error) {
      showToast(error?.userMessage || "Unable to rename chat.");
    }
  };

  const openSaveToSpace = (text, sourceTitle = "") => {
    setSpaceTitle("");
    setSaveModal({ open: true, text, sourceTitle });
  };

  const confirmSaveToSpace = async (e) => {
    e.preventDefault();
    if (!spaceTitle.trim()) return;
    try {
      const updatedSpace = await saveToSpace({
        title: spaceTitle.trim(),
        content: saveModal.text,
        sourceTitle: saveModal.sourceTitle,
      });
      setSpaces((prev) => {
        const exists = prev.some((s) => s.id === updatedSpace.id);
        return exists
          ? prev.map((s) => (s.id === updatedSpace.id ? updatedSpace : s))
          : [updatedSpace, ...prev];
      });
      setSaveModal({ open: false, text: "", sourceTitle: "" });
      showToast(`Saved to "${updatedSpace.title}"`);
    } catch (error) {
      showToast(error?.userMessage || "Unable to save to My Spaces.");
    }
  };

  const sendMessage = async () => {
    if (!input.trim() || !selectedThreadId || isInsightsChat || sending) return;

    const currentInput = input.trim();
    const optimisticMessages = [...messages, { sender: "user", text: currentInput }];

    setChatThreads((prev) =>
      prev.map((t) => (t.id === selectedThreadId ? { ...t, messages: optimisticMessages } : t))
    );
    setInput("");
    setSending(true);

    try {
      const { thread } = await sendChatMessage(selectedThreadId, currentInput);
      setChatThreads((prev) => prev.map((t) => (t.id === selectedThreadId ? thread : t)));
    } catch (error) {
      showToast(error?.userMessage || "PocketGuide failed to respond.");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="flex flex-col md:flex-row h-full bg-[#f5efe6]">
      {/* LEFT PANEL - Chat Threads */}
      <div className="w-full md:w-[280px] shrink-0 border-b md:border-b-0 md:border-r border-black/10 bg-[#f8f4ee] p-4 flex flex-col max-h-60 md:max-h-none overflow-hidden">
        <button
          type="button"
          onClick={createNewChat}
          className="mb-3 w-full px-4 py-2.5 bg-[#5a1a1a] text-white rounded-xl hover:bg-[#4a0f0f] transition font-medium text-sm cursor-pointer"
        >
          + New PocketGuide Chat
        </button>

        <div className="flex-1 overflow-y-auto space-y-2">
          {/* Daily Insights */}
          <div
            onClick={() => setSelectedThreadId("daily-insights")}
            className={`p-3 rounded-xl cursor-pointer transition ${
              selectedThreadId === "daily-insights"
                ? "bg-[#ede4d8] border-2 border-[#5a1a1a]"
                : "bg-white hover:bg-[#f0e8dc]"
            }`}
          >
            <div className="flex items-center gap-2">
              <span className="text-lg">📊</span>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold text-[#5a1a1a] truncate">Daily Insights</p>
                <p className="text-xs text-gray-500 mt-0.5">
                  {insights.length} live insight{insights.length !== 1 ? "s" : ""}
                </p>
              </div>
            </div>
          </div>

          {chatThreads.map((thread) => (
            <div
              key={thread.id}
              onClick={() => setSelectedThreadId(thread.id)}
              className={`p-3 rounded-xl cursor-pointer transition group relative ${
                selectedThreadId === thread.id
                  ? "bg-[#ede4d8] border border-[#5a1a1a]/30"
                  : "bg-white hover:bg-[#f0e8dc]"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex-1 min-w-0">
                  {editingId === thread.id ? (
                    <input
                      type="text"
                      value={editingName}
                      onChange={(e) => setEditingName(e.target.value)}
                      onClick={(e) => e.stopPropagation()}
                      onBlur={() => submitRename(thread.id)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") submitRename(thread.id);
                        if (e.key === "Escape") setEditingId(null);
                      }}
                      autoFocus
                      className="w-full px-2 py-1 text-sm border rounded bg-white"
                    />
                  ) : (
                    <p className="text-sm font-medium text-[#5a1a1a] truncate">{thread.name}</p>
                  )}
                  <p className="text-xs text-gray-500 mt-0.5">{thread.messages.length} msgs</p>
                </div>

                <div className="relative">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setOpenMenuId(openMenuId === thread.id ? null : thread.id);
                    }}
                    className="text-gray-400 hover:text-[#5a1a1a] transition text-lg px-1.5 py-0.5 hover:bg-gray-200 rounded cursor-pointer"
                  >
                    ⋮
                  </button>

                  {openMenuId === thread.id && (
                    <div className="absolute right-0 top-full mt-1 bg-white border border-gray-200 rounded-xl shadow-lg z-30 min-w-[130px] overflow-hidden">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          startRename(thread);
                        }}
                        className="w-full text-left px-3 py-2 text-xs text-gray-700 hover:bg-gray-100 border-b border-gray-100 cursor-pointer"
                      >
                        ✏️ Rename
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteThread(thread.id);
                        }}
                        className="w-full text-left px-3 py-2 text-xs text-red-600 hover:bg-red-50 cursor-pointer"
                      >
                        🗑️ Delete
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* RIGHT PANEL - Chat / Insights */}
      <div className="flex-1 flex flex-col min-w-0 min-h-0">
        <div className="border-b border-black/10 px-6 py-4 bg-[#f8f4ee] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[#5a1a1a] flex items-center justify-center text-xl">
              {isInsightsChat ? "📊" : "🧠"}
            </div>
            <div>
              <h2 className="text-base font-semibold text-[#5a1a1a]">
                {isInsightsChat ? "Daily Insights" : currentThread?.name || "PocketGuide"}
              </h2>
              <p className="text-xs text-gray-500">
                {isInsightsChat ? "Generated from your live Pocket Planner data" : "AI Financial Assistant"}
              </p>
            </div>
          </div>

          {statusMessage && (
            <span className="text-xs px-3 py-1.5 rounded-full bg-green-100 text-green-800 font-medium">
              {statusMessage}
            </span>
          )}
        </div>

        <div className="flex-1 overflow-y-auto px-4 md:px-8 py-6 space-y-4">
          {loading ? (
            <p className="text-center text-gray-500 py-12">Loading PocketGuide...</p>
          ) : isInsightsChat ? (
            <div className="space-y-3 max-w-3xl">
              {insights.map((insight, idx) => (
                <div
                  key={idx}
                  className="bg-white rounded-2xl p-5 border-l-4 border-[#5a1a1a] shadow-xs"
                >
                  <div className="flex items-start gap-4">
                    <span className="text-2xl">{insight.icon}</span>
                    <div className="flex-1">
                      <h4 className="text-base font-semibold text-[#5a1a1a]">{insight.title}</h4>
                      <p className="text-sm text-gray-700 mt-1">{insight.message}</p>
                      <button
                        type="button"
                        onClick={() =>
                          openSaveToSpace(`[${insight.title}]\n\n${insight.message}`, insight.title)
                        }
                        className="mt-3 text-xs text-[#5a1a1a] font-medium hover:underline cursor-pointer"
                      >
                        ⭐ Save to My Spaces
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <>
              {messages.map((msg, index) => (
                <div
                  key={msg._id || index}
                  className={`flex ${msg.sender === "user" ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`px-5 py-3 rounded-2xl max-w-2xl shadow-xs text-sm ${
                      msg.sender === "user"
                        ? "bg-[#5a1a1a] text-white whitespace-pre-wrap"
                        : "bg-white text-gray-700"
                    }`}
                  >
                    {msg.sender === "user" ? msg.text : <FormattedText text={msg.text} />}

                    {msg.sender === "bot" && index > 0 && (
                      <button
                        type="button"
                        onClick={() => openSaveToSpace(msg.text)}
                        className="block mt-3 text-xs font-medium text-[#5a1a1a] hover:underline cursor-pointer"
                      >
                        ⭐ Save to My Spaces
                      </button>
                    )}
                  </div>
                </div>
              ))}

              {sending && (
                <div className="flex justify-start">
                  <div className="bg-white px-5 py-3 rounded-2xl shadow-xs text-gray-500 text-sm">
                    PocketGuide is thinking...
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {!isInsightsChat && (
          <div className="p-4 md:p-6 border-t border-black/10 bg-[#f8f4ee]">
            <div className="bg-white rounded-full px-5 py-3 flex items-center gap-3 shadow-xs border border-black/5">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") sendMessage();
                }}
                placeholder="Ask PocketGuide about spending, SIPs, goals, or trips..."
                className="flex-1 bg-transparent outline-none text-gray-700 text-sm"
              />
              <button
                type="button"
                onClick={sendMessage}
                disabled={sending || !input.trim()}
                className="px-4 py-1.5 rounded-full bg-[#5a1a1a] text-white text-sm font-medium hover:bg-[#471414] transition disabled:opacity-50 cursor-pointer"
              >
                Send
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Save to Space Modal */}
      {saveModal.open && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <form
            onSubmit={confirmSaveToSpace}
            className="bg-[#f8f4ee] border border-[#d9c7b0] rounded-2xl max-w-md w-full p-6 shadow-xl"
          >
            <h3 className="text-lg font-semibold text-[#5a1a1a]">Save to My Spaces</h3>
            <p className="text-xs text-gray-600 mt-1">
              Choose an existing space or enter a new space name.
            </p>

            {spaces.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-3">
                {spaces.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSpaceTitle(s.title)}
                    className={`px-3 py-1 rounded-full text-xs border cursor-pointer ${
                      spaceTitle === s.title
                        ? "bg-[#5a1a1a] text-white border-[#5a1a1a]"
                        : "bg-white text-gray-700 border-gray-300"
                    }`}
                  >
                    {s.title}
                  </button>
                ))}
              </div>
            )}

            <input
              type="text"
              value={spaceTitle}
              onChange={(e) => setSpaceTitle(e.target.value)}
              placeholder="e.g., Tax Planning, Goa Trip Notes"
              className="w-full mt-4 px-3 py-2 bg-white border border-gray-300 rounded-xl text-sm"
              autoFocus
            />

            <div className="flex gap-2 mt-5">
              <button
                type="submit"
                className="flex-1 py-2 bg-[#5a1a1a] text-white rounded-xl text-sm font-medium cursor-pointer"
              >
                Save
              </button>
              <button
                type="button"
                onClick={() => setSaveModal({ open: false, text: "", sourceTitle: "" })}
                className="flex-1 py-2 bg-gray-200 text-gray-800 rounded-xl text-sm font-medium cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default InboxPage;
