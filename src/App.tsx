import { useEffect } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { trackPageView } from "@/lib/analytics";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { TourProvider } from "@/components/tour/TourContext";
import Landing from "./pages/Landing";
import Inscription from "./pages/Inscription";
import PlannerSpace from "./pages/PlannerSpace";
import Connexion from "./pages/Connexion";
import MotDePasseOublie from "./pages/MotDePasseOublie";
import ResetPassword from "./pages/ResetPassword";
import Onboarding from "./pages/Onboarding";
import WeddingPage from "./pages/WeddingPage";
import RsvpPage from "./pages/RsvpPage";
import RsvpConfirmation from "./pages/RsvpConfirmation";
import InvitePage from "./pages/InvitePage";
import InvitationV2Page from "./pages/InvitationV2Page";
import PhotoUpload from "./pages/PhotoUpload";
import SouvenirsIndex from "./pages/SouvenirsIndex";
import SouvenirsFeed from "./pages/SouvenirsFeed";
import VendorSignup from "./pages/VendorSignup";
import VendorsDirectory from "./pages/VendorsDirectory";
import TeamPage from "./pages/TeamPage";
import AdminVendorSubmissions from "./pages/admin/AdminVendorSubmissions";
import TeamMemberPage from "./pages/TeamMemberPage";
import TeamPublicPage from "./pages/TeamPublicPage";
import NotFound from "./pages/NotFound";
import Unsubscribe from "./pages/Unsubscribe";
import CheckinPage from "./pages/CheckinPage";
import DashboardHome from "./pages/dashboard/Home";
import Guests from "./pages/dashboard/Guests";
import Tasks from "./pages/dashboard/Tasks";
import Budget from "./pages/dashboard/Budget";
import Menus from "./pages/dashboard/Menus";
import Vendors from "./pages/dashboard/Vendors";
import MyVendors from "./pages/dashboard/MyVendors";
import MyPage from "./pages/dashboard/MyPage";
import Gallery from "./pages/dashboard/Gallery";
import TablePage from "./pages/TablePage";
import Envelope from "./pages/dashboard/Envelope";
import InvitationSetup from "./pages/dashboard/InvitationSetup";
import InvitationTemplatePreview from "./pages/InvitationTemplatePreview";
import InvitationTemplates from "./pages/dashboard/InvitationTemplates";
import LovusEditor from "./pages/dashboard/LovusEditor";
import Moodboard from "./pages/dashboard/Moodboard";
import Journal from "./pages/dashboard/Journal";
import Gifts from "./pages/dashboard/Gifts";
import SeatingPlan from "./pages/dashboard/SeatingPlan";
import Settings from "./pages/dashboard/Settings";
import Guestbook from "./pages/dashboard/Guestbook";
import Guides from "./pages/dashboard/Guides";
import Timelines from "./pages/dashboard/Timelines";
import MeetingMinutes from "./pages/dashboard/MeetingMinutes";
import AdminLogin from "./pages/admin/AdminLogin";
import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminWeddings from "./pages/admin/AdminWeddings";
import AdminWeddingDetail from "./pages/admin/AdminWeddingDetail";
import AdminAccounts from "./pages/admin/AdminAccounts";
import AdminConfig from "./pages/admin/AdminConfig";
import AdminVendors from "./pages/admin/AdminVendors";
import AdminMessages from "./pages/admin/AdminMessages";
import AdminFeatures from "./pages/admin/AdminFeatures";
import AdminStats from "./pages/admin/AdminStats";
import AdminCallRequests from "./pages/admin/AdminCallRequests";
import { HelpChat } from "./components/guides/HelpChat";
import { showSiteHelpers } from "./lib/siteHelpers";
import { HelpersToggle, useHelpersHidden } from "./components/guides/HelpersToggle";

/** Help chat + support on platform pages only — never on what wedding guests see. */
function SiteHelpers() {
  const { pathname } = useLocation();
  const [hidden, setHidden] = useHelpersHidden();
  if (!showSiteHelpers(pathname)) return null;
  return (
    <>
      <HelpChat launcherHidden={hidden} />
      <ContactSupport launcherHidden={hidden} />
      <HelpersToggle hidden={hidden} onToggle={() => setHidden(!hidden)} />
    </>
  );
}
import { ContactSupport } from "./components/guides/ContactSupport";
import { FeatureGate } from "./components/dashboard/FeatureGate";

const queryClient = new QueryClient();

const INITIAL_RECOVERY =
  typeof window !== "undefined" &&
  /type=recovery/.test(window.location.hash + window.location.search);

function RecoveryRedirect() {
  const location = useLocation();
  const navigate = useNavigate();
  useEffect(() => {
    if (INITIAL_RECOVERY && location.pathname !== "/reset-password") {
      navigate("/reset-password" + window.location.search + window.location.hash, { replace: true });
    }
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY" && window.location.pathname !== "/reset-password") {
        navigate("/reset-password", { replace: true });
      }
    });
    return () => data.subscription.unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return null;
}

