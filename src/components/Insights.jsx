const Insights = ({ data, user, onNavigate }) => {
  const summary = data?.summary || {};
  const stage = data?.stage || {
    progress: 15,
    currentStage: { name: "Survivor", color: "bg-red-500" },
    nextStage: { name: "Stabilizing", color: "bg-orange-500" },
  };
  const recentExpenses = data?.recentExpenses || [];
  const monthly = data?.monthly || {};
  const goals = data?.goals || [];
  const trips = data?.trips || [];
  const insights = data?.insights || [];

  const monthlyEntries = Object.entries(monthly);
  const maxMonthly = Math.max(1, ...monthlyEntries.map(([, val]) => val));

  const greetingHour = new Date().getHours();
  const greeting =
    greetingHour < 12 ? "Good morning" : greetingHour < 17 ? "Good afternoon" : "Good evening";

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Hero Financial Progress */}
      <div className="bg-white rounded-3xl p-6 md:p-8 shadow-xs border border-[#e8dccb]">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <p className="text-sm text-gray-500 mb-1">
              {greeting}, {user?.fullName || "Planner"} 👋
            </p>
            <h1 className="text-2xl md:text-3xl font-bold text-[#5a1a1a]">
              Your Financial Overview
            </h1>
            <p className="mt-2 text-sm md:text-base text-gray-600">
              Current stage:{" "}
              <span className="font-semibold text-[#5a1a1a]">{stage.currentStage?.name}</span> —{" "}
              {stage.progress}% towards{" "}
              <span className="font-semibold">{stage.nextStage?.name}</span>
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onNavigate("intellitrack")}
              className="px-4 py-2 bg-[#5a1a1a] text-white rounded-xl text-sm font-medium hover:bg-[#471414] transition cursor-pointer"
            >
              + Add Expense
            </button>
            <button
              type="button"
              onClick={() => onNavigate("inbox")}
              className="px-4 py-2 bg-[#f5efe6] text-[#5a1a1a] rounded-xl text-sm font-medium hover:bg-[#eadecf] transition cursor-pointer"
            >
              Ask PocketGuide
            </button>
          </div>
        </div>

        <div className="mt-6">
          <div className="w-full h-3 bg-gray-200 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${stage.currentStage?.color || "bg-[#5a1a1a]"}`}
              style={{ width: `${stage.progress}%` }}
            />
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-5 border border-[#e8dccb] shadow-xs">
          <p className="text-xs font-medium text-gray-500">Total Income</p>
          <p className="text-2xl font-bold text-green-700 mt-1">
            ₹{Number(summary.totalIncome || 0).toLocaleString()}
          </p>
        </div>
        <div className="bg-white rounded-2xl p-5 border border-[#e8dccb] shadow-xs">
          <p className="text-xs font-medium text-gray-500">Total Expenses</p>
          <p className="text-2xl font-bold text-red-700 mt-1">
            ₹{Number(summary.totalExpense || 0).toLocaleString()}
          </p>
        </div>
        <div className="bg-white rounded-2xl p-5 border border-[#e8dccb] shadow-xs">
          <p className="text-xs font-medium text-gray-500">Net Balance</p>
          <p
            className={`text-2xl font-bold mt-1 ${
              (summary.balance || 0) >= 0 ? "text-[#5a1a1a]" : "text-orange-700"
            }`}
          >
            ₹{Number(summary.balance || 0).toLocaleString()}
          </p>
        </div>
        <div className="bg-white rounded-2xl p-5 border border-[#e8dccb] shadow-xs">
          <p className="text-xs font-medium text-gray-500">Savings Rate</p>
          <p className="text-2xl font-bold text-blue-700 mt-1">
            {summary.savingsRate ?? 0}%
          </p>
        </div>
      </div>

      {/* Middle Row: Monthly Spending + Live Insights */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-3xl p-6 border border-[#e8dccb] shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-[#5a1a1a]">Monthly Spending</h2>
            <button
              type="button"
              onClick={() => onNavigate("intellitrack")}
              className="text-xs text-[#5a1a1a] hover:underline cursor-pointer"
            >
              View IntelliTrack →
            </button>
          </div>

          {monthlyEntries.length === 0 ? (
            <p className="text-sm text-gray-500 py-8 text-center">
              Log your first expense in IntelliTrack to see monthly trends.
            </p>
          ) : (
            <div className="space-y-3">
              {monthlyEntries.map(([month, amount]) => (
                <div key={month}>
                  <div className="flex justify-between text-xs font-medium text-gray-700 mb-1">
                    <span>{month}</span>
                    <span>₹{Number(amount).toLocaleString()}</span>
                  </div>
                  <div className="w-full h-2.5 bg-[#f5efe6] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#5a1a1a] rounded-full"
                      style={{ width: `${Math.round((amount / maxMonthly) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-3xl p-6 border border-[#e8dccb] shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-[#5a1a1a]">Live Insights</h2>
            <button
              type="button"
              onClick={() => onNavigate("inbox")}
              className="text-xs text-[#5a1a1a] hover:underline cursor-pointer"
            >
              Open Inbox →
            </button>
          </div>

          <div className="space-y-3">
            {insights.slice(0, 4).map((insight, idx) => (
              <div
                key={idx}
                className="p-3.5 rounded-2xl bg-[#f8f4ee] border border-[#e8dccb] flex items-start gap-3"
              >
                <span className="text-xl">{insight.icon}</span>
                <div>
                  <p className="text-sm font-semibold text-[#5a1a1a]">{insight.title}</p>
                  <p className="text-xs text-gray-600 mt-0.5">{insight.message}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Row: Recent Transactions, Goals, Trips */}
      <div className="grid lg:grid-cols-3 gap-6">
        <div className="bg-white rounded-3xl p-6 border border-[#e8dccb] shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-[#5a1a1a]">Recent Activity</h3>
            <span className="text-xs text-gray-500">{summary.transactions || 0} total</span>
          </div>
          {recentExpenses.length === 0 ? (
            <p className="text-sm text-gray-500">No transactions yet.</p>
          ) : (
            <div className="space-y-2.5">
              {recentExpenses.map((tx) => (
                <div key={tx._id} className="flex items-center justify-between text-sm py-1.5 border-b border-gray-100 last:border-0">
                  <div className="min-w-0 pr-2">
                    <p className="font-medium text-gray-800 truncate">{tx.title}</p>
                    <p className="text-xs text-gray-500">{tx.category}</p>
                  </div>
                  <span className={`font-semibold shrink-0 ${tx.type === "Income" ? "text-green-700" : "text-red-700"}`}>
                    {tx.type === "Income" ? "+" : "-"}₹{Number(tx.amount).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-3xl p-6 border border-[#e8dccb] shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-[#5a1a1a]">Visiona Goals</h3>
            <button
              type="button"
              onClick={() => onNavigate("visiona")}
              className="text-xs text-[#5a1a1a] hover:underline cursor-pointer"
            >
              Manage →
            </button>
          </div>
          {goals.length === 0 ? (
            <p className="text-sm text-gray-500">No dreams created yet.</p>
          ) : (
            <div className="space-y-3">
              {goals.map((goal) => (
                <div key={goal._id} className="p-3 rounded-xl bg-[#f8f4ee]">
                  <div className="flex justify-between text-sm font-medium">
                    <span className="truncate">{goal.title}</span>
                    <span>{goal.progress}%</span>
                  </div>
                  <div className="w-full h-2 bg-gray-200 rounded-full mt-2 overflow-hidden">
                    <div
                      className="h-full bg-[#5a1a1a] rounded-full"
                      style={{ width: `${Math.min(100, goal.progress || 0)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-3xl p-6 border border-[#e8dccb] shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-[#5a1a1a]">Upcoming Trips</h3>
            <button
              type="button"
              onClick={() => onNavigate("itenera")}
              className="text-xs text-[#5a1a1a] hover:underline cursor-pointer"
            >
              Plan →
            </button>
          </div>
          {trips.length === 0 ? (
            <p className="text-sm text-gray-500">No trips planned yet.</p>
          ) : (
            <div className="space-y-3">
              {trips.map((trip) => (
                <div key={trip._id} className="p-3 rounded-xl bg-[#f8f4ee]">
                  <p className="font-medium text-sm text-[#5a1a1a]">{trip.name}</p>
                  <p className="text-xs text-gray-600 mt-0.5">
                    📍 {trip.destination} • {trip.days}d • ₹{Number(trip.budget || 0).toLocaleString()}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Insights;
