import { useEffect, useState } from "react";
import Insights from "../components/Insights";
import { getDashboard } from "../services/dashboardService";

const HomePage = ({ onNavigate, user, onStageUpdate }) => {
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        setLoading(true);
        setError("");
        const data = await getDashboard();
        if (active) {
          setDashboard(data);
          if (data?.stage && onStageUpdate) {
            onStageUpdate(data.stage);
          }
        }
      } catch (err) {
        if (active) {
          setError(err?.userMessage || "Unable to load dashboard data.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    load();
    return () => {
      active = false;
    };
  }, [onStageUpdate]);

  return (
    <div className="p-4 md:p-8">
      {error && (
        <div className="max-w-6xl mx-auto mb-4 p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-sm">
          {error}
        </div>
      )}

      {loading ? (
        <div className="max-w-6xl mx-auto py-20 text-center text-gray-500">
          Loading your financial dashboard...
        </div>
      ) : (
        <Insights data={dashboard} user={user} onNavigate={onNavigate} />
      )}
    </div>
  );
};

export default HomePage;
