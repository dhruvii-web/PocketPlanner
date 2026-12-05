import { useEffect, useState } from "react";
import FormattedText from "../components/FormattedText";
import {
  deleteSpace,
  deleteSpaceMessage,
  getSpaces,
  saveToSpace,
} from "../services/spaceService";

const MySpacesPage = () => {
  const [spaces, setSpaces] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedSpace, setSelectedSpace] = useState(null);
  const [selectedMessage, setSelectedMessage] = useState(null);
  const [showNewModal, setShowNewModal] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newContent, setNewContent] = useState("");

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        setLoading(true);
        const list = await getSpaces();
        if (!active) return;
        setSpaces(list);
        if (list.length > 0) {
          setSelectedSpace(list[0]);
          setSelectedMessage(list[0].messages?.[0] || null);
        }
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

  const handleCreateNote = async (e) => {
    e.preventDefault();
    if (!newTitle.trim() || !newContent.trim()) return;

    try {
      const updatedSpace = await saveToSpace({
        title: newTitle.trim(),
        content: newContent.trim(),
      });
      setSpaces((prev) => {
        const exists = prev.some((s) => s.id === updatedSpace.id);
        return exists
          ? prev.map((s) => (s.id === updatedSpace.id ? updatedSpace : s))
          : [updatedSpace, ...prev];
      });
      setSelectedSpace(updatedSpace);
      setSelectedMessage(
        updatedSpace.messages[updatedSpace.messages.length - 1] || null
      );
      setNewTitle("");
      setNewContent("");
      setShowNewModal(false);
    } catch (error) {
      console.error(error);
    }
  };

  const handleDeleteMessage = async (spaceId, messageId) => {
    try {
      const result = await deleteSpaceMessage(spaceId, messageId);
      if (result.deletedSpace) {
        const remaining = spaces.filter((s) => s.id !== spaceId);
        setSpaces(remaining);
        setSelectedSpace(remaining[0] || null);
        setSelectedMessage(remaining[0]?.messages?.[0] || null);
      } else if (result.space) {
        setSpaces((prev) =>
          prev.map((s) => (s.id === spaceId ? result.space : s))
        );
        setSelectedSpace(result.space);
        setSelectedMessage(result.space.messages?.[0] || null);
      }
    } catch (error) {
      console.error(error);
    }
  };

  const handleDeleteSpace = async (id) => {
    try {
      await deleteSpace(id);
      const remaining = spaces.filter((s) => s.id !== id);
      setSpaces(remaining);
      setSelectedSpace(remaining[0] || null);
      setSelectedMessage(remaining[0]?.messages?.[0] || null);
    } catch (error) {
      console.error(error);
    }
  };

  return (
    <div className="flex flex-col md:flex-row h-full bg-[#f5efe6]">
      {/* LEFT PANEL - Spaces List */}
      <div className="w-full md:w-[240px] lg:w-[270px] shrink-0 border-b md:border-b-0 md:border-r border-black/10 bg-[#f8f4ee] p-4 overflow-y-auto max-h-56 md:max-h-none">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-xl lg:text-2xl font-serif text-[#5a1a1a]">My Spaces</h1>
          <button
            type="button"
            onClick={() => setShowNewModal(true)}
            className="px-3 py-1.5 bg-[#5a1a1a] text-white text-xs font-medium rounded-lg hover:bg-[#471414] cursor-pointer"
          >
            + Add Note
          </button>
        </div>

        {loading ? (
          <p className="text-sm text-gray-500 py-8">Loading spaces...</p>
        ) : spaces.length === 0 ? (
          <div className="text-center py-10">
            <p className="text-gray-400 text-2xl">📭</p>
            <p className="text-gray-500 text-xs mt-3">
              No saved spaces yet. Save PocketGuide responses or add a personal note.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {spaces.map((space) => (
              <div
                key={space.id}
                onClick={() => {
                  setSelectedSpace(space);
                  setSelectedMessage(space.messages?.[0] || null);
                }}
                className={`p-3.5 rounded-2xl cursor-pointer transition ${
                  selectedSpace?.id === space.id
                    ? "bg-[#ede4d8] border border-[#5a1a1a]/30"
                    : "bg-white hover:bg-[#f0e8dc]"
                }`}
              >
                <div className="flex items-start gap-3">
                  <span className="text-xl">📁</span>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-sm text-[#5a1a1a] truncate">
                      {space.title}
                    </h3>
                    <p className="text-xs text-gray-500 mt-0.5">
                      {space.messages?.length || 0} saved item
                      {space.messages?.length !== 1 ? "s" : ""}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* RIGHT PANEL - Space Content */}
      <div className="flex-1 flex flex-col min-w-0 min-h-0">
        {selectedSpace ? (
          <>
            <div className="border-b border-black/10 px-6 py-4 bg-[#f8f4ee] flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <span className="text-2xl">📁</span>
                <div className="min-w-0">
                  <h2 className="text-lg font-semibold text-[#5a1a1a] truncate">
                    {selectedSpace.title}
                  </h2>
                  <p className="text-gray-500 text-xs">
                    {selectedSpace.messages?.length || 0} saved item
                    {selectedSpace.messages?.length !== 1 ? "s" : ""}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleDeleteSpace(selectedSpace.id)}
                className="px-4 py-1.5 bg-red-100 text-red-600 rounded-full hover:bg-red-200 transition text-xs font-medium cursor-pointer shrink-0"
              >
                Delete Space
              </button>
            </div>

            <div className="flex-1 flex flex-col lg:flex-row overflow-hidden min-h-0">
              <div className="w-full lg:w-60 shrink-0 border-b lg:border-b-0 lg:border-r border-black/10 bg-[#f8f4ee] overflow-y-auto p-4 max-h-44 lg:max-h-none">
                <div className="space-y-2">
                  {selectedSpace.messages.map((msg) => (
                    <div
                      key={msg.id}
                      onClick={() => setSelectedMessage(msg)}
                      className={`p-3 rounded-xl cursor-pointer transition text-xs ${
                        selectedMessage?.id === msg.id
                          ? "bg-[#ede4d8] border border-[#5a1a1a]/25"
                          : "bg-white hover:bg-[#f0e8dc]"
                      }`}
                    >
                      <p className="text-gray-700 line-clamp-2">{msg.content}</p>
                      <p className="text-gray-400 text-[11px] mt-1">{msg.savedAt}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-5 lg:p-8 min-w-0">
                {selectedMessage ? (
                  <div className="bg-white rounded-3xl p-6 max-w-3xl shadow-xs">
                    <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 shrink-0 rounded-full bg-[#5a1a1a] flex items-center justify-center text-lg">
                          🧠
                        </div>
                        <div className="min-w-0">
                          <h3 className="font-semibold text-[#5a1a1a] text-sm truncate">
                            {selectedMessage.sourceTitle || "Saved Note"}
                          </h3>
                          <p className="text-gray-500 text-xs">
                            {selectedMessage.savedAt}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          handleDeleteMessage(selectedSpace.id, selectedMessage.id)
                        }
                        className="px-3 py-1 bg-red-100 text-red-600 rounded-full hover:bg-red-200 transition text-xs font-medium cursor-pointer shrink-0"
                      >
                        Delete
                      </button>
                    </div>

                    <FormattedText
                      text={selectedMessage.content}
                      className="text-gray-700 text-sm leading-relaxed"
                    />
                  </div>
                ) : (
                  <div className="flex items-center justify-center h-full">
                    <p className="text-gray-400 text-sm">Select an item to view</p>
                  </div>
                )}
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center p-8">
            <p className="text-gray-400 text-base">
              {spaces.length === 0
                ? "No saved spaces to display"
                : "Select a space to view saved items"}
            </p>
          </div>
        )}
      </div>

      {showNewModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <form
            onSubmit={handleCreateNote}
            className="bg-[#f8f4ee] border border-[#d9c7b0] rounded-2xl max-w-md w-full p-6 shadow-xl"
          >
            <h3 className="text-lg font-semibold text-[#5a1a1a]">Add Note to Space</h3>
            <input
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Space name (e.g., Tax Notes)"
              className="w-full mt-4 px-3 py-2 bg-white border border-gray-300 rounded-xl text-sm"
              autoFocus
            />
            <textarea
              value={newContent}
              onChange={(e) => setNewContent(e.target.value)}
              placeholder="Write your note or financial takeaway..."
              rows="4"
              className="w-full mt-3 px-3 py-2 bg-white border border-gray-300 rounded-xl text-sm resize-none"
            />
            <div className="flex gap-2 mt-4">
              <button
                type="submit"
                className="flex-1 py-2 bg-[#5a1a1a] text-white rounded-xl text-sm font-medium cursor-pointer"
              >
                Save Note
              </button>
              <button
                type="button"
                onClick={() => setShowNewModal(false)}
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

export default MySpacesPage;
