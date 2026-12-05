import { useEffect, useState } from "react";
import {
  createReminder,
  deleteReminder,
  getReminders,
  updateReminder,
} from "../services/reminderService";

const RemindersPage = () => {
  const [reminders, setReminders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [frequency, setFrequency] = useState("daily");
  const [editingId, setEditingId] = useState(null);
  const [banner, setBanner] = useState({ type: "", text: "" });

  const notify = (text, type = "success") => {
    setBanner({ type, text });
    setTimeout(() => setBanner({ type: "", text: "" }), 3000);
  };

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        setLoading(true);
        const list = await getReminders();
        if (active) setReminders(list);
      } catch (error) {
        if (active) notify(error?.userMessage || "Unable to load reminders.", "error");
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, []);

  const resetForm = () => {
    setEditingId(null);
    setTitle("");
    setDescription("");
    setFrequency("daily");
  };

  const handleSaveReminder = async () => {
    if (!title.trim()) {
      notify("Please enter a reminder title.", "error");
      return;
    }

    try {
      if (editingId) {
        const updated = await updateReminder(editingId, {
          title: title.trim(),
          description: description.trim(),
          frequency,
        });
        setReminders((prev) => prev.map((r) => (r.id === editingId ? updated : r)));
        notify("Reminder updated.");
      } else {
        const created = await createReminder({
          title: title.trim(),
          description: description.trim(),
          frequency,
        });
        setReminders((prev) => [created, ...prev]);
        notify("Reminder added.");
      }
      resetForm();
    } catch (error) {
      notify(error?.userMessage || "Unable to save reminder.", "error");
    }
  };

  const handleToggleCompleted = async (e, reminder) => {
    e.stopPropagation();
    try {
      const updated = await updateReminder(reminder.id, {
        completed: !reminder.completed,
      });
      setReminders((prev) => prev.map((r) => (r.id === reminder.id ? updated : r)));
    } catch (error) {
      notify(error?.userMessage || "Unable to update reminder.", "error");
    }
  };

  const handleDeleteReminder = async (id) => {
    try {
      await deleteReminder(id);
      setReminders((prev) => prev.filter((r) => r.id !== id));
      if (editingId === id) resetForm();
      notify("Reminder deleted.");
    } catch (error) {
      notify(error?.userMessage || "Unable to delete reminder.", "error");
    }
  };

  const editReminder = (reminder) => {
    setEditingId(reminder.id);
    setTitle(reminder.title);
    setDescription(reminder.description || "");
    setFrequency(reminder.frequency || "daily");
  };

  return (
    <div className="flex flex-col md:flex-row min-h-full bg-[#f5efe6]">
      {/* LEFT PANEL - Reminders List */}
      <div className="w-full md:w-[320px] shrink-0 border-b md:border-b-0 md:border-r border-black/10 bg-[#f8f4ee] p-5 flex flex-col">
        <h1 className="text-2xl font-serif text-[#5a1a1a] mb-4">My Reminders</h1>

        {loading ? (
          <p className="text-sm text-gray-500 py-8">Loading reminders...</p>
        ) : reminders.length === 0 ? (
          <div className="text-center py-12 flex-1 flex items-center justify-center">
            <div>
              <p className="text-gray-400 text-2xl">🔔</p>
              <p className="text-gray-500 text-sm mt-3">
                No reminders yet. Create one to stay on track.
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-3 flex-1 overflow-y-auto">
            {reminders.map((reminder) => (
              <div
                key={reminder.id}
                onClick={() => editReminder(reminder)}
                className={`p-4 rounded-2xl cursor-pointer transition ${
                  editingId === reminder.id
                    ? "bg-[#ede4d8] border-2 border-[#5a1a1a]"
                    : "bg-white hover:bg-[#f0e8dc]"
                }`}
              >
                <div className="flex items-start gap-3">
                  <input
                    type="checkbox"
                    checked={Boolean(reminder.completed)}
                    onChange={(e) => handleToggleCompleted(e, reminder)}
                    onClick={(e) => e.stopPropagation()}
                    className="mt-1 accent-[#5a1a1a] cursor-pointer"
                  />
                  <div className="flex-1 min-w-0">
                    <h3
                      className={`font-semibold text-sm truncate ${
                        reminder.completed ? "line-through text-gray-400" : "text-[#5a1a1a]"
                      }`}
                    >
                      {reminder.title}
                    </h3>
                    <p className="text-xs text-gray-500 mt-1 capitalize">
                      {reminder.frequency === "daily"
                        ? "📅 Daily"
                        : reminder.frequency === "weekly"
                        ? "📆 Weekly"
                        : "🗓️ Monthly"}
                    </p>
                    {reminder.description && (
                      <p className="text-xs text-gray-600 mt-1.5 line-clamp-2">
                        {reminder.description}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* RIGHT PANEL - Form */}
      <div className="flex-1 flex flex-col">
        <div className="border-b border-black/10 px-6 md:px-8 py-5 bg-[#f8f4ee] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-full bg-[#5a1a1a] flex items-center justify-center text-xl">
              🔔
            </div>
            <div>
              <h2 className="text-lg font-semibold text-[#5a1a1a]">
                {editingId ? "Edit Reminder" : "New Reminder"}
              </h2>
              <p className="text-gray-500 text-xs">
                {editingId ? "Update your reminder" : "Create a new financial reminder"}
              </p>
            </div>
          </div>

          {banner.text && (
            <span
              className={`text-xs px-3 py-1.5 rounded-full font-medium ${
                banner.type === "error"
                  ? "bg-red-100 text-red-700"
                  : "bg-green-100 text-green-700"
              }`}
            >
              {banner.text}
            </span>
          )}
        </div>

        <div className="flex-1 p-6 md:p-8">
          <div className="bg-white rounded-3xl p-6 md:p-8 max-w-2xl shadow-xs border border-[#e8dccb]">
            <div className="space-y-5">
              <div>
                <label className="block text-xs font-semibold text-[#5a1a1a] mb-1.5">
                  Reminder Title *
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Review Budget, Pay Credit Card Bill"
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-xl text-sm focus:outline-none focus:border-[#5a1a1a]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#5a1a1a] mb-1.5">
                  Description
                </label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Add details about your reminder..."
                  rows="4"
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-xl text-sm focus:outline-none focus:border-[#5a1a1a] resize-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#5a1a1a] mb-2">
                  Frequency
                </label>
                <div className="flex flex-wrap gap-3">
                  {[
                    { key: "daily", label: "📅 Daily" },
                    { key: "weekly", label: "📆 Weekly" },
                    { key: "monthly", label: "🗓️ Monthly" },
                  ].map((opt) => (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => setFrequency(opt.key)}
                      className={`px-5 py-2 rounded-xl text-sm font-medium transition cursor-pointer ${
                        frequency === opt.key
                          ? "bg-[#5a1a1a] text-white"
                          : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex gap-3 mt-8 pt-5 border-t border-gray-100">
              <button
                type="button"
                onClick={handleSaveReminder}
                className="flex-1 px-6 py-2.5 bg-[#5a1a1a] text-white rounded-xl hover:bg-[#4a0f0f] transition font-medium text-sm cursor-pointer"
              >
                {editingId ? "Update Reminder" : "Add Reminder"}
              </button>
              {editingId && (
                <>
                  <button
                    type="button"
                    onClick={resetForm}
                    className="px-5 py-2.5 bg-gray-200 text-gray-700 rounded-xl hover:bg-gray-300 transition font-medium text-sm cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteReminder(editingId)}
                    className="px-5 py-2.5 bg-red-100 text-red-600 rounded-xl hover:bg-red-200 transition font-medium text-sm cursor-pointer"
                  >
                    Delete
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RemindersPage;
