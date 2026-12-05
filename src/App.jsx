import { useCallback, useEffect, useState } from "react";
import Sidebar from "./components/Sidebar";
import Topbar from "./components/Topbar";
import ProfileModal from "./components/ProfileModal";
import LandingPage from "./pages/LandingPage";
import HomePage from "./pages/HomePage";
import IteneraPage from "./pages/IteneraPage";
import InboxPage from "./pages/InboxPage";
import MySpacesPage from "./pages/MySpacesPage";
import RemindersPage from "./pages/RemindersPage";
import IntelliTrackPage from "./pages/IntelliTrackPage";
import VisionaPage from "./pages/VisionaPage";
import PayzoPage from "./pages/PayzoPage";
import DividoPage from "./pages/DividoPage";
import { getProfile, getStoredUser, logoutUser } from "./services/authService";
import { getDashboard } from "./services/dashboardService";

function App() {
  const [user, setUser] = useState(() =>
    localStorage.getItem("token") ? getStoredUser() : null
  );
  const [checkingAuth, setCheckingAuth] = useState(() =>
    Boolean(localStorage.getItem("token"))
  );
  const [currentPage, setCurrentPage] = useState("home");
  const [stage, setStage] = useState(null);
  const [showProfile, setShowProfile] = useState(false);

  const handleLogout = useCallback(() => {
    logoutUser();
    setUser(null);
    setStage(null);
    setShowProfile(false);
    setCurrentPage("home");
  }, []);

  useEffect(() => {
    const onUnauthorized = () => {
      handleLogout();
    };
    window.addEventListener("auth:unauthorized", onUnauthorized);
    return () => window.removeEventListener("auth:unauthorized", onUnauthorized);
  }, [handleLogout]);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      return;
    }

    let active = true;
    Promise.all([getProfile(), getDashboard().catch(() => null)])
      .then(([profile, dash]) => {
        if (!active) return;
        setUser(profile);
        if (dash?.stage) {
          setStage(dash.stage);
        }
      })
      .catch(() => {
        if (active) {
          handleLogout();
        }
      })
      .finally(() => {
        if (active) {
          setCheckingAuth(false);
        }
      });

    return () => {
      active = false;
    };
  }, [handleLogout]);

  const handleAuthSuccess = (loggedInUser) => {
    setUser(loggedInUser);
    setCurrentPage("home");
    getDashboard()
      .then((dash) => {
        if (dash?.stage) setStage(dash.stage);
      })
      .catch(() => {});
  };

  if (checkingAuth) {
    return (
      <div className="h-screen flex items-center justify-center bg-[#f5efe6] text-[#5a1a1a]">
        <p className="text-lg font-medium">Loading Pocket Planner...</p>
      </div>
    );
  }

  if (!user) {
    return <LandingPage onAuthSuccess={handleAuthSuccess} />;
  }

  return (
    <div className="flex h-screen bg-[#f5efe6] overflow-hidden">
      <Sidebar onNavigate={setCurrentPage} currentPage={currentPage} />

      <div className="flex-1 flex flex-col min-w-0">
        <Topbar
          currentPage={currentPage}
          user={user}
          stage={stage}
          onOpenProfile={() => setShowProfile(true)}
          onLogout={handleLogout}
        />

        <main className="flex-1 overflow-y-auto pb-20 md:pb-0">
          {currentPage === "home" && (
            <HomePage
              onNavigate={setCurrentPage}
              user={user}
              onStageUpdate={setStage}
            />
          )}
          {currentPage === "inbox" && <InboxPage onNavigate={setCurrentPage} />}
          {currentPage === "myspaces" && <MySpacesPage onNavigate={setCurrentPage} />}
          {currentPage === "reminders" && <RemindersPage onNavigate={setCurrentPage} />}
          {currentPage === "intellitrack" && <IntelliTrackPage onNavigate={setCurrentPage} />}
          {currentPage === "visiona" && <VisionaPage onNavigate={setCurrentPage} />}
          {currentPage === "payzo" && <PayzoPage onNavigate={setCurrentPage} />}
          {currentPage === "divido" && <DividoPage onNavigate={setCurrentPage} />}
          {currentPage === "itenera" && <IteneraPage onNavigate={setCurrentPage} />}
        </main>
      </div>

      {showProfile && (
        <ProfileModal
          user={user}
          onClose={() => setShowProfile(false)}
          onUpdated={(updated) => setUser(updated)}
          onLogout={handleLogout}
        />
      )}
    </div>
  );
}

export default App;
