import { lazy, Suspense, useEffect } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { trackPageView } from "@/lib/analytics";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { TourProvider } from "@/components/tour/TourContext";
import { showSiteHelpers } from "./lib/siteHelpers";
import { HelpersToggle, useHelpersHidden } from "./components/guides/HelpersToggle";
import { FeatureGate } from "./components/dashboard/FeatureGate";

// Each screen is loaded only when it is opened. Guests who open an invitation
// must not have to download the dashboard, the admin area, the 3D plan de table,
// the PDF exporters or the AI chat before seeing their invitation.
const Landing = lazy(() => import("./pages/Landing"));
const Inscription = lazy(() => import("./pages/Inscription"));
const PlannerSpace = lazy(() => import("./pages/PlannerSpace"));
const Connexion = lazy(() => import("./pages/Connexion"));
const MotDePasseOublie = lazy(() => import("./pages/MotDePasseOublie"));
const ResetPassword = lazy(() => import("./pages/ResetPassword"));
const Onboarding = lazy(() => import("./pages/Onboarding"));
const WeddingPage = lazy(() => import("./pages/WeddingPage"));
const RsvpPage = lazy(() => import("./pages/RsvpPage"));
const RsvpConfirmation = lazy(() => import("./pages/RsvpConfirmation"));
const InvitePage = lazy(() => import("./pages/InvitePage"));
const InvitationV2Page = lazy(() => import("./pages/InvitationV2Page"));
const PhotoUpload = lazy(() => import("./pages/PhotoUpload"));
const SouvenirsIndex = lazy(() => import("./pages/SouvenirsIndex"));
const SouvenirsFeed = lazy(() => import("./pages/SouvenirsFeed"));
const VendorSignup = lazy(() => import("./pages/VendorSignup"));
const VendorsDirectory = lazy(() => import("./pages/VendorsDirectory"));
const TeamPage = lazy(() => import("./pages/TeamPage"));
const AdminVendorSubmissions = lazy(() => import("./pages/admin/AdminVendorSubmissions"));
const TeamMemberPage = lazy(() => import("./pages/TeamMemberPage"));
const TeamPublicPage = lazy(() => import("./pages/TeamPublicPage"));
const NotFound = lazy(() => import("./pages/NotFound"));
const Unsubscribe = lazy(() => import("./pages/Unsubscribe"));
const CheckinPage = lazy(() => import("./pages/CheckinPage"));
const DashboardHome = lazy(() => import("./pages/dashboard/Home"));
const Guests = lazy(() => import("./pages/dashboard/Guests"));
const Tasks = lazy(() => import("./pages/dashboard/Tasks"));
const Budget = lazy(() => import("./pages/dashboard/Budget"));
const Menus = lazy(() => import("./pages/dashboard/Menus"));
const Vendors = lazy(() => import("./pages/dashboard/Vendors"));
const MyVendors = lazy(() => import("./pages/dashboard/MyVendors"));
const MyPage = lazy(() => import("./pages/dashboard/MyPage"));
const Gallery = lazy(() => import("./pages/dashboard/Gallery"));
const TablePage = lazy(() => import("./pages/TablePage"));
const Envelope = lazy(() => import("./pages/dashboard/Envelope"));
const InvitationSetup = lazy(() => import("./pages/dashboard/InvitationSetup"));
const InvitationTemplatePreview = lazy(() => import("./pages/InvitationTemplatePreview"));
const InvitationTemplates = lazy(() => import("./pages/dashboard/InvitationTemplates"));
const LovusEditor = lazy(() => import("./pages/dashboard/LovusEditor"));
const Moodboard = lazy(() => import("./pages/dashboard/Moodboard"));
const Journal = lazy(() => import("./pages/dashboard/Journal"));
const Gifts = lazy(() => import("./pages/dashboard/Gifts"));
const SeatingPlan = lazy(() => import("./pages/dashboard/SeatingPlan"));
const Settings = lazy(() => import("./pages/dashboard/Settings"));
const Guestbook = lazy(() => import("./pages/dashboard/Guestbook"));
const Guides = lazy(() => import("./pages/dashboard/Guides"));
const Timelines = lazy(() => import("./pages/dashboard/Timelines"));
const MeetingMinutes = lazy(() => import("./pages/dashboard/MeetingMinutes"));
const AdminLogin = lazy(() => import("./pages/admin/AdminLogin"));
const AdminDashboard = lazy(() => import("./pages/admin/AdminDashboard"));
const AdminWeddings = lazy(() => import("./pages/admin/AdminWeddings"));
const AdminWeddingDetail = lazy(() => import("./pages/admin/AdminWeddingDetail"));
const AdminAccounts = lazy(() => import("./pages/admin/AdminAccounts"));
const AdminConfig = lazy(() => import("./pages/admin/AdminConfig"));
const AdminVendors = lazy(() => import("./pages/admin/AdminVendors"));
const AdminMessages = lazy(() => import("./pages/admin/AdminMessages"));
const AdminFeatures = lazy(() => import("./pages/admin/AdminFeatures"));
const AdminStats = lazy(() => import("./pages/admin/AdminStats"));
const AdminCallRequests = lazy(() => import("./pages/admin/AdminCallRequests"));

// The assistant and the contact panel are only for platform pages: loading them
// on demand keeps the AI chat library out of the invitation download.
const HelpChat = lazy(() => import("./components/guides/HelpChat").then((m) => ({ default: m.HelpChat })));
const ContactSupport = lazy(() => import("./components/guides/ContactSupport").then((m) => ({ default: m.ContactSupport })));

/** Help chat + support on platform pages only — never on what wedding guests see. */
function SiteHelpers() {
  const { pathname } = useLocation();
  const [hidden, setHidden] = useHelpersHidden();
  if (!showSiteHelpers(pathname)) return null;
  return (
    <Suspense fallback={null}>
      <HelpChat launcherHidden={hidden} />
      <ContactSupport launcherHidden={hidden} />
      <HelpersToggle hidden={hidden} onToggle={() => setHidden(!hidden)} />
    </Suspense>
  );
}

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

/** Shown while the screen that was asked for is being downloaded. */
function ScreenLoader() {
  return (
    <div className="min-h-screen flex flex-col gap-3 items-center justify-center bg-ivory">
      <div
        role="status"
        aria-label="Chargement"
        className="w-6 h-6 rounded-full border-2 border-gold-dark/25 border-t-gold-dark animate-spin"
      />
      <p className="text-sm text-muted-foreground">Chargement…</p>
    </div>
  );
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
        <Suspense fallback={<ScreenLoader />}>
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
        </Suspense>
        {/* Assistant IA + contact : disponibles sur tout le site */}
        <SiteHelpers />
        </TourProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
