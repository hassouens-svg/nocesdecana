import { Link } from "react-router-dom";
import { Instagram, Facebook, Mail } from "lucide-react";
import logoText from "@/assets/logo-noces-de-cana-text.png";

export const Footer = () => (
  <footer className="bg-ivory border-t border-border/60">
    <div className="container-editorial py-14 grid md:grid-cols-3 gap-12">
      <div>
        <img src={logoText} alt="Noces de Cana" className="h-10 w-auto object-contain mb-4" />
        <p className="text-foreground/60 text-sm leading-relaxed">Votre mariage, magnifiquement organisé. Une plateforme pensée pour les couples qui veulent l'extraordinaire.</p>
      </div>
      <div>
        <h4 className="text-xs uppercase tracking-[0.25em] text-gold-dark mb-4">Navigation</h4>
        <ul className="space-y-2 text-sm text-foreground/70">
          <li><Link to="/inscription" className="hover:text-gold-dark">Créer mon mariage</Link></li>
          <li><a href="#features" className="hover:text-gold-dark">Fonctionnalités</a></li>
          <li><a href="#templates" className="hover:text-gold-dark">Templates</a></li>
          <li><Link to="/souvenirs" className="hover:text-gold-dark">Souvenirs</Link></li>
          <li><Link to="/prestataires/inscription" className="hover:text-gold-dark">Devenir prestataire</Link></li>
          <li><Link to="/connexion" className="hover:text-gold-dark">Se connecter</Link></li>
        </ul>
      </div>
      <div>
        <h4 className="text-xs uppercase tracking-[0.25em] text-gold-dark mb-4">Légal</h4>
        <ul className="space-y-2 text-sm text-foreground/70">
          <li><a href="#" className="hover:text-gold-dark">Conditions d'utilisation</a></li>
          <li><a href="#" className="hover:text-gold-dark">Politique de confidentialité</a></li>
          <li><button onClick={() => window.dispatchEvent(new Event("ndc:open-contact"))} className="hover:text-gold-dark">Contact</button></li>
        </ul>
        <div className="flex gap-4 mt-6">
          <a href="#" aria-label="Instagram" className="text-foreground/50 hover:text-gold-dark"><Instagram size={20} /></a>
          <a href="#" aria-label="Facebook" className="text-foreground/50 hover:text-gold-dark"><Facebook size={20} /></a>
          <a href="#" aria-label="Email" className="text-foreground/50 hover:text-gold-dark"><Mail size={20} /></a>
        </div>
      </div>
    </div>
    <div className="border-t border-border/60">
      <div className="container-editorial py-6 text-xs text-foreground/45 flex items-center justify-center gap-3">
        <span>© {new Date().getFullYear()} Noces de Cana. Tous droits réservés.</span>
        <span className="text-foreground/25">·</span>
        <Link to="/admin/connexion" className="text-foreground/35 hover:text-gold-dark transition-colors">Administrateur</Link>
      </div>
    </div>
  </footer>
);
