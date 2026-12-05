import { useState } from "react";

const HeroSection = ({ onOpenAuth, onExploreFeatures }) => {
  const [contactInput, setContactInput] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    onOpenAuth("register", contactInput.trim());
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center text-center px-6 py-12 bg-[#5a1a1a] text-white">
      <div className="flex flex-col items-center max-w-3xl w-full">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/10 text-xs uppercase tracking-widest text-white/85 mb-6">
          <span>Personal Finance</span>
          <span>•</span>
          <span>Trips</span>
          <span>•</span>
          <span>Family Pay</span>
        </div>

        <h1 className="text-5xl md:text-7xl mb-4 font-serif">
          Pocket Planner
        </h1>

        <p className="text-lg md:text-2xl text-white/80 mb-8 max-w-xl">
          Plan better. Spend smarter. Track expenses, split bills, save for dreams, and organize group trips in one place.
        </p>

        {/* Feature Preview Strip */}
        <div className="w-full max-w-2xl bg-white/10 border border-white/15 rounded-2xl p-6 mb-10 grid grid-cols-2 sm:grid-cols-4 gap-4 text-left">
          <div className="bg-white/10 rounded-xl p-3">
            <p className="text-xl mb-1">💸</p>
            <p className="text-sm font-semibold">IntelliTrack</p>
            <p className="text-xs text-white/70">Accounts & Expenses</p>
          </div>
          <div className="bg-white/10 rounded-xl p-3">
            <p className="text-xl mb-1">🎯</p>
            <p className="text-sm font-semibold">Visiona</p>
            <p className="text-xs text-white/70">Dreams & Goals</p>
          </div>
          <div className="bg-white/10 rounded-xl p-3">
            <p className="text-xl mb-1">✈️</p>
            <p className="text-sm font-semibold">Itenera</p>
            <p className="text-xs text-white/70">Trips & PocketGuide</p>
          </div>
          <div className="bg-white/10 rounded-xl p-3">
            <p className="text-xl mb-1">👥</p>
            <p className="text-sm font-semibold">Divido & Payzo</p>
            <p className="text-xs text-white/70">Splits & Family Pay</p>
          </div>
        </div>

        {/* CTA */}
        <form onSubmit={handleSubmit} className="w-full max-w-xl">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center bg-[#f5efe6] rounded-2xl sm:rounded-full shadow-md overflow-hidden p-1">
            <input
              type="text"
              value={contactInput}
              onChange={(e) => setContactInput(e.target.value)}
              placeholder="Enter your email to get started"
              className="flex-1 px-5 py-3.5 bg-transparent outline-none text-black placeholder-gray-500 text-sm"
            />

            <button
              type="submit"
              className="bg-[#5a1a1a] hover:bg-[#3f1010] text-white px-7 py-3.5 rounded-xl sm:rounded-full font-medium transition cursor-pointer"
            >
              Get started
            </button>
          </div>

          <p className="mt-5 text-white/80 text-sm text-center">
            Already have an account?
            <button
              type="button"
              onClick={() => onOpenAuth("login", contactInput.trim())}
              className="ml-2 underline cursor-pointer hover:text-white font-medium"
            >
              Sign In
            </button>
          </p>
        </form>

        <button
          type="button"
          onClick={onExploreFeatures}
          className="mt-10 text-sm text-white/70 hover:text-white transition cursor-pointer"
        >
          ↓ Scroll to explore features
        </button>
      </div>
    </div>
  );
};

export default HeroSection;
