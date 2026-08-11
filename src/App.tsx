import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { TourProvider } from "@/components/tour/TourContext";
import Landing from "./pages/Landing";
import Inscription from "./pages/Inscription";
import Connexion from "./pages/Connexion";
import MotDePasseOublie from "./pages/MotDePasseOublie";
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
import MyPage from "./pages/dashboard/MyPage";
import Gallery from "./pages/dashboard/Gallery";
import Envelope from "./pages/dashboard/Envelope";
import InvitationSetup from "./pages/dashboard/InvitationSetup";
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
import { HelpChat } from "./components/guides/HelpChat";
import { ContactSupport } from "./components/guides/ContactSupport";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <TourProvider>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/inscription" element={<Inscription />} />
          <Route path="/connexion" element={<Connexion />} />
          <Route path="/mot-de-passe-oublie" element={<MotDePasseOublie />} />
          <Route path="/onboarding" element={<Onboarding />} />
          <Route path="/dashboard" element={<DashboardHome />} />
          <Route path="/dashboard/invites" element={<Guests />} />
          <Route path="/dashboard/plan-de-table" element={<SeatingPlan />} />
          <Route path="/dashboard/taches" element={<Tasks />} />
          <Route path="/dashboard/derouler" element={<Timelines />} />
          <Route path="/dashboard/comptes-rendus" element={<MeetingMinutes />} />
          <Route path="/dashboard/budget" element={<Budget />} />
          <Route path="/dashboard/menus" element={<Menus />} />
          <Route path="/dashboard/prestataires" element={<Vendors />} />
          <Route path="/dashboard/ma-page" element={<MyPage />} />
          <Route path="/dashboard/galerie" element={<Gallery />} />
          <Route path="/dashboard/enveloppe" element={<Envelope />} />
          <Route path="/dashboard/invitation" element={<InvitationSetup />} />
          <Route path="/dashboard/invitation/setup" element={<InvitationSetup />} />
          <Route path="/dashboard/cadeaux" element={<Gifts />} />
          <Route path="/dashboard/moodboard" element={<Moodboard />} />
          <Route path="/dashboard/journal" element={<Journal />} />
          <Route path="/dashboard/livre-dor" element={<Guestbook />} />
          <Route path="/dashboard/guides" element={<Guides />} />
          <Route path="/dashboard/parametres" element={<Settings />} />
          <Route path="/admin/connexion" element={<AdminLogin />} />
          <Route path="/admin/dashboard" element={<AdminDashboard />} />
          <Route path="/admin/mariages" element={<AdminWeddings />} />
          <Route path="/admin/mariages/:id" element={<AdminWeddingDetail />} />
          <Route path="/admin/comptes" element={<AdminAccounts />} />
          <Route path="/admin/config" element={<AdminConfig />} />
          <Route path="/admin/prestataires" element={<AdminVendors />} />
          <Route path="/admin/candidatures-prestataires" element={<AdminVendorSubmissions />} />
          <Route path="/admin/messages" element={<AdminMessages />} />
          <Route path="/prestataires/inscription" element={<VendorSignup />} />
          <Route path="/souvenirs" element={<SouvenirsIndex />} />
          <Route path="/souvenirs/:slug" element={<SouvenirsFeed />} />
          <Route path="/invite/:token" element={<InvitePage />} />
          <Route path="/equipe/:token" element={<TeamMemberPage />} />
          <Route path="/unsubscribe" element={<Unsubscribe />} />
          <Route path="/checkin/:token" element={<CheckinPage />} />
          <Route path="/invitation/:slug" element={<InvitationV2Page />} />
          <Route path="/:slug/equipe" element={<TeamPublicPage />} />
          <Route path="/:slug" element={<WeddingPage />} />
          <Route path="/:slug/rsvp" element={<RsvpPage />} />
          <Route path="/:slug/rsvp/confirmation" element={<RsvpConfirmation />} />
          <Route path="/:slug/photos" element={<PhotoUpload />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
        {/* Assistant IA + contact : disponibles sur tout le site */}
        <HelpChat />
        <ContactSupport />
        </TourProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
