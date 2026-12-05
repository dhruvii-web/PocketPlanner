const PAGE_TITLES = {
  home: "Dashboard",
  inbox: "PocketGuide & Daily Insights",
  intellitrack: "IntelliTrack",
  payzo: "Payzo",
  visiona: "Visiona",
  itenera: "Itenera",
  divido: "Divido",
  myspaces: "My Spaces",
  reminders: "Reminders",
};

const getAvatar = (p) => {
  if (p < 30) return "😐";
  if (p < 60) return "🙂";
  if (p < 80) return "😎";
  return "🧠";
};

const Topbar = ({ currentPage = "home", user, stage, onOpenProfile, onLogout }) => {
  const progress = stage?.progress ?? 15;
  const stageName = stage?.currentStage?.name || "Survivor";
  const stageColor = stage?.currentStage?.color || "bg-red-500";
  const initials = (user?.fullName || "User")
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <header className="h-16 shrink-0 bg-white border-b border-black/10 flex items-center justify-between px-4 md:px-6">
      <div className="flex items-center gap-3 min-w-0">
        <span className="md:hidden w-8 h-8 rounded-lg bg-[#5a1a1a] text-white font-bold flex items-center justify-center text-xs shrink-0">
          PP
        </span>
        <h2 className="text-base md:text-lg font-semibold text-[#5a1a1a] truncate">
          {PAGE_TITLES[currentPage] || "Pocket Planner"}
        </h2>
      </div>

      <div className="flex items-center gap-3">
        <div
          className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#f8f4ee] border border-[#e3d5c3]"
          title={`Financial progress: ${progress}%`}
        >
          <span className={`w-2.5 h-2.5 rounded-full ${stageColor}`} />
          <span className="text-xs font-medium text-[#5a1a1a]">
            {stageName} ({progress}%)
          </span>
        </div>

        <button
          type="button"
          onClick={onOpenProfile}
          className="flex items-center gap-2.5 px-2.5 py-1.5 rounded-full hover:bg-[#f8f4ee] transition cursor-pointer"
          title="Profile & Settings"
        >
          <div
            className={`w-9 h-9 rounded-full flex items-center justify-center text-white text-sm font-semibold shadow-xs ${stageColor}`}
          >
            <span aria-hidden="true">{getAvatar(progress)}</span>
          </div>
          <div className="hidden md:block text-left leading-tight">
            <p className="text-xs font-semibold text-gray-800 max-w-[140px] truncate">
              {user?.fullName || initials}
            </p>
            <p className="text-[11px] text-gray-500">Account & Settings</p>
          </div>
        </button>

        <button
          type="button"
          onClick={onLogout}
          className="px-3 py-1.5 rounded-lg text-xs font-medium bg-[#f5efe6] text-[#5a1a1a] hover:bg-[#e8dccb] transition cursor-pointer"
        >
          Sign Out
        </button>
      </div>
    </header>
  );
};

export default Topbar;
