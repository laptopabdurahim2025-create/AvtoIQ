import { lazy, Suspense, useEffect } from "react";
import { BrowserRouter, Route, Routes, useLocation } from "react-router-dom";
import { Layout } from "./components/Layout";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { AuthProvider } from "./context/AuthContext";
import { LanguageProvider } from "./context/LanguageContext";
import { ThemeProvider } from "./context/ThemeContext";
import { ToastProvider } from "./context/ToastContext";
import { UISettingsProvider } from "./context/UISettingsContext";
import { AdminPage } from "./pages/AdminPage";
import { ArenaPage } from "./pages/ArenaPage";
import { DashboardLightsPage } from "./pages/DashboardLightsPage";
import { DashboardPage } from "./pages/DashboardPage";
import { DuelsPage } from "./pages/DuelsPage";
import { FlashcardsPage } from "./pages/FlashcardsPage";
import { IntersectionSimPage } from "./pages/IntersectionSimPage";
import { LandingPage } from "./pages/LandingPage";
import { LearnPage } from "./pages/LearnPage";
import { LeaderboardPage } from "./pages/LeaderboardPage";
import { LegalPage } from "./pages/LegalPage";
import { LoginPage } from "./pages/LoginPage";
import { MissionsShopPage } from "./pages/MissionsShopPage";
import { NotFoundPage } from "./pages/NotFoundPage";
import { PricingPage } from "./pages/PricingPage";
import { ProfilePage } from "./pages/ProfilePage";
import { ResultsPage } from "./pages/ResultsPage";
import { RoadSignsPage } from "./pages/RoadSignsPage";
import { RulesPage } from "./pages/RulesPage";
import { SettingsPage } from "./pages/SettingsPage";
import { StudyGroupsPage } from "./pages/StudyGroupsPage";
import { StudyPlanPage } from "./pages/StudyPlanPage";
import { SupportPage } from "./pages/SupportPage";
import { TestRunnerPage } from "./pages/TestRunnerPage";
import { TestsHubPage } from "./pages/TestsHubPage";

const Drive3DPage = lazy(() =>
  import("./pages/Drive3DPage").then((m) => ({ default: m.Drive3DPage }))
);

function ScrollToHash() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) {
      const id = hash.slice(1);
      const tryScroll = () => {
        const el = document.getElementById(id);
        if (el) {
          el.scrollIntoView({ behavior: "smooth", block: "start" });
          return true;
        }
        return false;
      };
      if (!tryScroll()) {
        const timer = setTimeout(tryScroll, 120);
        return () => clearTimeout(timer);
      }
    } else {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }, [pathname, hash]);
  return null;
}

export default function App() {
  return (
    <ThemeProvider>
      <UISettingsProvider>
        <LanguageProvider>
          <ToastProvider>
            <AuthProvider>
              <BrowserRouter>
                <ScrollToHash />
                <Layout>
                  <Routes>
                    <Route path="/" element={<LandingPage />} />
                    <Route path="/learn" element={<LearnPage />} />
                    <Route path="/tests" element={<TestsHubPage />} />
                    <Route path="/flashcards" element={<FlashcardsPage />} />
                    <Route path="/simulator" element={<IntersectionSimPage />} />
                    <Route
                      path="/drive-3d"
                      element={
                        <Suspense
                          fallback={
                            <div className="flex min-h-[70vh] items-center justify-center text-sm font-semibold text-slate-500">
                              3D Avtodrom yuklanmoqda...
                            </div>
                          }
                        >
                          <Drive3DPage />
                        </Suspense>
                      }
                    />
                    <Route path="/dashboard-lights" element={<DashboardLightsPage />} />
                    <Route path="/leaderboard" element={<LeaderboardPage />} />
                    <Route path="/premium" element={<PricingPage />} />
                    <Route path="/test/:testId" element={<TestRunnerPage />} />
                  <Route path="/results/:testId" element={<ResultsPage />} />
                  <Route path="/road-signs" element={<RoadSignsPage />} />
                  <Route path="/rules" element={<RulesPage />} />
                  <Route path="/arena" element={<ArenaPage />} />
                  <Route path="/support" element={<SupportPage />} />
                  <Route path="/settings" element={<SettingsPage />} />
                  <Route path="/login" element={<LoginPage />} />
                  <Route
                    path="/duels"
                    element={
                      <ProtectedRoute>
                        <DuelsPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/study-plan"
                    element={
                      <ProtectedRoute>
                        <StudyPlanPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/missions"
                    element={
                      <ProtectedRoute>
                        <MissionsShopPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/groups"
                    element={
                      <ProtectedRoute>
                        <StudyGroupsPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route path="/terms" element={<LegalPage type="terms" />} />
                  <Route path="/privacy" element={<LegalPage type="privacy" />} />
                  <Route
                    path="/dashboard"
                    element={
                      <ProtectedRoute>
                        <DashboardPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/profile"
                    element={
                      <ProtectedRoute>
                        <ProfilePage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/admin"
                    element={
                      <ProtectedRoute requireAdmin>
                        <AdminPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route path="*" element={<NotFoundPage />} />
                </Routes>
              </Layout>
            </BrowserRouter>
          </AuthProvider>
        </ToastProvider>
      </LanguageProvider>
      </UISettingsProvider>
    </ThemeProvider>
  );
}