function AnalyticsTracker() {
  const location = useLocation();
  useEffect(() => {
    trackPageView(location.pathname);
  }, [location.pathname]);
  return null;
}

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <TourProvider>
        <RecoveryRedirect />
        <AnalyticsTracker />
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/inscription" element={<Inscription />} />
          <Route path="/connexion" element={<Connexion />} />
          <Route path="/mot-de-passe-oublie" element={<MotDePasseOublie />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/organisateur" element={<PlannerSpace />} />
          <Route path="/onboarding" element={<Onboarding />} />
          <Route path="/dashboard" element={<DashboardHome />} />
          <Route path="/dashboard/invites" element={<FeatureGate feature="invites"><Guests /></FeatureGate>} />
          <Route path="/dashboard/plan-de-table" element={<FeatureGate feature="plan-de-table"><SeatingPlan /></FeatureGate>} />
          <Route path="/dashboard/taches" element={<FeatureGate feature="taches"><Tasks /></FeatureGate>} />
          <Route path="/dashboard/derouler" element={<FeatureGate feature="derouler"><Timelines /></FeatureGate>} />
          <Route path="/dashboard/comptes-rendus" element={<FeatureGate feature="comptes-rendus"><MeetingMinutes /></FeatureGate>} />
          <Route path="/dashboard/budget" element={<FeatureGate feature="budget"><Budget /></FeatureGate>} />
          <Route path="/dashboard/menus" element={<FeatureGate feature="menus"><Menus /></FeatureGate>} />
          <Route path="/dashboard/prestataires" element={<FeatureGate feature="prestataires"><Vendors /></FeatureGate>} />
          <Route path="/dashboard/mes-prestataires" element={<FeatureGate feature="prestataires"><MyVendors /></FeatureGate>} />
          <Route path="/dashboard/ma-page" element={<FeatureGate feature="ma-page"><MyPage /></FeatureGate>} />
          <Route path="/dashboard/galerie" element={<FeatureGate feature="galerie"><Gallery /></FeatureGate>} />
          <Route path="/dashboard/enveloppe" element={<FeatureGate feature="invitation"><Envelope /></FeatureGate>} />
          <Route path="/dashboard/invitation" element={<FeatureGate feature="invitation"><InvitationSetup /></FeatureGate>} />
          <Route path="/dashboard/invitation/lovus" element={<LovusEditor />} />
          <Route path="/dashboard/invitation/templates" element={<FeatureGate feature="invitation"><InvitationTemplates /></FeatureGate>} />
          <Route path="/dashboard/invitation/setup" element={<FeatureGate feature="invitation"><InvitationSetup /></FeatureGate>} />
          <Route path="/dashboard/cadeaux" element={<FeatureGate feature="cadeaux"><Gifts /></FeatureGate>} />
          <Route path="/dashboard/moodboard" element={<FeatureGate feature="moodboard"><Moodboard /></FeatureGate>} />
          <Route path="/dashboard/journal" element={<FeatureGate feature="journal"><Journal /></FeatureGate>} />
          <Route path="/dashboard/livre-dor" element={<FeatureGate feature="livre-dor"><Guestbook /></FeatureGate>} />
          <Route path="/dashboard/guides" element={<FeatureGate feature="guides"><Guides /></FeatureGate>} />
          <Route path="/dashboard/parametres" element={<Settings />} />
          <Route path="/admin/connexion" element={<AdminLogin />} />
          <Route path="/admin/dashboard" element={<AdminDashboard />} />
          <Route path="/admin/statistiques" element={<AdminStats />} />
          <Route path="/admin/mariages" element={<AdminWeddings />} />
          <Route path="/admin/mariages/:id" element={<AdminWeddingDetail />} />
          <Route path="/admin/fonctionnalites" element={<AdminFeatures />} />
          <Route path="/admin/comptes" element={<AdminAccounts />} />
          <Route path="/admin/config" element={<AdminConfig />} />
          <Route path="/admin/prestataires" element={<AdminVendors />} />
          <Route path="/admin/candidatures-prestataires" element={<AdminVendorSubmissions />} />
          <Route path="/admin/messages" element={<AdminMessages />} />
          <Route path="/admin/demandes" element={<AdminCallRequests />} />
          <Route path="/prestataires" element={<VendorsDirectory />} />
          <Route path="/prestataires/inscription" element={<VendorSignup />} />
          <Route path="/equipe" element={<TeamPage />} />
          <Route path="/souvenirs" element={<SouvenirsIndex />} />
          <Route path="/souvenirs/:slug" element={<SouvenirsFeed />} />
          <Route path="/invite/:token" element={<InvitePage />} />
          <Route path="/equipe/:token" element={<TeamMemberPage />} />
          <Route path="/unsubscribe" element={<Unsubscribe />} />
          <Route path="/checkin/:token" element={<CheckinPage />} />
          <Route path="/invitation-apercu/:templateId" element={<InvitationTemplatePreview />} />
          <Route path="/invitation/:slug" element={<InvitationV2Page />} />
          <Route path="/:slug/equipe" element={<TeamPublicPage />} />
          <Route path="/:slug" element={<WeddingPage />} />
          <Route path="/:slug/rsvp" element={<RsvpPage />} />
          <Route path="/:slug/rsvp/confirmation" element={<RsvpConfirmation />} />
          <Route path="/:slug/cadeaux" element={<RsvpConfirmation giftsOnly />} />
          <Route path="/:slug/photos" element={<PhotoUpload />} />
          <Route path="/:slug/table" element={<TablePage />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
        {/* Assistant IA + contact : disponibles sur tout le site */}
        <SiteHelpers />
        </TourProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
