import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Play, Volume2, VolumeX, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import logo from "@/assets/logo-noces-de-cana.png";
import videoPoster from "@/assets/accueil-aicha-poster.jpg";
import welcomeVideo from "@/assets/accueil-aicha.mp4.asset.json";

export const WelcomePopup = () => {
  const [open, setOpen] = useState(false);
  const [muted, setMuted] = useState(true);
  const [ended, setEnded] = useState(false);
  const [videoEnabled, setVideoEnabled] = useState(true);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const t = setTimeout(() => setOpen(true), 400);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    supabase.rpc("get_public_config").then(({ data }) => {
      const v = (data as { welcome_video_enabled?: boolean } | null)?.welcome_video_enabled;
      setVideoEnabled(v !== false);
    });
  }, []);

  useEffect(() => {
    if (open && videoEnabled) videoRef.current?.play().catch(() => {});
  }, [open, videoEnabled]);

  if (!open) return null;

  const toggleSound = () => {
    const v = videoRef.current;
    if (!v) return;
    if (v.muted) {
      v.muted = false;
      v.currentTime = 0;
      v.play().catch(() => {});
      setMuted(false);
      setEnded(false);
    } else {
      v.muted = true;
      setMuted(true);
    }
  };

  const replay = () => {
    const v = videoRef.current;
    if (!v) return;
    setEnded(false);
    v.currentTime = 0;
    v.play().catch(() => {});
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center px-4 animate-in fade-in duration-300">
      <div
        className="absolute inset-0 bg-soft-black/60 backdrop-blur-sm"
        onClick={() => setOpen(false)}
      />
      <div className="relative bg-ivory max-w-lg w-full shadow-elegant border border-gold/30 animate-in zoom-in-95 duration-500 max-h-[92vh] overflow-y-auto">
        <button
          onClick={() => setOpen(false)}
          className="absolute top-4 right-4 text-foreground/50 hover:text-foreground transition-colors z-10 bg-ivory/80 rounded-full p-1"
          aria-label="Fermer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Vidéo de bienvenue — Aïcha, de l'équipe Noces de Cana (désactivable en admin) */}
        {videoEnabled && (
        <div className="relative w-full aspect-video bg-soft-black/5">
          <video
            ref={videoRef}
            src={welcomeVideo.url}
            poster={videoPoster}
            autoPlay
            muted
            playsInline
            preload="auto"
            onEnded={() => setEnded(true)}
            className="w-full h-full object-cover"
          />
          {ended ? (
            <button
              onClick={replay}
              className="absolute inset-0 group animate-in fade-in duration-500"
              aria-label="Revoir la vidéo"
            >
              <img
                src={videoPoster}
                alt="Aïcha, de l'équipe Noces de Cana"
                className="absolute inset-0 w-full h-full object-cover"
              />
              <span className="absolute inset-0 bg-soft-black/25 group-hover:bg-soft-black/40 transition-colors" />
              <span className="absolute inset-0 flex flex-col items-center justify-center gap-2">
                <span className="w-14 h-14 rounded-full bg-ivory/90 group-hover:bg-gradient-gold flex items-center justify-center shadow-elegant transition-all duration-300 group-hover:scale-105">
                  <Play className="w-6 h-6 text-soft-black ml-0.5" />
                </span>
                <span className="text-ivory text-[11px] tracking-widest uppercase drop-shadow">
                  Revoir
                </span>
              </span>
            </button>
          ) : (
            <button
              onClick={toggleSound}
              className="absolute bottom-3 right-3 flex items-center gap-2 px-3 py-2 bg-soft-black/70 hover:bg-soft-black text-ivory text-[11px] tracking-widest uppercase transition-colors"
              aria-label={muted ? "Activer le son" : "Couper le son"}
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              {muted ? "Activer le son" : "Son activé"}
            </button>
          )}
        </div>
        )}

        <div className="px-6 sm:px-8 pt-6 sm:pt-8 pb-8 text-center">
          <img
            src={logo}
            alt="Noces de Cana"
            className="w-36 sm:w-44 md:w-52 mx-auto mb-5"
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
