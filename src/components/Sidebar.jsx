const menuItems = [
  { icon: "📊", label: "Dashboard", key: "home" },
  { icon: "🧠", label: "PocketGuide", key: "inbox" },
  { icon: "💸", label: "IntelliTrack", key: "intellitrack" },
  { icon: "💳", label: "Payzo", key: "payzo" },
  { icon: "🎯", label: "Visiona", key: "visiona" },
  { icon: "🧳", label: "Itenera", key: "itenera" },
  { icon: "👥", label: "Divido", key: "divido" },
  { icon: "⭐", label: "My Spaces", key: "myspaces" },
  { icon: "🔔", label: "Reminders", key: "reminders" },
];

const Sidebar = ({ onNavigate, currentPage = "home" }) => {
  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex w-24 shrink-0 bg-white border-r border-black/10 flex-col items-center py-5 gap-4 overflow-y-auto">
        <button
          type="button"
          onClick={() => onNavigate && onNavigate("home")}
          className="w-11 h-11 rounded-xl bg-[#5a1a1a] text-[#f5efe6] flex items-center justify-center text-lg font-bold shadow-sm hover:bg-[#471414] transition cursor-pointer shrink-0"
          title="Pocket Planner Dashboard"
        >
          PP
        </button>

        <nav className="flex flex-col items-center gap-2 w-full px-2 mt-2">
          {menuItems.map((item) => {
            const active = currentPage === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => onNavigate && onNavigate(item.key)}
                className={`w-full py-2 px-1 rounded-xl flex flex-col items-center transition cursor-pointer ${
                  active
                    ? "bg-[#f5efe6] text-[#5a1a1a] font-semibold shadow-xs"
                    : "text-gray-500 hover:text-gray-800 hover:bg-gray-50"
                }`}
              >
                <span className="text-lg leading-none">{item.icon}</span>
                <span className="text-[11px] mt-1 leading-tight text-center">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </aside>

      {/* Mobile Bottom Nav */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-black/10 flex items-center overflow-x-auto px-2 py-1.5 gap-1">
        {menuItems.map((item) => {
          const active = currentPage === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => onNavigate && onNavigate(item.key)}
              className={`shrink-0 px-3 py-1.5 rounded-lg flex flex-col items-center transition cursor-pointer ${
                active
                  ? "bg-[#f5efe6] text-[#5a1a1a] font-semibold"
                  : "text-gray-500"
              }`}
            >
              <span className="text-base leading-none">{item.icon}</span>
              <span className="text-[10px] mt-0.5">{item.label}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
};

export default Sidebar;
