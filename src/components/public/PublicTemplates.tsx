import { giftSectionLabel } from "@/lib/gifts";
import { ReactNode, useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Link } from "react-router-dom";
import { Calendar, Clock, MapPin, Heart, Gift, Mail, Hotel, Sparkles, Palette as PaletteIcon, Shirt, ChevronDown } from "lucide-react";
import { Countdown } from "@/components/Countdown";
import { format, parseISO } from "date-fns";
import { fr } from "date-fns/locale";
import { getTemplate } from "@/lib/templates";
import { PremiumStandalone } from "./PremiumStandalone";
import RichText from "@/components/RichText";
import { useImageBrightness } from "@/hooks/useImageBrightness";
import { nameFromHex } from "@/lib/colorNames";
import { AfricanSections } from "./AfricanSections";
import { FitPhoto, useImageRatio } from "./FitPhoto";

/**
 * One props shape, ten very different visual implementations.
 * Each template controls its OWN hero, sections layout, fonts, animations.
 */
export interface TplProps {
  wedding: any;
  photos: any[];
  guestbook: any[];
  countdown: { label: string; target: Date | null };
  onGuestbookSubmit: (e: React.FormEvent) => void;
  gbName: string; setGbName: (v: string) => void;
  gbMsg: string;  setGbMsg: (v: string) => void;
  storageBase: (path: string) => string;
}

const FONT_FAMILY: Record<string, { h: string; b: string }> = {
  'playfair-inter':  { h: "'Playfair Display', serif",   b: "'Inter', sans-serif" },
  'cormorant-inter': { h: "'Cormorant Garamond', serif", b: "'Inter', sans-serif" },
  'italiana-inter':  { h: "inherit",           b: "'Inter', sans-serif" },
};

function useFonts(wedding: any) {
  const tpl = getTemplate(wedding.template_id);
  const f = FONT_FAMILY[wedding.font_pair || tpl.fontPair] || FONT_FAMILY['playfair-inter'];
  return { tpl, headingFont: f.h, bodyFont: f.b };
}

function dateFr(d?: string | null) {
  if (!d) return "";
  try { return format(parseISO(d), "EEEE d MMMM yyyy", { locale: fr }); } catch { return d; }
}

// CSS shape applied to all photos via wedding.photo_shape (square/rounded/circle/heart)
const HEART_CLIP = "path('M50 88 C 18 70, 0 48, 0 28 C 0 10, 18 0, 35 0 C 42 0, 47 4, 50 9 C 53 4, 58 0, 65 0 C 82 0, 100 10, 100 28 C 100 48, 82 70, 50 88 Z')";
function photoShapeStyle(shape?: string): React.CSSProperties {
  switch (shape) {
    case 'rounded': return { borderRadius: '1.25rem', overflow: 'hidden' };
    case 'circle':  return { borderRadius: '9999px',  overflow: 'hidden' };
    case 'heart':   return { clipPath: HEART_CLIP, WebkitClipPath: HEART_CLIP } as any;
    default:        return {};
  }
}

/** Resolve per-slot style (override) falling back on the global photo_shape */
export function slotStyle(wedding: any, slot: string): { shape?: string; animation?: string } {
  const s = (wedding.section_images || {})[slot] || {};
  return { shape: s.shape || wedding.photo_shape, animation: s.animation || undefined };
}

function animationClass(anim?: string): string {
  switch (anim) {
    case 'fade':     return 'animate-[fadeUp_1.2s_ease-out]';
    case 'kenburns': return 'animate-[kenburns_18s_ease-in-out_infinite_alternate]';
    case 'float':    return 'animate-[fadeUp_1s_ease-out] hover:-translate-y-1 transition-transform duration-700';
    case 'tilt':     return 'transition-transform duration-500 hover:rotate-2 hover:scale-[1.02]';
    case 'silk':     return 'animate-[silkReveal_1.6s_cubic-bezier(0.77,0,0.18,1)_both]';
    case 'drop':     return 'animate-[dropIn_1.1s_cubic-bezier(0.34,1.56,0.64,1)_both]';
    case 'letter':   return 'animate-[letterReveal_1.4s_cubic-bezier(0.22,1,0.36,1)_both]';
    default:         return '';
  }
}

/** Rideau d'ouverture élégant (velours/soie) qui s'écarte au chargement.
 *  La couleur s'adapte à la palette (primary) — bordeaux profond pour palette rouge, etc. */
function CurtainReveal({ color = '#1A1A1A' }: { color?: string }) {
  // Gradient soie/velours avec reflets verticaux subtils, frange dorée au bord intérieur.
  const silk = `linear-gradient(90deg, ${color} 0%, ${color}dd 18%, ${color}ee 38%, ${color}cc 55%, ${color}ee 72%, ${color} 100%)`;
  const folds = `repeating-linear-gradient(90deg, rgba(255,255,255,0.06) 0 2px, rgba(0,0,0,0.10) 2px 14px, rgba(255,255,255,0.03) 14px 22px)`;
  return (
    <div className="curtain-overlay" aria-hidden>
      <div className="curtain-panel curtain-left" style={{ backgroundImage: `${folds}, ${silk}` }}>
        <span className="curtain-edge" />
      </div>
      <div className="curtain-panel curtain-right" style={{ backgroundImage: `${folds}, ${silk}` }}>
        <span className="curtain-edge curtain-edge-right" />
      </div>
    </div>
  );
}

/** Aspect ratio per shape so the photo displays large with proper proportions */
function shapeAspect(shape?: string): string {
  switch (shape) {
    case 'circle': return '1 / 1';
    case 'heart':  return '100 / 88';
    case 'rounded': return '4 / 5';
    default: return '4 / 5';
  }
}

function HeartIcon({ color, size = 18, opacity = 1 }: { color: string; size?: number; opacity?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill={color} opacity={opacity} xmlns="http://www.w3.org/2000/svg" style={{ filter: `drop-shadow(0 2px 4px ${color}55)` }}>
      <path d="M12 21s-7.5-4.6-9.5-9.3C1 7.7 4 4 7.7 4c2 0 3.4 1.1 4.3 2.5C12.9 5.1 14.3 4 16.3 4 20 4 23 7.7 21.5 11.7 19.5 16.4 12 21 12 21z" />
    </svg>
  );
}

function BubbleDot({ color, size = 10, opacity = 0.5 }: { color: string; size?: number; opacity?: number }) {
  return (
    <span style={{
      display: 'inline-block', width: size, height: size, borderRadius: '9999px',
      background: `radial-gradient(circle at 30% 30%, #ffffffcc, ${color})`,
      opacity, boxShadow: `0 2px 6px ${color}66`,
    }} />
  );
}

/**
 * Photo affichée en grand dans la forme choisie + décorations animées (cœurs + bulles)
 * dans la couleur d'accent de la palette.
 */
function ShapedPhoto({ src, alt, shape, animation, accent, size = 'lg', decor = true }: {
  src: string; alt?: string; shape?: string; animation?: string; accent: string;
  size?: 'md' | 'lg' | 'xl'; decor?: boolean;
}) {
  const aspect = shapeAspect(shape);
  // Hearts need extra height correction since the clip removes the bottom curve
  const sizeCls = size === 'xl' ? 'w-[88vw] max-w-[480px]' : size === 'md' ? 'w-[70vw] max-w-[300px]' : 'w-[80vw] max-w-[420px]';
  const anim = animationClass(animation);
  const isFancy = shape === 'heart' || shape === 'circle';
  // Beaucoup plus de cœurs + bulles qui sortent de la photo et flottent
  const decors: any[] = [
    { top: '-4%',   left: '-10%', size: 26, delay: '0s',    dur: '5.5s', anim: 'floatUp',   kind: 'heart' },
    { top: '6%',    right: '-12%',size: 20, delay: '0.6s',  dur: '6.5s', anim: 'floatSide', kind: 'heart' },
    { top: '24%',   left: '-14%', size: 14, delay: '1.2s',  dur: '7s',   anim: 'floatSide', kind: 'heart' },
    { top: '46%',   right: '-9%', size: 18, delay: '1.8s',  dur: '6s',   anim: 'floatUp',   kind: 'heart' },
    { bottom: '-2%',left: '8%',   size: 22, delay: '2.4s',  dur: '5.8s', anim: 'floatUp',   kind: 'heart' },
    { bottom: '12%',right: '-14%',size: 16, delay: '3s',    dur: '7.2s', anim: 'floatUp',   kind: 'heart' },
    { bottom: '32%',left: '-8%',  size: 12, delay: '3.6s',  dur: '6.4s', anim: 'floatSide', kind: 'heart' },
    { top: '70%',   left: '50%',  size: 14, delay: '4.2s',  dur: '6.8s', anim: 'floatUp',   kind: 'heart' },
    // Bulles
    { top: '14%',   left: '-6%',  size: 10, delay: '0.4s',  dur: '5s',   anim: 'floatUp',   kind: 'bubble' },
    { top: '34%',   right: '-4%', size: 8,  delay: '1.6s',  dur: '6s',   anim: 'floatUp',   kind: 'bubble' },
    { bottom: '8%', left: '24%',  size: 12, delay: '2.2s',  dur: '5.4s', anim: 'floatUp',   kind: 'bubble' },
    { bottom: '40%',right: '4%',  size: 9,  delay: '3.4s',  dur: '6.2s', anim: 'floatSide', kind: 'bubble' },
    { top: '58%',   left: '10%',  size: 7,  delay: '4s',    dur: '5.8s', anim: 'floatUp',   kind: 'bubble' },
  ];
  return (
    <div className={`relative mx-auto ${sizeCls}`}>
      {decor && (
        <div className="pointer-events-none absolute -inset-12 z-10 overflow-visible">
          {decors.map((d, i) => (
            <span key={i} className="absolute" style={{
              top: d.top, left: d.left, right: d.right, bottom: d.bottom,
              animation: `${d.anim} ${d.dur} ease-in-out ${d.delay} infinite`,
            }}>
              {d.kind === 'bubble'
                ? <BubbleDot color={accent} size={d.size} opacity={0.6} />
                : <HeartIcon color={accent} size={d.size} opacity={0.9} />}
            </span>
          ))}
          {isFancy && (
            <span className="absolute inset-0 rounded-full" style={{
              background: `radial-gradient(circle at 50% 50%, ${accent}22, transparent 65%)`,
              animation: 'pulseGlow 4s ease-in-out infinite',
            }} />
          )}
        </div>
      )}
      <div className={`relative w-full ${anim}`} style={{ aspectRatio: aspect, ...photoShapeStyle(shape) }}>
        <img src={src} alt={alt || ''} className="absolute inset-0 w-full h-full object-cover" />
        {!isFancy && <div className="absolute inset-3 border pointer-events-none" style={{ borderColor: accent + '88' }} />}
        {shape === 'circle' && (
          <div className="absolute inset-0 rounded-full pointer-events-none" style={{ boxShadow: `inset 0 0 0 4px ${accent}55, 0 12px 40px ${accent}33` }} />
        )}
      </div>
    </div>
  );
}

