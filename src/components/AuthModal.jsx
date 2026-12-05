import { useState } from "react";
import { loginUser, registerUser } from "../services/authService";

const AuthModal = ({ initialMode = "login", initialEmail = "", onClose, onSuccess }) => {
  const [mode, setMode] = useState(initialMode);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (mode === "register" && !fullName.trim()) {
      setError("Please enter your full name.");
      return;
    }

    if (!email.trim() || !password) {
      setError("Please enter both email and password.");
      return;
    }

    if (mode === "register" && password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    try {
      setSubmitting(true);
      const data =
        mode === "register"
          ? await registerUser({ fullName: fullName.trim(), email: email.trim(), password })
          : await loginUser({ email: email.trim(), password });

      onSuccess(data.user);
    } catch (err) {
      setError(err?.userMessage || err?.response?.data?.message || "Authentication failed.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center z-50 p-4">
      <div className="bg-[#f8f4ee] border border-[#d9c7b0] rounded-3xl max-w-md w-full p-8 shadow-xl relative">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="absolute top-5 right-5 w-8 h-8 rounded-full bg-white text-gray-600 hover:text-black flex items-center justify-center cursor-pointer"
        >
          ✕
        </button>

        <div className="mb-6">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#5a1a1a]/70">
            Pocket Planner
          </p>
          <h2 className="text-2xl font-serif font-bold text-[#5a1a1a] mt-1">
            {mode === "register" ? "Create your account" : "Welcome back"}
          </h2>
          <p className="text-sm text-gray-600 mt-1">
            {mode === "register"
              ? "Start tracking expenses, goals, trips, and family splits."
              : "Sign in to access your synced financial workspace."}
          </p>
        </div>

        <div className="flex gap-2 mb-5 bg-[#efe7dc] p-1 rounded-xl">
          <button
            type="button"
            onClick={() => {
              setMode("login");
              setError("");
            }}
            className={`flex-1 py-2 rounded-lg text-sm font-medium transition cursor-pointer ${
              mode === "login" ? "bg-[#5a1a1a] text-white" : "text-gray-700"
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("register");
              setError("");
            }}
            className={`flex-1 py-2 rounded-lg text-sm font-medium transition cursor-pointer ${
              mode === "register" ? "bg-[#5a1a1a] text-white" : "text-gray-700"
            }`}
          >
            Sign Up
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === "register" && (
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Full Name
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g., Aarav Sharma"
                className="w-full px-4 py-2.5 bg-white border border-gray-300 rounded-xl focus:outline-none focus:border-[#5a1a1a]"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              Email Address
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full px-4 py-2.5 bg-white border border-gray-300 rounded-xl focus:outline-none focus:border-[#5a1a1a]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 6 characters"
              className="w-full px-4 py-2.5 bg-white border border-gray-300 rounded-xl focus:outline-none focus:border-[#5a1a1a]"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 bg-[#5a1a1a] hover:bg-[#471414] text-white rounded-xl font-medium transition disabled:opacity-60 cursor-pointer"
          >
            {submitting
              ? "Please wait..."
              : mode === "register"
              ? "Create Account"
              : "Sign In"}
          </button>
        </form>
      </div>
    </div>
  );
};

export default AuthModal;
