import { useCallback, useState } from "react";
import SplashScreen from "../components/SplashScreen";
import HeroSection from "../components/HeroSection";
import FeaturesSection from "../components/FeaturesSection";
import AuthModal from "../components/AuthModal";

const LandingPage = ({ onAuthSuccess }) => {
  const [showSplash, setShowSplash] = useState(
    () => !sessionStorage.getItem("pp_seen_splash")
  );
  const [authModal, setAuthModal] = useState({
    open: false,
    mode: "login",
    email: "",
  });

  const handleFinishSplash = useCallback(() => {
    sessionStorage.setItem("pp_seen_splash", "1");
    setShowSplash(false);
  }, []);

  const handleOpenAuth = (mode = "login", email = "") => {
    setAuthModal({ open: true, mode, email });
  };

  const handleExploreFeatures = () => {
    const el = document.getElementById("features-section");
    if (el) {
      el.scrollIntoView({ behavior: "smooth" });
    }
  };

  if (showSplash) {
    return <SplashScreen onFinish={handleFinishSplash} />;
  }

  return (
    <div className="min-h-screen bg-[#f5efe6]">
      {/* Top Navbar */}
      <header className="fixed top-0 inset-x-0 z-30 bg-[#5a1a1a]/90 backdrop-blur-sm border-b border-white/10">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5 text-white">
            <span className="w-8 h-8 rounded-lg bg-[#f5efe6] text-[#5a1a1a] font-bold flex items-center justify-center text-sm">
              PP
            </span>
            <span className="font-serif font-bold text-lg">Pocket Planner</span>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => handleOpenAuth("login")}
              className="px-4 py-1.5 text-sm text-white/90 hover:text-white cursor-pointer"
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => handleOpenAuth("register")}
              className="px-4 py-1.5 text-sm bg-[#f5efe6] text-[#5a1a1a] font-medium rounded-full hover:bg-white transition cursor-pointer"
            >
              Get Started
            </button>
          </div>
        </div>
      </header>

      <div className="pt-16">
        <HeroSection
          onOpenAuth={handleOpenAuth}
          onExploreFeatures={handleExploreFeatures}
        />
        <FeaturesSection onOpenAuth={handleOpenAuth} />
      </div>

      {authModal.open && (
        <AuthModal
          initialMode={authModal.mode}
          initialEmail={authModal.email}
          onClose={() => setAuthModal((prev) => ({ ...prev, open: false }))}
          onSuccess={(user) => {
            setAuthModal((prev) => ({ ...prev, open: false }));
            onAuthSuccess(user);
          }}
        />
      )}
    </div>
  );
};

export default LandingPage;