/* Programme — Carte routière en zigzag (style "road trip") */
function ProgramRoadmap({ items, accent, headingFont, primary }: any) {
  if (!items?.length) return null;
  return (
    <div className="relative max-w-5xl mx-auto px-4">
      <svg className="absolute inset-0 w-full h-full pointer-events-none" preserveAspectRatio="none" viewBox="0 0 100 100">
        {/* path placeholder — visual zigzag drawn via inline blocks below */}
      </svg>
      <div className="space-y-0">
        {items.map((it: any, i: number) => {
          const isLeft = i % 2 === 0;
          const mapsUrl = it.address || it.location ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(it.address || it.location)}` : null;
          return (
            <div key={i} className="relative flex flex-col md:flex-row items-stretch md:items-center gap-4 md:gap-8 py-6">
              {/* Zigzag connector */}
              <div className="hidden md:block absolute left-1/2 top-0 bottom-0 -translate-x-1/2 w-0.5" style={{ background: `repeating-linear-gradient(to bottom, ${accent} 0 8px, transparent 8px 16px)` }} />
              {/* Pin */}
              <div className="hidden md:flex absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-10 w-10 h-10 rounded-full items-center justify-center text-white text-xs font-bold shadow-lg" style={{ background: primary, border: `3px solid ${accent}` }}>{i + 1}</div>

              <div className={`md:w-1/2 ${isLeft ? '' : 'md:order-2 md:pl-12'} ${isLeft ? 'md:pr-12' : ''}`}>
                {it.image_url && <img src={it.image_url} alt={it.title} className="w-full h-48 object-cover mb-3" style={{ borderRadius: 12 }} />}
              </div>
              <div className={`md:w-1/2 ${isLeft ? 'md:order-2 md:pl-12 md:text-left' : 'md:pr-12 md:text-right'}`}>
                <div className="text-xs uppercase tracking-[0.4em] mb-1" style={{ color: accent }}>Étape {i + 1}</div>
                <div style={{ fontFamily: headingFont, fontSize: 28, color: accent }}>{it.time}</div>
                <div style={{ fontFamily: headingFont, fontSize: 22 }} className="mt-1">{it.title}</div>
                {it.location && <div className="text-sm opacity-75 mt-1 flex items-center gap-1 md:justify-end" style={{ justifyContent: isLeft ? 'flex-start' : undefined }}><MapPin className="w-3.5 h-3.5" />{it.location}</div>}
                {it.description && <div className="text-sm opacity-70 mt-2 leading-relaxed">{it.description}</div>}
                {mapsUrl && <a href={mapsUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 mt-3 px-4 py-2 text-xs uppercase tracking-widest text-white hover:scale-105 transition-transform" style={{ backgroundColor: accent }}><MapPin className="w-3.5 h-3.5" />Y aller</a>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* Programme — Cartes illustrées */
function ProgramCards({ items, accent, headingFont, primary }: any) {
  if (!items?.length) return null;
  return (
    <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-6xl mx-auto px-4">
      {items.map((it: any, i: number) => {
        const mapsUrl = it.address || it.location ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(it.address || it.location)}` : null;
        return (
          <div key={i} className="bg-white/70 shadow-lg overflow-hidden border" style={{ borderColor: accent + '33' }}>
            {it.image_url && <img src={it.image_url} alt={it.title} className="w-full h-48 object-cover" />}
            <div className="p-6">
              <div className="flex items-baseline justify-between">
                <div style={{ fontFamily: headingFont, fontSize: 28, color: accent }}>{it.time}</div>
                <div className="text-[10px] uppercase tracking-widest opacity-50">#{i + 1}</div>
              </div>
              <div style={{ fontFamily: headingFont, fontSize: 22 }} className="mt-1">{it.title}</div>
              {it.location && <div className="text-sm opacity-75 flex items-center gap-1 mt-1"><MapPin className="w-3.5 h-3.5" />{it.location}</div>}
              {it.description && <div className="text-sm opacity-70 mt-2">{it.description}</div>}
              {mapsUrl && <a href={mapsUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 mt-4 px-4 py-2 text-xs uppercase tracking-widest text-white" style={{ backgroundColor: primary }}><MapPin className="w-3.5 h-3.5" />Y aller</a>}
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* Programme — Style "Cachet postal" : chaque étape est un timbre vintage */
function ProgramStamps({ items, accent, headingFont, primary }: any) {
  if (!items?.length) return null;
  return (
    <div className="grid md:grid-cols-2 gap-8 max-w-5xl mx-auto px-4">
      {items.map((it: any, i: number) => {
        const mapsUrl = it.address || it.location ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(it.address || it.location)}` : null;
        return (
          <div key={i} className="relative bg-white p-3 shadow-md transition-transform hover:-rotate-1" style={{ border: `2px dashed ${accent}` }}>
            <div className="absolute -top-3 -right-3 w-14 h-14 rounded-full text-[10px] uppercase tracking-widest flex items-center justify-center text-white shadow" style={{ background: primary, transform: 'rotate(-12deg)' }}>Étape {i+1}</div>
            {it.image_url && <div className="w-full h-44 overflow-hidden mb-3" style={{ filter: 'sepia(0.15) contrast(1.05)' }}><img src={it.image_url} alt={it.title} className="w-full h-full object-cover" /></div>}
            <div className="px-2 pb-2">
              <div style={{ fontFamily: headingFont, fontSize: 26, color: accent }}>{it.time}</div>
              <div style={{ fontFamily: headingFont, fontSize: 22 }}>{it.title}</div>
              {it.location && <div className="text-sm opacity-75 mt-1 flex items-center gap-1"><MapPin className="w-3.5 h-3.5" />{it.location}</div>}
              {it.description && <div className="text-sm opacity-70 mt-2">{it.description}</div>}
              {mapsUrl && <a href={mapsUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 mt-3 px-4 py-2 text-xs uppercase tracking-widest text-white" style={{ backgroundColor: accent }}><MapPin className="w-3.5 h-3.5" />Y aller</a>}
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* Programme — Style "Élégant" : alterné gauche/droite avec ligne dorée centrale */
function ProgramElegant({ items, accent, headingFont, primary }: any) {
  if (!items?.length) return null;
  return (
    <div className="relative max-w-4xl mx-auto px-4">
      <div className="absolute left-1/2 top-0 bottom-0 -translate-x-1/2 w-px hidden md:block" style={{ backgroundColor: accent + '88' }} />
      <div className="space-y-12">
        {items.map((it: any, i: number) => {
          const left = i % 2 === 0;
          const mapsUrl = it.address || it.location ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(it.address || it.location)}` : null;
          return (
            <div key={i} className={`relative grid md:grid-cols-2 gap-8 items-center ${left ? '' : 'md:[&>*:first-child]:order-2'}`}>
              <div className="hidden md:block absolute left-1/2 -translate-x-1/2 w-4 h-4 rounded-full border-2 z-10" style={{ background: primary, borderColor: accent }} />
              {it.image_url ? (
                <div className="w-full h-56 overflow-hidden"><img src={it.image_url} alt={it.title} className="w-full h-full object-cover" /></div>
              ) : (
                <div className="hidden md:block" />
              )}
              <div className={left ? 'md:pl-8' : 'md:pr-8 md:text-right'}>
                <div className="text-[10px] uppercase tracking-[0.4em] mb-2" style={{ color: accent }}>Moment {i+1}</div>
                <div style={{ fontFamily: headingFont, fontSize: 32, color: accent }}>{it.time}</div>
                <div style={{ fontFamily: headingFont, fontSize: 24 }} className="mt-1">{it.title}</div>
                {it.location && <div className={`text-sm opacity-75 mt-2 flex items-center gap-1 ${left ? '' : 'md:justify-end'}`}><MapPin className="w-3.5 h-3.5" />{it.location}</div>}
                {it.description && <div className="text-sm opacity-70 mt-3 leading-relaxed">{it.description}</div>}
                {mapsUrl && <a href={mapsUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 mt-4 px-4 py-2 text-xs uppercase tracking-widest text-white" style={{ backgroundColor: accent }}><MapPin className="w-3.5 h-3.5" />Y aller</a>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Shared building blocks (each template wraps them differently)     */
/* ------------------------------------------------------------------ */

function ProgramList({ items, accent, headingFont }: any) {
  if (!items?.length) return null;
  return (
    <div className="max-w-4xl mx-auto space-y-10 px-4">
      {items.map((it: any, i: number) => {
        const mapsUrl = it.address || it.location
          ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(it.address || it.location)}`
          : null;
        return (
          <div key={i} className="group">
            {it.image_url && (
              <div className="relative w-full h-56 md:h-72 overflow-hidden mb-5">
                <img src={it.image_url} alt={it.title} className="w-full h-full object-cover transition-transform duration-[6s] group-hover:scale-105" />
              </div>
            )}
            <div className="flex flex-col md:flex-row gap-4 md:gap-6 md:items-start">
              <div className="shrink-0 md:w-24 md:text-right" style={{ fontFamily: headingFont, color: accent, fontSize: 24 }}>{it.time}</div>
              <div className="flex-1 md:border-l md:pl-6" style={{ borderColor: accent }}>
                <div style={{ fontFamily: headingFont, fontSize: 22 }}>{it.title}</div>
                {it.location && (
                  <div className="text-sm opacity-75 flex items-center gap-1 mt-1">
                    <MapPin className="w-3.5 h-3.5" />{it.location}
                  </div>
                )}
                {it.address && <div className="text-xs opacity-60 mt-1">{it.address}</div>}
                {it.description && <div className="text-sm opacity-75 mt-2 leading-relaxed">{it.description}</div>}
                {mapsUrl && (
                  <a href={mapsUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 mt-3 px-4 py-2 text-xs uppercase tracking-widest text-white transition-all hover:scale-105" style={{ backgroundColor: accent }}>
                    <MapPin className="w-3.5 h-3.5" /> Y aller
                  </a>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function Accommodations({ items, accent, headingFont }: any) {
  if (!items?.length) return null;
  return (
    <div className="grid md:grid-cols-2 gap-6 max-w-4xl mx-auto">
      {items.map((a: any, i: number) => (
        <a key={i} href={a.url || "#"} target="_blank" rel="noreferrer" className="group block p-6 border transition-all hover:-translate-y-1" style={{ borderColor: accent + '55', backgroundColor: 'rgba(255,255,255,0.5)' }}>
          <div className="flex items-start justify-between mb-2">
            <Hotel className="w-5 h-5" style={{ color: accent }} />
            {a.platform && <span className="text-[10px] uppercase tracking-widest opacity-60">{a.platform}</span>}
          </div>
          <div style={{ fontFamily: headingFont, fontSize: 22 }} className="mb-1">{a.name}</div>
          {a.distance && <div className="text-xs opacity-70 mb-2">À {a.distance} du lieu</div>}
          {a.price && <div className="text-sm" style={{ color: accent }}>{a.price}</div>}
          {a.description && <div className="text-sm opacity-70 mt-2">{a.description}</div>}
          {a.url && <div className="text-xs mt-3 underline" style={{ color: accent }}>Voir l'annonce →</div>}
        </a>
      ))}
    </div>
  );
}

function AccommodationsToggle({ items, accent, headingFont, primary }: any) {
  const [open, setOpen] = useState(false);
  if (!items?.length) return null;
  return (
    <div className="max-w-4xl mx-auto mt-12 text-center">
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        className="inline-flex items-center gap-2 px-8 py-3 text-xs uppercase tracking-[0.3em] border transition-all hover:opacity-90"
        style={{ borderColor: accent, color: accent }}
      >
        <Hotel className="w-4 h-4" />
        {open ? "Masquer les hébergements" : "Voir les hébergements suggérés"}
        <ChevronDown className={`w-4 h-4 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div className="mt-10">
          <Accommodations items={items} accent={accent} headingFont={headingFont} />
        </div>
      )}
    </div>
  );
}


function InfoChips({ wedding, accent, headingFont }: any) {
  const items: any[] = [];
  if (wedding.dress_code)         items.push({ icon: Shirt,    label: "Dress code",   value: wedding.dress_code });
  if (wedding.color_palette_text || wedding.palette_image_url || (wedding.palette_colors && wedding.palette_colors.length > 0)) {
    items.push({
      icon: PaletteIcon,
      label: "Palette",
      value: wedding.color_palette_text || "Notre palette",
      colors: wedding.palette_colors || [],
      paletteImage: wedding.palette_image_url || null,
    });
  }
  if (wedding.welcome_notes)      items.push({ icon: Sparkles, label: "À savoir",     value: wedding.welcome_notes });
  if (!items.length) return null;
  return (
    <div className="grid md:grid-cols-3 gap-4 max-w-4xl mx-auto">
      {items.map((it, i) => (
        <div key={i} className="p-6 text-center" style={{ backgroundColor: 'rgba(255,255,255,0.55)', border: `1px solid ${accent}33` }}>
          <it.icon className="w-5 h-5 mx-auto mb-3" style={{ color: accent }} />
          <div className="text-[10px] uppercase tracking-widest opacity-60 mb-1">{it.label}</div>
          <div style={{ fontFamily: headingFont, fontSize: 18 }}>{it.value}</div>
          {it.paletteImage ? (
            <div className="mt-4 flex justify-center">
              <img
                src={it.paletteImage}
                alt="Palette d'inspiration"
                className="w-full max-w-[220px] aspect-square object-cover"
                style={{ border: `1px solid ${accent}55` }}
              />
            </div>
          ) : it.colors && it.colors.length > 0 && (
            <div className="flex flex-wrap justify-center gap-3 mt-3">
              {it.colors.map((c: string, j: number) => (
                <div key={j} className="flex flex-col items-center gap-1">
                  <span className="w-7 h-7 rounded-full border" style={{ backgroundColor: c, borderColor: accent + '55' }} />
                  <span className="text-[9px] uppercase tracking-wider opacity-70">{nameFromHex(c)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

function Gallery({ photos, storageBase, accent, shape }: any) {
  if (!photos?.length) return null;
  const sty = photoShapeStyle(shape);
  return (
    <div className="columns-2 md:columns-3 lg:columns-4 gap-3 max-w-6xl mx-auto px-4">
      {photos.map((p: any, i: number) => (
        <div key={p.id} className="mb-3 break-inside-avoid" style={sty}>
          <img src={storageBase(p.storage_path)} alt="" loading="lazy" className="w-full transition-all duration-700 hover:scale-[1.02]" style={{ animationDelay: `${i * 40}ms`, boxShadow: shape === 'heart' || shape === 'circle' ? undefined : `0 4px 24px ${accent}22` }} />
        </div>
      ))}
    </div>
  );
}

function Guestbook({ entries, onSubmit, name, setName, msg, setMsg, primary, accent, headingFont }: any) {
  return (
    <div className="max-w-2xl mx-auto">
      <form onSubmit={onSubmit} className="p-8 mb-10 space-y-3" style={{ backgroundColor: 'rgba(255,255,255,0.6)', border: `1px solid ${accent}33` }}>
        <input value={name} onChange={e => setName(e.target.value)} required placeholder="Votre prénom" className="w-full bg-white/60 border-0 border-b py-2 px-1 focus:outline-none" style={{ borderColor: accent }} />
        <textarea value={msg} onChange={e => setMsg(e.target.value)} required rows={4} placeholder="Un mot pour les mariés…" className="w-full bg-white/60 border-0 border-b py-2 px-1 focus:outline-none" style={{ borderColor: accent }} />
        <button className="w-full py-3 text-sm uppercase tracking-widest text-white" style={{ backgroundColor: primary }}>Envoyer mon message</button>
      </form>
      {entries?.length > 0 && (
        <div className="grid md:grid-cols-2 gap-4">
          {entries.map((g: any) => (
            <div key={g.id} className="p-6" style={{ backgroundColor: 'rgba(255,255,255,0.6)' }}>
              <p className="italic leading-relaxed mb-3 opacity-90">"{g.message}"</p>
              <div className="text-xs uppercase tracking-widest" style={{ color: accent, fontFamily: headingFont }}>{g.name}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function FloatingRsvp({ wedding, primary }: any) {
  return (
    <Link to={`/${wedding.slug}/rsvp`} className="fixed bottom-[max(1.25rem,env(safe-area-inset-bottom))] right-4 z-50 px-4 py-2.5 sm:px-6 sm:py-3 rounded-full text-xs tracking-widest uppercase text-white shadow-lg hover:opacity-90 transition-opacity" style={{ backgroundColor: primary }}>
      <Mail className="w-4 h-4 inline mr-2" /> S'inscrire
    </Link>
  );
}

function SectionTitle({ children, accent, headingFont, light = false }: any) {
  return (
    <div className="text-center mb-12">
      <h2 style={{ fontFamily: headingFont, color: light ? '#fff' : 'inherit' }} className="text-4xl md:text-5xl mb-4">{children}</h2>
      <div className="mx-auto h-px w-16" style={{ backgroundColor: accent }} />
    </div>
  );
}

function Wrap({ children, bg, dark, bodyFont }: any) {
  // Force a single body font across the public site. Inline `style={{ fontFamily }}`
  // on headings still wins (no !important here), so titles keep their template font.
  return (
    <div
      className="public-site notranslate min-h-screen"
      translate="no"
      lang="fr"
      style={{ backgroundColor: bg, color: dark ? '#F5F1E8' : '#1A1A1A', fontFamily: bodyFont }}
    >
      <style>{`.public-site, .public-site p, .public-site span, .public-site div, .public-site li, .public-site a, .public-site button, .public-site input, .public-site textarea { font-family: inherit; }`}</style>
      {children}
    </div>
  );
}

function Footer({ wedding, accent, headingFont }: any) {
  return (
    <footer className="py-12 text-center border-t" style={{ borderColor: accent + '33' }}>
      <div style={{ fontFamily: headingFont, fontSize: 22 }}>{wedding.partner1_name} & {wedding.partner2_name}</div>
      <div className="text-xs uppercase tracking-widest opacity-50 mt-2">{dateFr(wedding.wedding_date)}</div>
    </footer>
  );
}

function CtaButton({ to, primary, children }: any) {
  return (
    <Link to={to} className="inline-block mt-10 px-10 py-4 text-sm tracking-widest uppercase text-white transition-transform hover:scale-105" style={{ backgroundColor: primary }}>
      {children}
    </Link>
  );
}

/* ------------------------------------------------------------------ */
/*  HERO VARIANTS                                                     */
/* ------------------------------------------------------------------ */

function HeroCentered({ wedding, accent, headingFont, primary, countdown, bodyFont }: any) {
  const bg = wedding.hero_image_url;
  const sl = slotStyle(wedding, 'hero');
  const shape = sl.shape;
  const anim = animationClass(sl.animation);
  const fancyShape = shape === 'heart' || shape === 'circle' || shape === 'rounded';
  return (
    <section className="relative min-h-screen flex items-center justify-center overflow-hidden py-16" style={{ backgroundColor: wedding.secondary_color }}>
      <CurtainReveal color={primary} />
      {bg && !fancyShape && <img src={bg} alt="" className={`absolute inset-0 w-full h-full object-cover opacity-50 ${anim || 'animate-[kenburns_20s_ease-in-out_infinite_alternate]'}`} />}
      {bg && !fancyShape && <div className="absolute inset-0" style={{ background: `linear-gradient(180deg, ${wedding.secondary_color}cc 0%, ${wedding.secondary_color}66 40%, ${wedding.secondary_color}ee 100%)` }} />}
      <div className="relative z-10 text-center px-4 sm:px-6 max-w-full animate-[fadeUp_1s_ease-out]">
        {bg && fancyShape && (
          <div className="mx-auto mb-8 sm:mb-10">
            <ShapedPhoto src={bg} alt="" shape={shape} animation={sl.animation} accent={accent} size="lg" />
          </div>
        )}
        <div className="text-[10px] sm:text-[11px] uppercase tracking-[0.4em] sm:tracking-[0.5em] mb-5 sm:mb-8" style={{ color: accent }}>Save the Date</div>
        <h1 style={{ fontFamily: headingFont, fontSize: 'clamp(40px, 11vw, 160px)', lineHeight: 1, wordBreak: 'break-word' }}>{wedding.partner1_name}</h1>
        <div style={{ fontFamily: "inherit", color: accent }} className="text-3xl sm:text-4xl md:text-6xl my-2 sm:my-4">&</div>
        <h1 style={{ fontFamily: headingFont, fontSize: 'clamp(40px, 11vw, 160px)', lineHeight: 1, wordBreak: 'break-word' }}>{wedding.partner2_name}</h1>
        <div className="w-16 sm:w-20 h-px mx-auto my-6 sm:my-10" style={{ backgroundColor: accent }} />
        <div className="text-base sm:text-lg md:text-2xl capitalize opacity-90" style={{ fontFamily: bodyFont }}>{dateFr(wedding.wedding_date)}</div>
        {countdown.target && <div className="mt-8 sm:mt-12"><div className="text-[10px] sm:text-xs uppercase tracking-widest opacity-70 mb-3">{countdown.label}</div><Countdown date={countdown.target} /></div>}
        <CtaButton to={`/${wedding.slug}/rsvp`} primary={primary}>Confirmer ma présence</CtaButton>
      </div>
    </section>
  );
}

function HeroSplit({ wedding, accent, headingFont, primary, countdown }: any) {
  return (
    <section className="min-h-screen grid md:grid-cols-2">
      <div className="relative bg-gray-200 min-h-[50vh] md:min-h-screen overflow-hidden">
        {wedding.hero_image_url ? <img src={wedding.hero_image_url} alt="" className="absolute inset-0 w-full h-full object-cover transition-transform duration-[10s] hover:scale-110" />
        : <div className="absolute inset-0" style={{ background: `linear-gradient(135deg, ${primary}, ${accent})` }} />}
      </div>
      <div className="flex items-center justify-center p-10 animate-[fadeUp_0.8s_ease-out]" style={{ backgroundColor: wedding.secondary_color }}>
        <div className="text-center max-w-md">
          <div className="text-[11px] uppercase tracking-[0.5em] mb-6" style={{ color: accent }}>Notre mariage</div>
          <h1 style={{ fontFamily: headingFont }} className="text-5xl md:text-7xl leading-tight">{wedding.partner1_name}<br /><span style={{ color: accent, fontFamily: "inherit" }}>&</span><br />{wedding.partner2_name}</h1>
          <div className="w-16 h-px mx-auto my-8" style={{ backgroundColor: accent }} />
          <div className="text-lg capitalize">{dateFr(wedding.wedding_date)}</div>
          {countdown.target && <div className="mt-8"><Countdown date={countdown.target} /></div>}
          <CtaButton to={`/${wedding.slug}/rsvp`} primary={primary}>RSVP</CtaButton>
        </div>
      </div>
    </section>
  );
}

function HeroFullPhoto({ wedding, accent, headingFont, primary, countdown }: any) {
  return (
    <section className="relative min-h-screen flex items-end overflow-hidden bg-black">
      <CurtainReveal color={primary} />
      {wedding.hero_image_url
        ? <FitPhoto src={wedding.hero_image_url} imgClassName="animate-[kenburns_25s_ease-in-out_infinite_alternate]" />
        : <div className="absolute inset-0" style={{ background: `linear-gradient(135deg, ${primary}, #000)` }} />}
      <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent" />
      <div className="relative z-10 text-white p-10 md:p-20 max-w-4xl animate-[fadeUp_1.2s_ease-out]">
        <div className="text-[11px] uppercase tracking-[0.5em] mb-4" style={{ color: accent }}>Save the Date</div>
        <h1 style={{ fontFamily: headingFont, fontSize: 'clamp(48px, 10vw, 140px)', lineHeight: 0.95 }}>
          {wedding.partner1_name} <span style={{ color: accent, fontFamily: "inherit" }}>&</span> {wedding.partner2_name}
        </h1>
        <div className="text-lg capitalize mt-6 opacity-90">{dateFr(wedding.wedding_date)} · {wedding.ceremony_location}</div>
        {countdown.target && <div className="mt-8"><Countdown date={countdown.target} /></div>}
        <CtaButton to={`/${wedding.slug}/rsvp`} primary={primary}>Confirmer ma présence</CtaButton>
      </div>
    </section>
  );
}

function HeroMagazine({ wedding, accent, headingFont, primary, countdown, bodyFont }: any) {
  return (
    <section className="min-h-screen p-6 md:p-12 grid md:grid-cols-12 gap-6" style={{ backgroundColor: wedding.secondary_color }}>
      <div className="md:col-span-7 relative overflow-hidden">
        {wedding.hero_image_url
          ? <img src={wedding.hero_image_url} alt="" className="w-full h-full object-cover min-h-[60vh]" />
          : <div className="w-full h-full min-h-[60vh]" style={{ background: `linear-gradient(135deg, ${primary}55, ${accent}55)` }} />}
      </div>
      <div className="md:col-span-5 flex flex-col justify-between py-6">
        <div className="text-[10px] uppercase tracking-[0.6em]" style={{ color: accent }}>Vol. 01 · {new Date(wedding.wedding_date || Date.now()).getFullYear()}</div>
        <div>
          <div className="text-[11px] uppercase tracking-[0.5em] mb-3 opacity-60">L'union de</div>
          <h1 style={{ fontFamily: headingFont, fontSize: 'clamp(40px, 8vw, 100px)', lineHeight: 0.95 }}>{wedding.partner1_name}<br /><em style={{ color: accent }}>&</em><br />{wedding.partner2_name}</h1>
          <div className="mt-6 capitalize" style={{ fontFamily: bodyFont }}>{dateFr(wedding.wedding_date)}</div>
        </div>
        <div>
          {countdown.target && <Countdown date={countdown.target} />}
          <CtaButton to={`/${wedding.slug}/rsvp`} primary={primary}>Répondre à l'invitation</CtaButton>
        </div>
      </div>
    </section>
  );
}

function HeroParallax({ wedding, accent, headingFont, primary, countdown }: any) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const onScroll = () => { if (ref.current) ref.current.style.transform = `translateY(${window.scrollY * 0.4}px)`; };
    window.addEventListener('scroll', onScroll); return () => window.removeEventListener('scroll', onScroll);
  }, []);
  return (
    <section className="relative min-h-screen flex items-center justify-center overflow-hidden bg-black">
      <div ref={ref} className="absolute inset-0">
        {wedding.hero_image_url
          ? <img src={wedding.hero_image_url} alt="" className="w-full h-[120%] object-cover" />
          : <div className="w-full h-[120%]" style={{ background: `radial-gradient(at 50% 30%, ${primary}, #000)` }} />}
      </div>
      <div className="absolute inset-0 bg-black/50" />
      <div className="relative z-10 text-center text-white px-6">
        <div className="text-[11px] uppercase tracking-[0.5em] mb-6" style={{ color: accent }}>Notre élopement</div>
        <h1 style={{ fontFamily: headingFont, fontSize: 'clamp(48px, 12vw, 160px)', lineHeight: 1 }}>{wedding.partner1_name}<br /><span style={{ color: accent, fontFamily: "inherit" }}>&</span><br />{wedding.partner2_name}</h1>
        <div className="text-lg capitalize mt-8 opacity-80">{dateFr(wedding.wedding_date)}</div>
        {countdown.target && <div className="mt-8"><Countdown date={countdown.target} /></div>}
        <CtaButton to={`/${wedding.slug}/rsvp`} primary={primary}>RSVP</CtaButton>
      </div>
    </section>
  );
}

function HeroMonogram({ wedding, accent, headingFont, primary, countdown }: any) {
  const i1 = (wedding.partner1_name || '?')[0]; const i2 = (wedding.partner2_name || '?')[0];
  return (
    <section className="relative min-h-screen flex items-center justify-center overflow-hidden" style={{ backgroundColor: '#0A0A0A' }}>
      <div className="absolute inset-0 opacity-10" style={{ backgroundImage: `repeating-linear-gradient(45deg, ${accent} 0 1px, transparent 1px 40px), repeating-linear-gradient(-45deg, ${accent} 0 1px, transparent 1px 40px)` }} />
      <div className="relative text-center text-white px-6 animate-[scaleIn_1s_ease-out]">
        <div className="text-[11px] uppercase tracking-[0.6em] mb-8" style={{ color: accent }}>Une soirée Art Déco</div>
        <div className="relative inline-block">
          <div style={{ fontFamily: "inherit", color: accent, fontSize: 'clamp(120px, 30vw, 360px)', lineHeight: 0.9 }}>{i1}<span className="opacity-60">&</span>{i2}</div>
          <div className="absolute inset-0 border-2 -m-8" style={{ borderColor: accent }} />
        </div>
        <div className="mt-12" style={{ fontFamily: headingFont, fontSize: 28 }}>{wedding.partner1_name} & {wedding.partner2_name}</div>
        <div className="text-sm uppercase tracking-[0.4em] mt-3 opacity-70">{dateFr(wedding.wedding_date)}</div>
        {countdown.target && <div className="mt-8"><Countdown date={countdown.target} /></div>}
        <CtaButton to={`/${wedding.slug}/rsvp`} primary={primary}>Répondre</CtaButton>
      </div>
    </section>
  );
}

function HeroMinimal({ wedding, accent, headingFont, primary, countdown }: any) {
  return (
    <section className="min-h-screen flex flex-col items-center justify-center p-10 bg-white">
      <div className="text-[10px] uppercase tracking-[0.6em] opacity-50 mb-12">{dateFr(wedding.wedding_date)}</div>
      <h1 style={{ fontFamily: headingFont, fontSize: 'clamp(40px, 8vw, 110px)', lineHeight: 1 }} className="text-center font-light">{wedding.partner1_name}<br /><span className="opacity-30 italic" style={{ color: accent }}>and</span><br />{wedding.partner2_name}</h1>
      <div className="w-24 h-px my-12" style={{ backgroundColor: accent }} />
      <div className="text-sm uppercase tracking-[0.4em] opacity-60">{wedding.ceremony_location}</div>
      {countdown.target && <div className="mt-12"><Countdown date={countdown.target} /></div>}
      <CtaButton to={`/${wedding.slug}/rsvp`} primary={primary}>RSVP</CtaButton>
    </section>
  );
}

function HeroCard({ wedding, accent, headingFont, primary, countdown }: any) {
  return (
    <section className="min-h-screen flex items-center justify-center p-6" style={{ background: `linear-gradient(135deg, ${wedding.secondary_color}, #fff)` }}>
      <div className="relative max-w-3xl w-full bg-white p-12 md:p-20 text-center shadow-2xl border" style={{ borderColor: accent + '55' }}>
        <div className="absolute inset-3 border" style={{ borderColor: accent + '33' }} />
        <div className="relative">
          <Heart className="w-7 h-7 mx-auto mb-6" style={{ color: accent }} />
          <div className="text-[11px] uppercase tracking-[0.5em] mb-6" style={{ color: accent }}>Vous êtes invité·e</div>
          <h1 style={{ fontFamily: headingFont, fontSize: 'clamp(40px, 8vw, 80px)', lineHeight: 1.05 }}>{wedding.partner1_name} <span style={{ color: accent, fontFamily: "inherit" }}>&</span> {wedding.partner2_name}</h1>
          <div className="my-6 capitalize">{dateFr(wedding.wedding_date)}</div>
          {wedding.ceremony_location && <div className="text-sm opacity-70">{wedding.ceremony_location}</div>}
          {countdown.target && <div className="mt-6"><Countdown date={countdown.target} /></div>}
          <CtaButton to={`/${wedding.slug}/rsvp`} primary={primary}>Confirmer ma présence</CtaButton>
        </div>
      </div>
    </section>
  );
}

function HeroBigType({ wedding, accent, headingFont, primary, countdown }: any) {
  return (
    <section className="min-h-screen flex flex-col justify-between p-6 md:p-10" style={{ backgroundColor: '#1A1A1A', color: '#fff' }}>
      <div className="flex justify-between text-[10px] uppercase tracking-[0.5em] opacity-60">
        <span>Noces de Cana / 01</span><span>{dateFr(wedding.wedding_date)}</span>
      </div>
      <div className="flex-1 flex items-center">
        <h1 style={{ fontFamily: headingFont, fontSize: 'clamp(60px, 18vw, 280px)', lineHeight: 0.85, letterSpacing: '-0.04em' }} className="font-light">
          {wedding.partner1_name}<br /><span style={{ color: accent }}>&</span><br />{wedding.partner2_name}
        </h1>
      </div>
      <div className="grid md:grid-cols-3 gap-6 items-end">
        <div><div className="text-[10px] uppercase tracking-[0.4em] opacity-60 mb-2">Lieu</div><div>{wedding.ceremony_location || '—'}</div></div>
        <div className="md:text-center">{countdown.target && <Countdown date={countdown.target} />}</div>
        <div className="md:text-right"><CtaButton to={`/${wedding.slug}/rsvp`} primary={primary}>RSVP</CtaButton></div>
      </div>
    </section>
  );
}

function HeroFilm({ wedding, accent, headingFont, primary, countdown }: any) {
  return (
    <section className="relative min-h-screen overflow-hidden flex items-center justify-center" style={{ backgroundColor: wedding.secondary_color }}>
      {wedding.hero_image_url && <img src={wedding.hero_image_url} alt="" className="absolute inset-0 w-full h-full object-cover" />}
      <div className="absolute inset-0" style={{ background: `linear-gradient(180deg, transparent 0%, ${wedding.secondary_color}cc 70%, ${wedding.secondary_color} 100%)` }} />
      {/* film borders */}
      <div className="absolute top-0 left-0 right-0 h-10 bg-black flex items-center justify-around">{Array.from({length: 20}).map((_,i)=><div key={i} className="w-3 h-4 bg-white/10" />)}</div>
      <div className="absolute bottom-0 left-0 right-0 h-10 bg-black flex items-center justify-around">{Array.from({length: 20}).map((_,i)=><div key={i} className="w-3 h-4 bg-white/10" />)}</div>
      <div className="relative z-10 text-center px-6">
        <div className="text-[10px] uppercase tracking-[0.6em] mb-6" style={{ color: accent }}>Une histoire d'amour</div>
        <h1 style={{ fontFamily: headingFont, fontSize: 'clamp(48px, 12vw, 140px)', lineHeight: 1 }}>{wedding.partner1_name}<br /><span style={{ color: accent, fontFamily: "inherit" }}>&</span><br />{wedding.partner2_name}</h1>
        <div className="mt-8 capitalize">{dateFr(wedding.wedding_date)}</div>
        {countdown.target && <div className="mt-6"><Countdown date={countdown.target} /></div>}
        <CtaButton to={`/${wedding.slug}/rsvp`} primary={primary}>Confirmer ma présence</CtaButton>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/*  CREATIVE HEROES — illustrations, cards, motifs                    */
/* ------------------------------------------------------------------ */

function BotanicalCorner({ accent, flip = false }: any) {
  return (
    <svg viewBox="0 0 200 200" className={`absolute w-40 md:w-56 h-40 md:h-56 pointer-events-none ${flip ? 'rotate-180' : ''}`} style={{ color: accent }}>
      <g fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round">
        <path d="M10 190 Q 60 140 80 80 Q 95 30 140 20" />
        <path d="M40 175 Q 70 160 80 140" />
        <path d="M55 160 Q 80 150 95 130" />
        <path d="M70 140 Q 95 130 110 105" />
        <path d="M90 110 Q 115 100 130 75" />
        <ellipse cx="80" cy="80" rx="6" ry="14" transform="rotate(-30 80 80)" fill="currentColor" opacity=".55" />
        <ellipse cx="100" cy="55" rx="5" ry="12" transform="rotate(-20 100 55)" fill="currentColor" opacity=".55" />
        <ellipse cx="125" cy="35" rx="4" ry="10" transform="rotate(-15 125 35)" fill="currentColor" opacity=".55" />
        <circle cx="140" cy="22" r="6" fill="currentColor" opacity=".7" />
        <circle cx="135" cy="38" r="4" fill="currentColor" opacity=".5" />
      </g>
    </svg>
  );
}

function HeroBotanical({ wedding, accent, headingFont, primary, countdown, bodyFont }: any) {
  return (
    <section className="relative min-h-screen flex items-center justify-center overflow-hidden px-6 py-20" style={{ backgroundColor: wedding.secondary_color || '#F4EFE3' }}>
      <BotanicalCorner accent={accent} />
      <div className="absolute top-0 right-0"><BotanicalCorner accent={accent} flip /></div>
      <div className="absolute bottom-0 left-0 rotate-180"><BotanicalCorner accent={accent} /></div>
      <div className="absolute bottom-0 right-0 rotate-180"><BotanicalCorner accent={accent} flip /></div>
      <div className="relative z-10 text-center max-w-2xl">
        <div className="text-[11px] uppercase tracking-[0.5em] mb-6" style={{ color: accent }}>Save the date · {new Date(wedding.wedding_date || Date.now()).getFullYear()}</div>
        <h1 style={{ fontFamily: headingFont, fontSize: 'clamp(46px, 10vw, 120px)', lineHeight: 1, color: primary }}>{wedding.partner1_name}</h1>
        <div style={{ fontFamily: "inherit", color: accent }} className="text-5xl my-3">&</div>
        <h1 style={{ fontFamily: headingFont, fontSize: 'clamp(46px, 10vw, 120px)', lineHeight: 1, color: primary }}>{wedding.partner2_name}</h1>
        <div className="flex items-center justify-center gap-3 mt-8" style={{ color: accent }}>
          <div className="h-px w-10" style={{ backgroundColor: accent }} />
          <Sparkles className="w-4 h-4" />
          <div className="h-px w-10" style={{ backgroundColor: accent }} />
        </div>
        <div className="text-base capitalize mt-6 opacity-80" style={{ fontFamily: bodyFont }}>{dateFr(wedding.wedding_date)}</div>
        {countdown.target && <div className="mt-8"><Countdown date={countdown.target} /></div>}
        <CtaButton to={`/${wedding.slug}/rsvp`} primary={primary}>Confirmer ma présence</CtaButton>
      </div>
    </section>
  );
}

function HeroArch({ wedding, accent, headingFont, primary, countdown, bodyFont }: any) {
  return (
    <section className="relative min-h-screen flex items-center justify-center overflow-hidden px-4 sm:px-6 py-10 sm:py-16" style={{ backgroundColor: wedding.secondary_color || '#F2E5D0' }}>
      <div className="relative w-full max-w-[320px] sm:max-w-md md:max-w-lg mx-auto">
        {/* Arch */}
        <div className="relative mx-auto" style={{ width: '100%', aspectRatio: '3/4' }}>
          <div className="absolute inset-0 overflow-hidden" style={{ borderTopLeftRadius: '50% 30%', borderTopRightRadius: '50% 30%', backgroundColor: primary }}>
            {wedding.hero_image_url
              ? <img src={wedding.hero_image_url} alt="" className="w-full h-full object-cover animate-[kenburns_22s_ease-in-out_infinite_alternate]" />
              : <div className="w-full h-full" style={{ background: `linear-gradient(180deg, ${primary}, ${accent})` }} />}
          </div>
          <div className="absolute inset-0 pointer-events-none hidden sm:block" style={{ borderTopLeftRadius: '50% 30%', borderTopRightRadius: '50% 30%', border: `2px solid ${accent}`, transform: 'translate(8px, 8px)' }} />
        </div>
        <div className="text-center mt-6 sm:mt-10">
          <div className="text-[10px] sm:text-[11px] uppercase tracking-[0.4em] sm:tracking-[0.5em] mb-3 sm:mb-4" style={{ color: accent }}>Vous êtes invité·e</div>
          <h1 style={{ fontFamily: headingFont, fontSize: 'clamp(28px, 7vw, 78px)', lineHeight: 1.05, color: primary }}>
            {wedding.partner1_name} <span style={{ fontFamily: "inherit", color: accent }}>&</span> {wedding.partner2_name}
          </h1>
          <div className="capitalize mt-3 sm:mt-4 text-sm sm:text-base" style={{ fontFamily: bodyFont }}>{dateFr(wedding.wedding_date)}</div>
          {countdown.target && <div className="mt-4 sm:mt-6"><Countdown date={countdown.target} /></div>}
          <CtaButton to={`/${wedding.slug}/rsvp`} primary={primary}>Répondre</CtaButton>
        </div>
      </div>
    </section>
  );
}

function HeroPolaroid({ wedding, accent, headingFont, primary, countdown }: any) {
  const imgs = [wedding.hero_image_url, wedding.story_image_url, wedding.couple_image_url, wedding.ceremony_image_url].filter(Boolean);
  const rotations = ['-rotate-6', 'rotate-3', '-rotate-2', 'rotate-6'];
  return (
    <section className="relative min-h-screen overflow-hidden px-6 py-20 flex flex-col items-center justify-center" style={{ backgroundColor: wedding.secondary_color || '#FFF9F1', backgroundImage: `radial-gradient(${accent}11 1px, transparent 1px)`, backgroundSize: '18px 18px' }}>
      <div className="text-center mb-10">
        <div className="text-[11px] uppercase tracking-[0.5em] mb-4" style={{ color: accent }}>Notre album</div>
        <h1 style={{ fontFamily: headingFont, fontSize: 'clamp(44px, 9vw, 96px)', lineHeight: 1, color: primary }}>{wedding.partner1_name} <span style={{ fontFamily: "inherit", color: accent }}>&</span> {wedding.partner2_name}</h1>
        <div className="capitalize mt-3 opacity-80">{dateFr(wedding.wedding_date)}</div>
      </div>
      <div className="relative flex flex-wrap justify-center gap-6 max-w-3xl">
        {(imgs.length ? imgs : [null, null, null]).slice(0, 4).map((src: string | null, i: number) => (
          <div key={i} className={`bg-white p-3 pb-12 shadow-xl ${rotations[i % rotations.length]} transition-transform hover:rotate-0 hover:scale-105`} style={{ width: 180 }}>
            <div className="relative w-full" style={{ aspectRatio: '1/1' }}>
              {src ? <img src={src} alt="" className="w-full h-full object-cover" />
                : <div className="w-full h-full flex items-center justify-center text-xs opacity-50" style={{ backgroundColor: accent + '22' }}>photo</div>}
              {/* washi tape */}
              <div className="absolute -top-3 left-4 w-16 h-5 opacity-80" style={{ backgroundColor: accent + 'cc', transform: 'rotate(-8deg)' }} />
            </div>
            <div className="text-center text-xs mt-2 opacity-70" style={{ fontFamily: "inherit" }}>♡</div>
          </div>
        ))}
      </div>
      {countdown.target && <div className="mt-10"><Countdown date={countdown.target} /></div>}
      <CtaButton to={`/${wedding.slug}/rsvp`} primary={primary}>Confirmer ma présence</CtaButton>
    </section>
  );
}

function HeroWaxSeal({ wedding, accent, headingFont, primary, countdown, bodyFont }: any) {
  const i1 = (wedding.partner1_name || '?')[0]; const i2 = (wedding.partner2_name || '?')[0];
  return (
    <section className="relative min-h-screen flex items-center justify-center overflow-hidden px-6 py-16" style={{ backgroundColor: wedding.secondary_color || '#F3E7D3' }}>
      {/* paper texture */}
      <div className="absolute inset-0 opacity-[0.06]" style={{ backgroundImage: `repeating-linear-gradient(0deg, ${primary} 0 1px, transparent 1px 4px), repeating-linear-gradient(90deg, ${primary} 0 1px, transparent 1px 4px)` }} />
      <div className="relative max-w-2xl w-full bg-white/70 backdrop-blur-sm p-12 md:p-16 text-center shadow-elegant" style={{ border: `1px solid ${accent}55` }}>
        <div className="absolute inset-3 pointer-events-none" style={{ border: `1px solid ${accent}55` }} />
        {/* Wax seal */}
        <div className="relative mx-auto mb-8" style={{ width: 110, height: 110 }}>
          <div className="absolute inset-0 rounded-full shadow-lg" style={{ background: `radial-gradient(circle at 30% 30%, ${primary}ee, ${primary} 60%, #3a0e16 100%)` }} />
          <div className="absolute inset-2 rounded-full" style={{ border: `2px dashed ${accent}aa` }} />
          <div className="absolute inset-0 flex items-center justify-center" style={{ fontFamily: "inherit", color: accent, fontSize: 38, lineHeight: 1 }}>
            {i1}<span className="opacity-70 mx-0.5">&</span>{i2}
          </div>
        </div>
        <div className="text-[11px] uppercase tracking-[0.5em] mb-4" style={{ color: accent }}>L'invitation</div>
        <h1 style={{ fontFamily: headingFont, fontSize: 'clamp(38px, 7vw, 72px)', lineHeight: 1.1, color: primary }}>
          {wedding.partner1_name} <span style={{ fontFamily: "inherit", color: accent }}>&</span> {wedding.partner2_name}
        </h1>
        <div className="my-5 capitalize" style={{ fontFamily: bodyFont }}>{dateFr(wedding.wedding_date)}</div>
        {wedding.ceremony_location && <div className="text-sm opacity-70">{wedding.ceremony_location}</div>}
        {countdown.target && <div className="mt-6"><Countdown date={countdown.target} /></div>}
        <CtaButton to={`/${wedding.slug}/rsvp`} primary={primary}>Confirmer ma présence</CtaButton>
      </div>
    </section>
  );
}

function HeroBoho({ wedding, accent, headingFont, primary, countdown, bodyFont }: any) {
  return (
    <section className="relative min-h-screen flex items-center justify-center overflow-hidden px-6 py-20" style={{ background: `linear-gradient(180deg, ${wedding.secondary_color || '#F5E6D3'}, #fff8ec)` }}>
      {/* sun arch */}
      <svg className="absolute top-10 left-1/2 -translate-x-1/2 w-72 md:w-[420px] opacity-30" viewBox="0 0 200 100" style={{ color: accent }}>
        <g fill="none" stroke="currentColor" strokeWidth="1">
          {Array.from({ length: 12 }).map((_, i) => (
            <line key={i} x1="100" y1="100" x2={100 + 90 * Math.cos(Math.PI - (i / 11) * Math.PI)} y2={100 - 90 * Math.sin((i / 11) * Math.PI)} />
          ))}
          <path d="M10 100 A 90 90 0 0 1 190 100" />
        </g>
      </svg>
      {/* tassels */}
      <div className="absolute top-0 left-0 right-0 flex justify-around px-8 pt-2">
        {Array.from({ length: 9 }).map((_, i) => (
          <div key={i} className="flex flex-col items-center" style={{ color: accent }}>
            <div className="w-2 h-2 rounded-full" style={{ backgroundColor: accent }} />
            <div className="w-px h-6" style={{ backgroundColor: accent }} />
            <div className="w-3 h-6" style={{ background: `linear-gradient(180deg, ${accent}, transparent)` }} />
          </div>
        ))}
      </div>
      <div className="relative z-10 text-center max-w-xl mt-16">
        <div className="text-[11px] uppercase tracking-[0.5em] mb-6" style={{ color: accent }}>Sous le soleil ☼</div>
        <h1 style={{ fontFamily: headingFont, fontSize: 'clamp(44px, 10vw, 110px)', lineHeight: 1, color: primary }}>{wedding.partner1_name}</h1>
        <div style={{ fontFamily: "inherit", color: accent }} className="text-5xl my-2">&</div>
        <h1 style={{ fontFamily: headingFont, fontSize: 'clamp(44px, 10vw, 110px)', lineHeight: 1, color: primary }}>{wedding.partner2_name}</h1>
        <div className="capitalize mt-6" style={{ fontFamily: bodyFont }}>{dateFr(wedding.wedding_date)}</div>
        {countdown.target && <div className="mt-8"><Countdown date={countdown.target} /></div>}
        <CtaButton to={`/${wedding.slug}/rsvp`} primary={primary}>Confirmer ma présence</CtaButton>
      </div>
    </section>
  );
}

function HeroStamp({ wedding, accent, headingFont, primary, countdown, bodyFont }: any) {
  return (
    <section className="relative min-h-screen flex items-center justify-center overflow-hidden px-6 py-16" style={{ backgroundColor: wedding.secondary_color || '#F5EFE0', backgroundImage: 'repeating-linear-gradient(45deg, transparent 0 12px, rgba(31,58,95,0.06) 12px 14px, transparent 14px 26px, rgba(185,28,28,0.06) 26px 28px)' }}>
      <div className="relative max-w-xl w-full">
        {/* Postage stamp card */}
        <div className="relative bg-white p-2 shadow-2xl" style={{
          backgroundImage: `radial-gradient(circle at 6px 6px, transparent 4px, white 4.5px)`,
          backgroundSize: '12px 12px',
          backgroundPosition: '-6px -6px',
        }}>
          <div className="relative p-8 md:p-12 text-center" style={{ border: `2px solid ${primary}` }}>
            <div className="absolute -top-1 -right-1 px-3 py-1 text-[10px] uppercase tracking-widest text-white" style={{ backgroundColor: accent, transform: 'rotate(8deg)' }}>Par avion</div>
            <div className="text-[10px] uppercase tracking-[0.5em] mb-2" style={{ color: accent }}>Postal · Express</div>
            <div className="text-[10px] uppercase tracking-[0.5em] mb-6" style={{ color: primary }}>Save the date</div>
            <h1 style={{ fontFamily: headingFont, fontSize: 'clamp(38px, 8vw, 70px)', lineHeight: 1.05, color: primary }}>
              {wedding.partner1_name}<br /><span style={{ fontFamily: "inherit", color: accent }}>&</span><br />{wedding.partner2_name}
            </h1>
            {/* Postmark */}
            <div className="absolute top-4 left-4 w-20 h-20 rounded-full flex items-center justify-center text-[9px] text-center leading-tight" style={{ border: `1.5px solid ${accent}`, color: accent, transform: 'rotate(-12deg)', opacity: 0.85 }}>
              <div>
                <div className="uppercase tracking-widest">{wedding.ceremony_location?.split(',')[0]?.slice(0, 10) || 'Wedding'}</div>
                <div className="my-0.5 h-px w-full" style={{ backgroundColor: accent }} />
                <div>{wedding.wedding_date ? format(parseISO(wedding.wedding_date), "dd · MM · yy") : ''}</div>
              </div>
            </div>
            <div className="capitalize mt-6" style={{ fontFamily: bodyFont }}>{dateFr(wedding.wedding_date)}</div>
            {wedding.ceremony_location && <div className="text-sm opacity-70 mt-1">{wedding.ceremony_location}</div>}
            {countdown.target && <div className="mt-6"><Countdown date={countdown.target} /></div>}
            <CtaButton to={`/${wedding.slug}/rsvp`} primary={primary}>Répondre</CtaButton>
          </div>
        </div>
      </div>
    </section>
  );
}

function HeroMosaic({ wedding, accent, headingFont, primary, countdown, bodyFont }: any) {
  return (
    <section className="relative min-h-screen overflow-hidden" style={{ backgroundColor: wedding.secondary_color || '#F5E9D0' }}>
      {/* Mosaic pattern */}
      <div className="absolute inset-0 opacity-25" style={{
        backgroundImage: `
          radial-gradient(circle at 25% 25%, ${primary} 12%, transparent 13%),
          radial-gradient(circle at 75% 75%, ${primary} 12%, transparent 13%),
          radial-gradient(circle at 75% 25%, ${accent} 10%, transparent 11%),
          radial-gradient(circle at 25% 75%, ${accent} 10%, transparent 11%),
          linear-gradient(45deg, transparent 48%, ${primary} 48% 52%, transparent 52%),
          linear-gradient(-45deg, transparent 48%, ${accent} 48% 52%, transparent 52%)
        `,
        backgroundSize: '80px 80px',
      }} />
      <div className="relative min-h-screen flex items-center justify-center p-6">
        <div className="relative bg-white/85 backdrop-blur-sm p-12 md:p-16 max-w-2xl text-center" style={{ borderRadius: '50% 50% 50% 50% / 12% 12% 12% 12%', border: `2px solid ${primary}` }}>
          <div className="text-[11px] uppercase tracking-[0.5em] mb-4" style={{ color: accent }}>زفاف · Notre union</div>
          <h1 style={{ fontFamily: headingFont, fontSize: 'clamp(40px, 9vw, 86px)', lineHeight: 1, color: primary }}>
            {wedding.partner1_name}<br /><span style={{ fontFamily: "inherit", color: accent }}>&</span><br />{wedding.partner2_name}
          </h1>
          <div className="capitalize mt-5" style={{ fontFamily: bodyFont }}>{dateFr(wedding.wedding_date)}</div>
          {countdown.target && <div className="mt-6"><Countdown date={countdown.target} /></div>}
          <CtaButton to={`/${wedding.slug}/rsvp`} primary={primary}>Confirmer ma présence</CtaButton>
        </div>
      </div>
    </section>
  );
}

function HeroWatercolor({ wedding, accent, headingFont, primary, countdown, bodyFont }: any) {
  return (
    <section className="relative min-h-screen flex items-center justify-center overflow-hidden px-6 py-20" style={{ backgroundColor: wedding.secondary_color || '#FCF1ED' }}>
      {/* Watercolor splashes */}
      <div className="absolute -top-20 -left-20 w-[420px] h-[420px] rounded-full blur-3xl opacity-40" style={{ background: `radial-gradient(circle, ${primary}, transparent 70%)` }} />
      <div className="absolute -bottom-32 -right-20 w-[480px] h-[480px] rounded-full blur-3xl opacity-30" style={{ background: `radial-gradient(circle, ${accent}, transparent 70%)` }} />
      <div className="absolute top-1/3 right-10 w-72 h-72 rounded-full blur-2xl opacity-25" style={{ background: `radial-gradient(circle, ${primary}66, transparent 70%)` }} />
      {/* Floral SVG */}
      <svg viewBox="0 0 200 200" className="absolute top-10 right-10 w-32 md:w-48 opacity-60" style={{ color: primary }}>
        <g fill="currentColor">
          <circle cx="100" cy="100" r="14" opacity=".7" />
          {Array.from({ length: 6 }).map((_, i) => {
            const a = (i / 6) * Math.PI * 2;
            return <ellipse key={i} cx={100 + 28 * Math.cos(a)} cy={100 + 28 * Math.sin(a)} rx="22" ry="14" transform={`rotate(${(a * 180) / Math.PI} ${100 + 28 * Math.cos(a)} ${100 + 28 * Math.sin(a)})`} opacity=".55" />;
          })}
        </g>
      </svg>
      <div className="relative z-10 text-center max-w-xl">
        <div className="text-[11px] uppercase tracking-[0.5em] mb-6" style={{ color: accent }}>Aquarelle d'amour</div>
        <h1 style={{ fontFamily: headingFont, fontSize: 'clamp(46px, 10vw, 110px)', lineHeight: 1, color: primary }}>{wedding.partner1_name}</h1>
        <div style={{ fontFamily: "inherit", color: accent }} className="text-5xl my-3 italic">&</div>
        <h1 style={{ fontFamily: headingFont, fontSize: 'clamp(46px, 10vw, 110px)', lineHeight: 1, color: primary }}>{wedding.partner2_name}</h1>
        <div className="capitalize mt-6" style={{ fontFamily: bodyFont }}>{dateFr(wedding.wedding_date)}</div>
        {countdown.target && <div className="mt-8"><Countdown date={countdown.target} /></div>}
        <CtaButton to={`/${wedding.slug}/rsvp`} primary={primary}>Confirmer ma présence</CtaButton>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/*  PREMIUM HERO VARIANTS (haute couture, photo plein écran soignée)  */
/* ------------------------------------------------------------------ */

function HeroEditorial({ wedding, accent, headingFont, primary, countdown, bodyFont }: any) {
  // Magazine éditorial : photo grande à gauche, typographie ultra fine à droite,
  // espace généreux, lettres capitales espacées, animation reveal douce.
  const bg = wedding.hero_image_url;
  return (
    <section className="min-h-screen grid md:grid-cols-12 gap-0" style={{ backgroundColor: '#FFFFFF' }}>
      <div className="md:col-span-7 relative overflow-hidden bg-neutral-100 min-h-[60vh] md:min-h-screen">
        {bg
          ? <img src={bg} alt="" className="absolute inset-0 w-full h-full object-cover animate-[fadeUp_1.6s_ease-out]" />
          : <div className="absolute inset-0" style={{ background: `linear-gradient(160deg, ${primary}22, ${accent}22)` }} />}
        <div className="absolute top-6 left-6 text-[10px] uppercase tracking-[0.6em]" style={{ color: '#fff', mixBlendMode: 'difference' }}>
          N° 01 · {new Date(wedding.wedding_date || Date.now()).getFullYear()}
        </div>
        <div className="absolute bottom-6 right-6 text-[10px] uppercase tracking-[0.6em]" style={{ color: '#fff', mixBlendMode: 'difference' }}>
          The Wedding Edition
        </div>
      </div>
      <div className="md:col-span-5 flex flex-col justify-between px-8 sm:px-12 py-12 md:py-16 animate-[fadeUp_1.2s_ease-out]">
        <div className="text-[10px] uppercase tracking-[0.6em]" style={{ color: accent }}>Save the Date</div>
        <div>
          <div className="text-[11px] uppercase tracking-[0.5em] mb-6 opacity-50" style={{ color: primary }}>L'union de</div>
          <h1 style={{ fontFamily: headingFont, color: primary, fontSize: 'clamp(40px, 7vw, 96px)', lineHeight: 0.95, letterSpacing: '-0.01em' }}>
            {wedding.partner1_name}
          </h1>
          <div style={{ fontFamily: "inherit", color: accent }} className="text-3xl md:text-5xl my-3">&</div>
          <h1 style={{ fontFamily: headingFont, color: primary, fontSize: 'clamp(40px, 7vw, 96px)', lineHeight: 0.95, letterSpacing: '-0.01em' }}>
            {wedding.partner2_name}
          </h1>
          <div className="w-12 h-px my-8" style={{ backgroundColor: accent }} />
          <div className="capitalize text-base md:text-lg" style={{ fontFamily: bodyFont, color: primary }}>
            {dateFr(wedding.wedding_date)}
          </div>
          {wedding.ceremony_location && <div className="mt-2 text-xs uppercase tracking-[0.3em] opacity-60" style={{ color: primary }}>{wedding.ceremony_location}</div>}
        </div>
        <div>
          {countdown.target && <div className="mb-6"><Countdown date={countdown.target} /></div>}
          <CtaButton to={`/${wedding.slug}/rsvp`} primary={primary}>Confirmer ma présence</CtaButton>
        </div>
      </div>
    </section>
  );
}

function HeroCinema({ wedding, accent, headingFont, primary, countdown, bodyFont }: any) {
  // Photo plein écran avec effet ken-burns lent, cadre or fin, vignettage chaleureux,
  // lettres serif fines centrées en bas, esprit affiche de cinéma.
  const bg = wedding.hero_image_url;
  return (
    <section className="relative min-h-screen flex items-end justify-center overflow-hidden" style={{ backgroundColor: '#1F1A14' }}>
      <CurtainReveal color={primary} />
      {bg
        ? <FitPhoto src={bg} imgClassName="animate-[kenburns_28s_ease-in-out_infinite_alternate]" />
        : <div className="absolute inset-0" style={{ background: `radial-gradient(ellipse at center, ${primary}, #0A0805)` }} />}
      {/* Vignettage chaud + voile dégradé */}
      <div className="absolute inset-0" style={{ background: 'radial-gradient(ellipse at center, transparent 40%, rgba(0,0,0,0.7) 100%)' }} />
      <div className="absolute inset-0" style={{ background: 'linear-gradient(180deg, rgba(0,0,0,0.4) 0%, transparent 30%, transparent 60%, rgba(0,0,0,0.85) 100%)' }} />
      {/* Cadre or fin */}
      <div className="absolute inset-4 sm:inset-6 border pointer-events-none" style={{ borderColor: `${accent}66` }} />
      <div className="absolute inset-5 sm:inset-7 border pointer-events-none" style={{ borderColor: `${accent}22` }} />

      <div className="relative z-10 text-center px-6 pb-16 md:pb-24 max-w-4xl animate-[fadeUp_1.4s_ease-out]" style={{ color: '#F4EEE2' }}>
        <div className="text-[10px] sm:text-[11px] uppercase tracking-[0.6em] mb-6" style={{ color: accent }}>Une histoire d'amour</div>
        <h1 style={{ fontFamily: headingFont, fontSize: 'clamp(48px, 11vw, 150px)', lineHeight: 0.95, color: '#F4EEE2', textShadow: '0 4px 30px rgba(0,0,0,0.6)' }}>
          {wedding.partner1_name}
        </h1>
        <div style={{ fontFamily: "inherit", color: accent }} className="text-3xl sm:text-5xl my-2">&amp;</div>
        <h1 style={{ fontFamily: headingFont, fontSize: 'clamp(48px, 11vw, 150px)', lineHeight: 0.95, color: '#F4EEE2', textShadow: '0 4px 30px rgba(0,0,0,0.6)' }}>
          {wedding.partner2_name}
        </h1>
        <div className="flex items-center justify-center gap-4 my-6 sm:my-8">
          <span className="w-12 sm:w-20 h-px" style={{ backgroundColor: accent }} />
          <span className="text-[10px] uppercase tracking-[0.5em]" style={{ color: accent }}>{new Date(wedding.wedding_date || Date.now()).getFullYear()}</span>
          <span className="w-12 sm:w-20 h-px" style={{ backgroundColor: accent }} />
        </div>
        <div className="capitalize text-base sm:text-lg" style={{ fontFamily: bodyFont, opacity: 0.9 }}>{dateFr(wedding.wedding_date)}</div>
        {countdown.target && <div className="mt-8"><Countdown date={countdown.target} /></div>}
        <CtaButton to={`/${wedding.slug}/rsvp`} primary={accent}>Confirmer ma présence</CtaButton>
      </div>
    </section>
  );
}

function HeroNoir({ wedding, accent, headingFont, primary, countdown, bodyFont }: any) {
  // Noir profond, photo en cercle ou rectangle au centre, accents or, minimalisme couture.
  const bg = wedding.hero_image_url;
  const sl = slotStyle(wedding, 'hero');
  return (
    <section className="relative min-h-screen flex items-center justify-center overflow-hidden py-20" style={{ backgroundColor: '#0A0A0A' }}>
      <CurtainReveal color={primary} />
      {/* Halo doré subtil */}
      <div className="absolute inset-0 opacity-40" style={{ background: `radial-gradient(circle at 50% 30%, ${accent}33, transparent 60%)` }} />

      <div className="relative z-10 text-center px-6 max-w-4xl animate-[fadeUp_1.2s_ease-out]" style={{ color: '#F2EBDD' }}>
        {bg && (
          <div className="mx-auto mb-10 sm:mb-12">
            <ShapedPhoto src={bg} alt="" shape={sl.shape || 'circle'} animation={sl.animation || 'fade'} accent={accent} size="lg" decor={false} />
          </div>
        )}
        <div className="text-[10px] uppercase tracking-[0.6em] mb-6" style={{ color: accent }}>— Couture Edition —</div>
        <h1 style={{ fontFamily: headingFont, fontSize: 'clamp(36px, 9vw, 120px)', lineHeight: 1, color: '#F2EBDD', letterSpacing: '0.02em' }}>
          {wedding.partner1_name} <span style={{ color: accent, fontFamily: "inherit", letterSpacing: 0 }}>&</span> {wedding.partner2_name}
        </h1>
        <div className="flex items-center justify-center gap-4 my-8">
          <span className="w-16 h-px" style={{ backgroundColor: accent }} />
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M7 1l1.8 4.2L13 7l-4.2 1.8L7 13l-1.8-4.2L1 7l4.2-1.8L7 1z" fill={accent} /></svg>
          <span className="w-16 h-px" style={{ backgroundColor: accent }} />
        </div>
        <div className="capitalize text-base sm:text-lg" style={{ fontFamily: bodyFont, opacity: 0.85 }}>{dateFr(wedding.wedding_date)}</div>
        {wedding.ceremony_location && <div className="mt-3 text-xs uppercase tracking-[0.4em]" style={{ color: accent, opacity: 0.7 }}>{wedding.ceremony_location}</div>}
        {countdown.target && <div className="mt-10"><Countdown date={countdown.target} /></div>}
        <CtaButton to={`/${wedding.slug}/rsvp`} primary={accent}>Confirmer ma présence</CtaButton>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/*  ONE COMPONENT THAT PICKS A HERO + LAYOUT BASED ON TEMPLATE        */
/* ------------------------------------------------------------------ */

export function PublicTemplate(props: TplProps) {
  const { wedding } = props;
  const { tpl, headingFont, bodyFont } = useFonts(wedding);
  // Standalone premium templates render their own complete layout
  if (tpl.standalone) return <PremiumStandalone {...props} />;
  // The user's chosen primary color drives EVERYTHING (buttons, gradients, accents, dividers).
  // The template only provides the fallback when the couple hasn't picked anything custom.
  const primary = wedding.primary_color || tpl.palette.primary;
  // accentReal follows the user's primary color so changing the palette updates every accent
  // (titles, dividers, "Y aller" buttons, hero ornaments, etc.). Falls back to template accent.
  const accentReal = wedding.primary_color || tpl.palette.accent;
  const sections = wedding.sections_enabled || {};
  const dark = ['minuit-fleuri','foret-elope','art-deco','loft-urbain'].includes(tpl.id);
  const bg = dark ? tpl.palette.bg : (wedding.secondary_color || tpl.palette.bg);

  const Hero = (() => {
    switch (tpl.hero) {
      case 'split':      return HeroSplit;
      case 'fullphoto':  return HeroFullPhoto;
      case 'magazine':   return HeroMagazine;
      case 'parallax':   return HeroParallax;
      case 'monogram':   return HeroMonogram;
      case 'minimal':    return HeroMinimal;
      case 'card':       return HeroCard;
      case 'bigtype':    return HeroBigType;
      case 'film':       return HeroFilm;
      case 'botanical':  return HeroBotanical;
      case 'arch':       return HeroArch;
      case 'polaroid':   return HeroPolaroid;
      case 'waxseal':    return HeroWaxSeal;
      case 'boho':       return HeroBoho;
      case 'stamp':      return HeroStamp;
      case 'mosaic':     return HeroMosaic;
      case 'watercolor': return HeroWatercolor;
      case 'editorial':  return HeroEditorial;
      case 'cinema':     return HeroCinema;
      case 'noir':       return HeroNoir;
      default:           return HeroCentered;
    }
  })();

  const heroProps = { wedding, accent: accentReal, primary, headingFont, bodyFont, countdown: props.countdown };

  // Auto contrast on hero when there's a background photo.
  const { isDark: heroIsDark, isLight: heroIsLight } = useImageBrightness(wedding.hero_image_url);
  const heroPhoto = wedding.hero_image_url ? (heroIsDark ? "dark" : heroIsLight ? "light" : undefined) : undefined;

  return (
    <Wrap bg={bg} dark={dark} bodyFont={bodyFont}>
      <div data-hero-photo={heroPhoto} style={heroPhoto ? { position: "relative" } : undefined}>
        <Hero {...heroProps} />
      </div>


      {sections.story !== false && (wedding.story_text || wedding.welcome_message || wedding.story_image_url) && (
        <section className="py-20 md:py-28 px-6">
          <div className="max-w-5xl mx-auto">
            <SectionTitle accent={accentReal} headingFont={headingFont} light={dark}>Notre histoire</SectionTitle>
            <div className={`grid ${wedding.story_image_url ? 'md:grid-cols-2' : ''} gap-12 md:gap-16 items-center`}>
              {wedding.story_image_url && (() => {
                const sl = slotStyle(wedding, 'story');
                return (
                  <div className="flex justify-center py-8">
                    <ShapedPhoto src={wedding.story_image_url} alt="Notre histoire" shape={sl.shape} animation={sl.animation || 'kenburns'} accent={accentReal} size="xl" />
                  </div>
                );
              })()}
              <RichText value={wedding.story_text || wedding.welcome_message} className="text-lg md:text-xl text-center md:text-left leading-relaxed opacity-90" style={{ fontFamily: headingFont }} />
            </div>
          </div>
        </section>
      )}

      {sections.program !== false && wedding.program_items?.length > 0 && (
        <section className="py-20 md:py-28 px-6">
          <SectionTitle accent={accentReal} headingFont={headingFont} light={dark}>Le programme</SectionTitle>
          {wedding.program_style === 'roadmap' ? (
            <ProgramRoadmap items={wedding.program_items} accent={accentReal} headingFont={headingFont} primary={primary} />
          ) : wedding.program_style === 'cards' ? (
            <ProgramCards items={wedding.program_items} accent={accentReal} headingFont={headingFont} primary={primary} />
          ) : wedding.program_style === 'stamps' ? (
            <ProgramStamps items={wedding.program_items} accent={accentReal} headingFont={headingFont} primary={primary} />
          ) : wedding.program_style === 'elegant' ? (
            <ProgramElegant items={wedding.program_items} accent={accentReal} headingFont={headingFont} primary={primary} />
          ) : (
            <ProgramList items={wedding.program_items} accent={accentReal} headingFont={headingFont} />
          )}

          {sections.accommodations !== false && wedding.accommodations?.length > 0 && (
            <AccommodationsToggle items={wedding.accommodations} accent={accentReal} headingFont={headingFont} primary={primary} />
          )}
        </section>
      )}

      {(wedding.dress_code || wedding.color_palette_text || wedding.palette_image_url || (wedding.palette_colors?.length > 0) || wedding.welcome_notes) && (
        <section className="py-16 px-6" style={{ backgroundColor: dark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.03)' }}>
          <SectionTitle accent={accentReal} headingFont={headingFont} light={dark}>Bon à savoir</SectionTitle>
          <InfoChips wedding={wedding} accent={accentReal} headingFont={headingFont} />
        </section>
      )}

      <MoodboardSection weddingId={wedding.id} accent={accentReal} headingFont={headingFont} dark={dark} />

      {wedding.is_traditional_african && (
        <AfricanSections wedding={wedding} accent={accentReal} primary={primary} headingFont={headingFont} dark={dark} />
      )}

      <GiftsCTASection wedding={wedding} accent={accentReal} primary={primary} headingFont={headingFont} dark={dark} />




      {sections.donation && wedding.donation_url && (
        <section className="py-20 md:py-28 px-6">
          <div className="max-w-xl mx-auto text-center">
            <Gift className="w-10 h-10 mx-auto mb-6" style={{ color: accentReal }} strokeWidth={1.2} />
            <h2 style={{ fontFamily: headingFont, fontSize: 36 }} className="mb-4">Un cadeau</h2>
            <p className="text-lg mb-8 opacity-90 leading-relaxed">{wedding.donation_text || "Votre présence est notre plus beau cadeau."}</p>
            <a href={wedding.donation_url} target="_blank" rel="noreferrer" className="inline-block px-10 py-4 text-sm tracking-widest uppercase text-white" style={{ backgroundColor: primary }}>{wedding.donation_button_label || "Faire un cadeau"}</a>
          </div>
        </section>
      )}

      {sections.guestbook !== false && (
        <section className="py-20 md:py-28 px-6" style={{ backgroundColor: dark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.03)' }}>
          <SectionTitle accent={accentReal} headingFont={headingFont} light={dark}>Livre d'or</SectionTitle>
          <Guestbook entries={props.guestbook} onSubmit={props.onGuestbookSubmit} name={props.gbName} setName={props.setGbName} msg={props.gbMsg} setMsg={props.setGbMsg} primary={primary} accent={accentReal} headingFont={headingFont} />
        </section>
      )}

      {sections.gallery !== false && props.photos?.length > 0 && (
        <section className="py-20 md:py-28" style={{ backgroundColor: dark ? 'rgba(255,255,255,0.02)' : 'rgba(0,0,0,0.015)' }}>
          <SectionTitle accent={accentReal} headingFont={headingFont} light={dark}>Galerie</SectionTitle>
          <Gallery photos={props.photos} storageBase={props.storageBase} accent={accentReal} shape={wedding.photo_shape} />
        </section>
      )}

      {wedding.closing_image_url && (
        <ClosingBanner wedding={wedding} headingFont={headingFont} />
      )}

      <FloatingRsvp wedding={wedding} primary={primary} />
      <Footer wedding={wedding} accent={accentReal} headingFont={headingFont} />
    </Wrap>
  );
}

/** Bannière de fin : la hauteur suit le format de la photo pour ne pas couper les visages. */
function ClosingBanner({ wedding, headingFont }: any) {
  const sl = slotStyle(wedding, 'closing');
  const cls = animationClass(sl.animation) || 'animate-[kenburns_18s_ease-in-out_infinite_alternate]';
  const ratio = useImageRatio(wedding.closing_image_url);
  const height = ratio ? `min(92vh, max(60vh, calc(100vw / ${ratio.toFixed(3)})))` : '60vh';
  return (
        <section className="relative overflow-hidden" style={{ height }}>
          <FitPhoto src={wedding.closing_image_url} imgClassName={cls} />
          <div className="absolute inset-0 bg-black/35" />
          <div className="relative z-10 h-full flex flex-col items-center justify-center text-white px-6 text-center">
            <div className="text-[10px] uppercase tracking-[0.6em] mb-4" style={{ color: '#fff', opacity: 0.85 }}>À très bientôt</div>
            <h2 style={{ fontFamily: headingFont, fontSize: 'clamp(36px, 7vw, 80px)' }} className="leading-tight">{wedding.partner1_name} <span style={{ fontFamily: "inherit" }}>&</span> {wedding.partner2_name}</h2>
            <div className="w-16 h-px my-6 bg-white/70" />
            <div className="text-sm uppercase tracking-[0.4em] opacity-80 capitalize">{dateFr(wedding.wedding_date)}</div>
          </div>
        </section>
  );
}

function MoodboardSection({ weddingId, accent, headingFont, dark }: { weddingId: string; accent: string; headingFont: string; dark: boolean }) {
  const [items, setItems] = useState<any[]>([]);
  useEffect(() => {
    supabase
      .rpc("get_public_moodboard", { _wedding_id: weddingId })
      .then(({ data }) => setItems(data || []));
  }, [weddingId]);
  if (!items.length) return null;
  const single = items.length === 1;
  return (
    <section className="py-20 md:py-28 px-6" style={{ backgroundColor: dark ? 'rgba(255,255,255,0.02)' : 'rgba(0,0,0,0.015)' }}>
      <SectionTitle accent={accent} headingFont={headingFont} light={dark}>Notre moodboard</SectionTitle>
      {single ? (
        <div className="max-w-4xl mx-auto">
          <div className="w-full overflow-hidden" style={{ border: `1px solid ${accent}22` }}>
            <img
              src={items[0].image_url}
              alt={items[0].category || ""}
              className="w-full block object-cover"
              style={{ aspectRatio: '16 / 9' }}
              loading="lazy"
            />
          </div>
        </div>
      ) : (
        <div className="max-w-6xl mx-auto columns-2 md:columns-3 lg:columns-4 gap-4">
          {items.map(it => (
            <div key={it.id} className="mb-4 break-inside-avoid overflow-hidden" style={{ border: `1px solid ${accent}22` }}>
              <img src={it.image_url} alt={it.category || ""} className="w-full block" loading="lazy" />
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

function GiftsCTASection({ wedding, accent, primary, headingFont, dark }: { wedding: any; accent: string; primary: string; headingFont: string; dark: boolean }) {
  const [cagnotte, setCagnotte] = useState<any>(null);
  const [giftCount, setGiftCount] = useState<number>(0);
  useEffect(() => {
    if (!wedding?.id) return;
    supabase.rpc("get_public_cagnotte", { _wedding_id: wedding.id }).then(({ data }) => setCagnotte(Array.isArray(data) ? data[0] ?? null : data));
    supabase.rpc("get_public_gifts", { _wedding_id: wedding.id }).then(({ data }) => setGiftCount(Array.isArray(data) ? data.length : 0));
  }, [wedding?.id]);

  const hasCagnotte = !!(cagnotte && (cagnotte.payment_url || cagnotte.iban));
  const hasGifts = giftCount > 0;
  if (cagnotte?.show_on_invitation === false || (!hasCagnotte && !hasGifts)) return null;

  return (
    <section className="py-20 md:py-24 px-6" style={{ backgroundColor: dark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.02)' }}>
      <div className="max-w-2xl mx-auto text-center">
        <Gift className="w-10 h-10 mx-auto mb-6" style={{ color: accent }} strokeWidth={1.2} />
        <h2 style={{ fontFamily: headingFont, fontSize: 34 }} className="mb-4">
          {cagnotte?.title || "Un cadeau pour les mariés"}
        </h2>
        {cagnotte?.description ? (
          <p className="text-base md:text-lg opacity-85 leading-relaxed mb-8 whitespace-pre-wrap">{cagnotte.description}</p>
        ) : (
          <p className="text-base md:text-lg opacity-85 leading-relaxed mb-8">Votre présence est notre plus beau cadeau. Si vous souhaitez nous gâter, voici quelques idées.</p>
        )}

        <div className="flex flex-wrap gap-4 justify-center">
          {hasCagnotte && (
            cagnotte.payment_url ? (
              <a href={`/${wedding.slug}/cadeaux`}
                className="inline-block px-8 py-4 text-sm tracking-widest uppercase text-white"
                style={{ backgroundColor: primary }}>
                {giftSectionLabel(cagnotte)}
              </a>
            ) : (
              <a href={`/${wedding.slug}/cadeaux`}
                className="inline-block px-8 py-4 text-sm tracking-widest uppercase text-white"
                style={{ backgroundColor: primary }}>
                {giftSectionLabel(cagnotte)}
              </a>
            )
          )}
          {hasGifts && (
            <a href={`/${wedding.slug}/cadeaux`}
              className="inline-block px-8 py-4 text-sm tracking-widest uppercase"
              style={{ border: `1px solid ${accent}`, color: dark ? '#fff' : '#1a1a1a' }}>
              Voir la liste de cadeaux
            </a>
          )}
        </div>

        {hasCagnotte && cagnotte.goal_amount > 0 && (
          <div className="mt-8 max-w-md mx-auto">
            <div className="h-1.5 w-full" style={{ backgroundColor: accent + '22' }}>
              <div className="h-full" style={{ width: `${Math.min(100, ((cagnotte.current_amount || 0) / cagnotte.goal_amount) * 100)}%`, backgroundColor: accent }} />
            </div>
            <div className="text-xs opacity-70 mt-2 tracking-widest uppercase">
              {Math.round(cagnotte.current_amount || 0)} € / {Math.round(cagnotte.goal_amount)} €
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
