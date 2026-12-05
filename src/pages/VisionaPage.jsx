import { useEffect, useState } from "react";
import {
  createDream,
  deleteDream,
  getDreams,
  updateDream,
} from "../services/dreamService";

export default function VisionaPage() {
  const [dreams, setDreams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [customAmounts, setCustomAmounts] = useState({});
  const [banner, setBanner] = useState({ type: "", text: "" });
  const [formData, setFormData] = useState({
    name: "",
    targetAmount: "",
    frequency: "monthly",
    monthlyInvestment: "",
    reminderFrequency: "daily",
  });

  const notify = (text, type = "success") => {
    setBanner({ type, text });
    setTimeout(() => setBanner({ type: "", text: "" }), 3500);
  };

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        setLoading(true);
        const list = await getDreams();
        if (active) setDreams(list);
      } catch (error) {
        if (active) notify(error?.userMessage || "Unable to load Visiona dreams.", "error");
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
    setFormData({
      name: "",
      targetAmount: "",
      frequency: "monthly",
      monthlyInvestment: "",
      reminderFrequency: "daily",
    });
    setEditingId(null);
  };

  const handleSaveDream = async () => {
    const target = parseFloat(formData.targetAmount);
    const monthly = parseFloat(formData.monthlyInvestment || "0");

    if (!formData.name.trim() || !Number.isFinite(target) || target <= 0) {
      notify("Please enter a dream name and positive target amount.", "error");
      return;
    }

    try {
      if (editingId) {
        const updated = await updateDream(editingId, {
          name: formData.name.trim(),
          targetAmount: target,
          frequency: formData.frequency,
          monthlyInvestment: Number.isFinite(monthly) && monthly >= 0 ? monthly : 0,
          reminderFrequency: formData.reminderFrequency,
        });
        setDreams((prev) => prev.map((d) => (d.id === editingId ? updated : d)));
        notify("Dream updated.");
      } else {
        const created = await createDream({
          name: formData.name.trim(),
          targetAmount: target,
          investedAmount: 0,
          frequency: formData.frequency,
          monthlyInvestment: Number.isFinite(monthly) && monthly >= 0 ? monthly : 0,
          reminderFrequency: formData.reminderFrequency,
        });
        setDreams((prev) => [created, ...prev]);
        notify("Dream created.");
      }

      resetForm();
      setShowForm(false);
    } catch (error) {
      notify(error?.userMessage || "Unable to save dream.", "error");
    }
  };

  const handleEditDream = (dream) => {
    setFormData({
      name: dream.name,
      targetAmount: String(dream.targetAmount),
      frequency: dream.frequency || "monthly",
      monthlyInvestment: String(dream.monthlyInvestment || 0),
      reminderFrequency: dream.reminderFrequency || "daily",
    });
    setEditingId(dream.id);
    setShowForm(true);
  };

  const handleDeleteDream = async (id) => {
    try {
      await deleteDream(id);
      setDreams((prev) => prev.filter((d) => d.id !== id));
      notify("Dream deleted.");
    } catch (error) {
      notify(error?.userMessage || "Unable to delete dream.", "error");
    }
  };

  const handleAddInvestment = async (dream, rawAmount) => {
    const amount = Number(rawAmount);
    if (!Number.isFinite(amount) || amount <= 0) {
      notify("Enter a positive investment amount.", "error");
      return;
    }

    try {
      const updated = await updateDream(dream.id, {
        name: dream.name,
        targetAmount: dream.targetAmount,
        investedAmount: dream.investedAmount + amount,
        frequency: dream.frequency,
        monthlyInvestment: dream.monthlyInvestment,
        reminderFrequency: dream.reminderFrequency,
      });
      setDreams((prev) => prev.map((d) => (d.id === dream.id ? updated : d)));
      setCustomAmounts((prev) => ({ ...prev, [dream.id]: "" }));
      notify(`Added ₹${amount.toLocaleString()} towards ${dream.name}!`);
    } catch (error) {
      notify(error?.userMessage || "Unable to update contribution.", "error");
    }
  };

  const calculatePeriodsToGoal = (rate, remaining) => {
    if (remaining <= 0) return 0;
    if (!rate || rate <= 0) return "—";
    return Math.ceil(remaining / rate);
  };

  return (
    <div className="min-h-full bg-[#f5efe6]">
      {/* Header */}
      <div className="bg-[#f8f4ee] border-b border-[#d9c7b0]">
        <div className="max-w-6xl mx-auto px-6 py-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl md:text-3xl font-serif font-bold text-[#5a1a1a]">
              💭 Visiona
            </h1>
            <p className="text-sm text-gray-600 mt-1">
              Track your dreams and investment milestones
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              resetForm();
              setShowForm(!showForm);
            }}
            className="bg-[#5a1a1a] hover:bg-[#471414] text-white px-5 py-2.5 rounded-xl font-medium text-sm transition cursor-pointer"
          >
            {showForm ? "Cancel" : "+ New Dream"}
          </button>
        </div>
      </div>

      {banner.text && (
        <div className="max-w-6xl mx-auto px-6 pt-4">
          <div
            className={`p-3 rounded-xl text-sm font-medium border ${
              banner.type === "error"
                ? "bg-red-50 border-red-200 text-red-700"
                : "bg-green-50 border-green-200 text-green-700"
            }`}
          >
            {banner.text}
          </div>
        </div>
      )}

      {/* Form Section */}
      {showForm && (
        <div className="bg-[#efe7dc] border-b border-[#d9c7b0]">
          <div className="max-w-6xl mx-auto px-6 py-6">
            <div className="bg-[#f8f4ee] rounded-2xl shadow-xs border border-[#d9c7b0] p-6">
              <h2 className="text-xl font-bold mb-5 text-[#5a1a1a]">
                {editingId ? "Edit Dream" : "Create New Dream"}
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                    Dream Name
                  </label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="e.g., MacBook Pro, France Trip"
                    className="w-full px-4 py-2.5 bg-white border border-gray-300 rounded-xl text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                    Target Amount (₹)
                  </label>
                  <input
                    type="number"
                    value={formData.targetAmount}
                    onChange={(e) =>
                      setFormData({ ...formData, targetAmount: e.target.value })
                    }
                    placeholder="100000"
                    className="w-full px-4 py-2.5 bg-white border border-gray-300 rounded-xl text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                    Investment Frequency
                  </label>
                  <select
                    value={formData.frequency}
                    onChange={(e) =>
                      setFormData({ ...formData, frequency: e.target.value })
                    }
                    className="w-full px-4 py-2.5 bg-white border border-gray-300 rounded-xl text-sm"
                  >
                    <option value="monthly">Monthly</option>
                    <option value="quarterly">Quarterly</option>
                    <option value="yearly">Yearly</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                    Planned Contribution (₹)
                  </label>
                  <input
                    type="number"
                    value={formData.monthlyInvestment}
                    onChange={(e) =>
                      setFormData({ ...formData, monthlyInvestment: e.target.value })
                    }
                    placeholder="5000"
                    className="w-full px-4 py-2.5 bg-white border border-gray-300 rounded-xl text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                    Reminder Frequency
                  </label>
                  <select
                    value={formData.reminderFrequency}
                    onChange={(e) =>
                      setFormData({ ...formData, reminderFrequency: e.target.value })
                    }
                    className="w-full px-4 py-2.5 bg-white border border-gray-300 rounded-xl text-sm"
                  >
                    <option value="daily">Daily</option>
                    <option value="weekly">Weekly</option>
                    <option value="monthly">Monthly</option>
                  </select>
                </div>
              </div>

              <div className="flex gap-3 mt-6">
                <button
                  type="button"
                  onClick={handleSaveDream}
                  className="flex-1 bg-[#5a1a1a] hover:bg-[#471414] text-white py-2.5 rounded-xl font-medium transition text-sm cursor-pointer"
                >
                  {editingId ? "Update Dream" : "Create Dream"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    resetForm();
                    setShowForm(false);
                  }}
                  className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-800 py-2.5 rounded-xl font-medium transition text-sm cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Dreams Grid */}
      <div className="max-w-6xl mx-auto px-6 py-8">
        {loading ? (
          <p className="text-center text-gray-500 py-16">Loading your dreams...</p>
        ) : dreams.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-3xl border border-[#e8dccb]">
            <p className="text-gray-500 text-base">
              No dreams yet. Create your first dream to start tracking progress! 💭
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {dreams.map((dream) => {
              const remaining = Math.max(0, dream.targetAmount - dream.investedAmount);
              const progress =
                dream.targetAmount > 0
                  ? (dream.investedAmount / dream.targetAmount) * 100
                  : 0;
              const periodsLeft = calculatePeriodsToGoal(dream.monthlyInvestment, remaining);

              return (
                <div
                  key={dream.id}
                  className={`rounded-2xl shadow-xs p-6 transition ${
                    dream.achieved
                      ? "bg-green-50 border-2 border-green-200"
                      : "bg-[#f8f4ee] border border-[#d9c7b0]"
                  }`}
                >
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <h3 className="text-lg font-bold text-gray-900">{dream.name}</h3>
                      {dream.achieved && (
                        <span className="inline-block mt-1 px-3 py-0.5 bg-green-100 text-green-800 text-xs font-semibold rounded-full">
                          ✓ Goal Achieved!
                        </span>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => handleEditDream(dream)}
                        className="text-blue-600 hover:text-blue-800 text-base cursor-pointer"
                        title="Edit dream"
                      >
                        ✏️
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteDream(dream.id)}
                        className="text-red-600 hover:text-red-800 text-base cursor-pointer"
                        title="Delete dream"
                      >
                        🗑️
                      </button>
                    </div>
                  </div>

                  <div className="mb-4 p-4 bg-[#efe7dc] rounded-xl">
                    <p className="text-xs text-gray-600">Target Amount</p>
                    <p className="text-2xl font-bold text-[#5a1a1a]">
                      ₹{dream.targetAmount.toLocaleString()}
                    </p>
                  </div>

                  <div className="mb-4">
                    <div className="flex items-center justify-between mb-1.5 text-xs">
                      <span className="font-medium text-gray-700">Progress</span>
                      <span className="font-bold text-gray-900">
                        {Math.min(100, Math.round(progress))}%
                      </span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2.5 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          dream.achieved ? "bg-green-500" : "bg-[#5a1a1a]"
                        }`}
                        style={{ width: `${Math.min(progress, 100)}%` }}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 mb-4 p-3 bg-[#efe7dc] rounded-xl text-sm">
                    <div>
                      <p className="text-xs text-gray-600">Invested</p>
                      <p className="font-bold text-gray-900">
                        ₹{dream.investedAmount.toLocaleString()}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-600">Remaining</p>
                      <p className="font-bold text-red-600">
                        ₹{remaining.toLocaleString()}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-600 capitalize">
                        {dream.frequency} Plan
                      </p>
                      <p className="font-bold text-gray-900">
                        ₹{dream.monthlyInvestment.toLocaleString()}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-600">Est. Cycles</p>
                      <p className="font-bold text-blue-700">{periodsLeft}</p>
                    </div>
                  </div>

                  {!dream.achieved && (
                    <div className="space-y-2 mb-4">
                      {dream.monthlyInvestment > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            handleAddInvestment(dream, dream.monthlyInvestment)
                          }
                          className="w-full bg-[#5a1a1a] hover:bg-[#471414] text-white py-2 rounded-xl font-medium transition text-xs cursor-pointer"
                        >
                          + Add Planned ₹{dream.monthlyInvestment.toLocaleString()}
                        </button>
                      )}
                      <div className="flex gap-2">
                        <input
                          type="number"
                          value={customAmounts[dream.id] || ""}
                          onChange={(e) =>
                            setCustomAmounts((prev) => ({
                              ...prev,
                              [dream.id]: e.target.value,
                            }))
                          }
                          placeholder="Custom ₹"
                          className="flex-1 px-3 py-1.5 bg-white border border-gray-300 rounded-lg text-xs"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            handleAddInvestment(dream, customAmounts[dream.id])
                          }
                          className="px-3 py-1.5 bg-blue-100 hover:bg-blue-200 text-blue-800 rounded-lg text-xs font-medium cursor-pointer"
                        >
                          Add
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="p-2.5 bg-yellow-50 rounded-xl border border-yellow-200 text-xs text-yellow-800">
                    📅 {dream.reminderFrequency} reminder active
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
