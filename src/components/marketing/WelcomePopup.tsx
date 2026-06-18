import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { X } from "lucide-react";
import logo from "@/assets/logo-noces-de-cana.png";

export const WelcomePopup = () => {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setOpen(true), 400);
    return () => clearTimeout(t);
  }, []);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center px-4 animate-in fade-in duration-300">
      <div
        className="absolute inset-0 bg-soft-black/60 backdrop-blur-sm"
        onClick={() => setOpen(false)}
      />
      <div className="relative bg-ivory max-w-lg w-full shadow-elegant border border-gold/30 animate-in zoom-in-95 duration-500">
        <button
          onClick={() => setOpen(false)}
          className="absolute top-4 right-4 text-foreground/50 hover:text-foreground transition-colors z-10"
          aria-label="Fermer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="px-6 sm:px-8 pt-8 sm:pt-10 pb-8 text-center">
          <img
            src={logo}
            alt="Noces de Cana"
            className="w-40 sm:w-48 md:w-56 mx-auto mb-6 mix-blend-multiply"
          />

          <div className="gold-divider !my-4" />

          <h2 className="display text-2xl md:text-3xl text-soft-black mb-3">
            Bienvenue chez <em className="italiana text-gold-dark">Noces de Cana</em>
          </h2>

          <p className="text-foreground/70 text-sm md:text-base leading-relaxed mb-8 max-w-md mx-auto">
            La plateforme premium pour organiser le plus beau jour de votre vie.
            Page d'invitation magnifique, gestion des invités, budget, plan de table,
            galerie photos collaborative — tout en un seul endroit, avec élégance.
          </p>

          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link
              to="/inscription"
              onClick={() => setOpen(false)}
              className="px-8 py-3 bg-soft-black text-ivory text-sm tracking-widest uppercase hover:bg-gradient-gold hover:text-soft-black transition-all duration-500"
            >
              Commencer maintenant
            </Link>
            <button
              onClick={() => setOpen(false)}
              className="px-8 py-3 border border-soft-black/20 text-soft-black text-sm tracking-widest uppercase hover:border-gold-dark hover:text-gold-dark transition-all"
            >
              Découvrir
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
