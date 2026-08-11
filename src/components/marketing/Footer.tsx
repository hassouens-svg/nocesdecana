import { Link } from "react-router-dom";
import { Instagram, Facebook, Mail } from "lucide-react";

export const Footer = () => (
  <footer className="bg-soft-black text-ivory">
    <div className="container-editorial py-16 grid md:grid-cols-3 gap-12">
      <div>
        <div className="italiana text-3xl tracking-wider mb-3">Noces de Cana</div>
        <p className="text-ivory/60 text-sm leading-relaxed">Votre mariage, magnifiquement organisé. Une plateforme pensée pour les couples qui veulent l'extraordinaire.</p>
      </div>
      <div>
        <h4 className="text-sm uppercase tracking-[0.25em] text-gold mb-4">Navigation</h4>
        <ul className="space-y-2 text-sm text-ivory/70">
          <li><Link to="/inscription" className="hover:text-gold">Créer mon mariage</Link></li>
          <li><a href="#pricing" className="hover:text-gold">Tarifs</a></li>
          <li><a href="#features" className="hover:text-gold">Fonctionnalités</a></li>
          <li><Link to="/souvenirs" className="hover:text-gold">Souvenirs</Link></li>
          <li><Link to="/prestataires/inscription" className="hover:text-gold">Devenir prestataire</Link></li>
          <li><Link to="/connexion" className="hover:text-gold">Se connecter</Link></li>
        </ul>
      </div>
      <div>
        <h4 className="text-sm uppercase tracking-[0.25em] text-gold mb-4">Légal</h4>
        <ul className="space-y-2 text-sm text-ivory/70">
          <li><a href="#" className="hover:text-gold">Conditions d'utilisation</a></li>
          <li><a href="#" className="hover:text-gold">Politique de confidentialité</a></li>
          <li><button onClick={() => window.dispatchEvent(new Event("ndc:open-contact"))} className="hover:text-gold">Contact</button></li>
        </ul>
        <div className="flex gap-4 mt-6">
          <a href="#" aria-label="Instagram" className="text-ivory/60 hover:text-gold"><Instagram size={20} /></a>
          <a href="#" aria-label="Facebook" className="text-ivory/60 hover:text-gold"><Facebook size={20} /></a>
          <a href="#" aria-label="Email" className="text-ivory/60 hover:text-gold"><Mail size={20} /></a>
        </div>
      </div>
    </div>
    <div className="border-t border-ivory/10">
      <div className="container-editorial py-6 text-xs text-ivory/40 flex items-center justify-center gap-3">
        <span>© {new Date().getFullYear()} Noces de Cana. Tous droits réservés.</span>
        <span className="text-ivory/20">·</span>
        <Link to="/admin/connexion" className="text-ivory/30 hover:text-gold transition-colors">Administrateur</Link>
      </div>
    </div>
  </footer>
);
