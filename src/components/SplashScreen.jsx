import { useEffect } from "react";

const SplashScreen = ({ onFinish }) => {
  useEffect(() => {
    const timer = setTimeout(() => {
      onFinish();
    }, 900);

    return () => clearTimeout(timer);
  }, [onFinish]);

  return (
    <div className="h-screen flex flex-col items-center justify-center bg-[#5a1a1a] text-white">
      <div className="w-16 h-16 rounded-2xl bg-[#f5efe6] text-[#5a1a1a] flex items-center justify-center text-2xl font-bold mb-4 shadow-lg">
        PP
      </div>
      <h1 className="text-3xl font-serif font-bold tracking-wide">Pocket Planner</h1>
      <p className="text-sm text-white/70 mt-2">Plan better. Spend smarter.</p>
    </div>
  );
};

export default SplashScreen;
