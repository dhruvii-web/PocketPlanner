const features = [
  {
    title: "IntelliTrack",
    desc: "Link bank accounts and cards, categorize transactions with merchant memory, and monitor cashflow in real time.",
    icon: "💸",
  },
  {
    title: "Itenera",
    desc: "Plan trips seamlessly with budgeting, travel checklists, live currency conversion, group chat, and PocketGuide AI.",
    icon: "🧳",
  },
  {
    title: "Visiona",
    desc: "Set, track, and achieve your dreams with goal-based planning, progress tracking, and investment schedules.",
    icon: "🎯",
  },
  {
    title: "Payzo",
    desc: "Enable family connections with SMS-ready invites, visibility controls, and shared payment history.",
    icon: "💳",
  },
  {
    title: "Divido",
    desc: "Create split groups for dinners or trips, track who paid what, and settle balances clearly with friends.",
    icon: "👥",
  },
  {
    title: "PocketGuide & Spaces",
    desc: "Chat with your personal finance assistant backed by your live data and save important takeaways to My Spaces.",
    icon: "🧠",
  },
];

const FeaturesSection = ({ onOpenAuth }) => {
  return (
    <div id="features-section" className="bg-[#f5efe6] py-20 px-6">
      <h2 className="text-4xl md:text-5xl text-center mb-4 font-serif text-[#5a1a1a]">
        Everything in One Planner
      </h2>
      <p className="text-center text-gray-600 max-w-xl mx-auto mb-14">
        Built to turn everyday expenses, shared bills, family transfers, and travel plans into clear, actionable habits.
      </p>

      <div className="max-w-6xl mx-auto grid md:grid-cols-3 gap-8">
        {features.map((item) => (
          <div
            key={item.title}
            className="bg-white rounded-2xl p-6 shadow-sm hover:shadow-md transition border border-[#e6d9c8] flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center gap-3 mb-4">
                <span className="text-2xl">{item.icon}</span>
                <h3 className="text-lg font-semibold text-[#2a0707]">
                  {item.title}
                </h3>
              </div>

              <p className="text-sm text-[#4a1a1a]/80 mb-4 leading-relaxed">
                {item.desc}
              </p>
            </div>

            <button
              type="button"
              onClick={() => onOpenAuth("register")}
              className="text-[#5a1a1a] text-sm font-medium cursor-pointer hover:underline text-left"
            >
              Try {item.title} →
            </button>
          </div>
        ))}
      </div>

      <div className="mt-16 flex justify-center gap-4">
        <button
          type="button"
          onClick={() => onOpenAuth("register")}
          className="px-8 py-3 bg-[#5a1a1a] text-white rounded-full font-medium hover:bg-[#3b0a0a] transition shadow-md hover:shadow-lg cursor-pointer"
        >
          Create Free Account
        </button>
        <button
          type="button"
          onClick={() => onOpenAuth("login")}
          className="px-8 py-3 bg-white text-[#5a1a1a] border border-[#5a1a1a] rounded-full font-medium hover:bg-[#f8f4ee] transition cursor-pointer"
        >
          Sign In
        </button>
      </div>
    </div>
  );
};

export default FeaturesSection;
