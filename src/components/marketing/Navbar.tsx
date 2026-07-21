import { Link } from "react-router-dom";
import { useState } from "react";
import { Menu, X } from "lucide-react";
import logoText from "@/assets/logo-noces-de-cana-text.png";

export const Navbar = () => {
  const [open, setOpen] = useState(false);
  return (
    <header className="fixed top-0 inset-x-0 z-50 bg-ivory/80 backdrop-blur-md border-b border-border/40">
      <div className="container-editorial flex items-center justify-between h-20">
        <Link to="/" className="flex items-center" aria-label="Noces de Cana — Accueil">
          <img src={logoText} alt="Noces de Cana" className="h-9 sm:h-10 md:h-12 w-auto object-contain" />
        </Link>
        <nav className="hidden md:flex items-center gap-10 text-sm">
          <a href="#templates" className="text-foreground/80 hover:text-gold-dark transition-colors">Templates</a>
          <a href="#features" className="text-foreground/80 hover:text-gold-dark transition-colors">Fonctionnalités</a>
          <Link to="/souvenirs" className="text-foreground/80 hover:text-gold-dark transition-colors">Souvenirs</Link>
          <a href="#testimonials" className="text-foreground/80 hover:text-gold-dark transition-colors">Témoignages</a>
        </nav>
        <div className="hidden md:flex items-center gap-4">
          <Link to="/connexion" className="text-sm text-foreground/80 hover:text-gold-dark">Se connecter</Link>
          <Link to="/inscription" className="px-5 py-2.5 bg-gradient-gold text-soft-black text-sm font-medium tracking-wide hover:shadow-gold transition-all">
            Commencer
          </Link>
        </div>
        <button className="md:hidden" onClick={() => setOpen(!open)} aria-label="Menu">
          {open ? <X /> : <Menu />}
        </button>
      </div>
      {open && (
        <div className="md:hidden border-t border-border/40 bg-ivory">
          <div className="container-editorial py-6 flex flex-col gap-4">
            <a href="#templates" onClick={() => setOpen(false)}>Templates</a>
            <a href="#features" onClick={() => setOpen(false)}>Fonctionnalités</a>
            <Link to="/souvenirs" onClick={() => setOpen(false)}>Souvenirs</Link>
            <a href="#testimonials" onClick={() => setOpen(false)}>Témoignages</a>
            <Link to="/connexion">Se connecter</Link>
            <Link to="/inscription" className="px-5 py-2.5 bg-gradient-gold text-soft-black text-center">Commencer</Link>
          </div>
        </div>
      )}
    </header>
  );
};
