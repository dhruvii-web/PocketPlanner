import { useState } from "react";
import { updateProfile } from "../services/authService";

const ProfileModal = ({ user, onClose, onUpdated, onLogout }) => {
  const [fullName, setFullName] = useState(user?.fullName || "");
  const [phone, setPhone] = useState(user?.phone || "");
  const [currency, setCurrency] = useState(user?.currency || "INR");
  const [country, setCountry] = useState(user?.country || "India");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [savedMsg, setSavedMsg] = useState("");

  const handleSave = async (e) => {
    e.preventDefault();
    setError("");
    setSavedMsg("");

    if (!fullName.trim()) {
      setError("Full name cannot be empty.");
      return;
    }

    try {
      setSaving(true);
      const updated = await updateProfile({
        fullName: fullName.trim(),
        phone: phone.trim(),
        currency,
        country: country.trim(),
      });
      onUpdated(updated);
      setSavedMsg("Profile updated!");
    } catch (err) {
      setError(err?.userMessage || "Unable to update profile.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-[#f8f4ee] border border-[#d9c7b0] rounded-3xl max-w-md w-full p-6 shadow-xl relative">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 w-8 h-8 rounded-full bg-white text-gray-600 hover:text-black flex items-center justify-center cursor-pointer"
        >
          ✕
        </button>

        <h2 className="text-2xl font-serif text-[#5a1a1a] font-bold">Profile & Settings</h2>
        <p className="text-xs text-gray-500 mt-1">{user?.email}</p>

        {error && (
          <div className="mt-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
            {error}
          </div>
        )}
        {savedMsg && (
          <div className="mt-4 p-3 rounded-xl bg-green-50 border border-green-200 text-green-700 text-sm">
            {savedMsg}
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-4 mt-5">
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">Full Name</label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full px-3 py-2 bg-white border border-gray-300 rounded-xl"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">Phone</label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 9876543210"
              className="w-full px-3 py-2 bg-white border border-gray-300 rounded-xl"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Currency</label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-gray-300 rounded-xl"
              >
                <option value="INR">INR (₹)</option>
                <option value="USD">USD ($)</option>
                <option value="EUR">EUR (€)</option>
                <option value="GBP">GBP (£)</option>
                <option value="AED">AED</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Country</label>
              <input
                type="text"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-gray-300 rounded-xl"
              />
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="submit"
              disabled={saving}
              className="flex-1 py-2.5 bg-[#5a1a1a] hover:bg-[#471414] text-white rounded-xl font-medium text-sm disabled:opacity-60 cursor-pointer"
            >
              {saving ? "Saving..." : "Save Changes"}
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="px-4 py-2.5 bg-red-100 hover:bg-red-200 text-red-700 rounded-xl font-medium text-sm cursor-pointer"
            >
              Sign Out
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ProfileModal;
