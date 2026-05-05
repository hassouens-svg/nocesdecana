export type Lang = "fr" | "en" | "es" | "ar";

export const LANGS: { code: Lang; label: string; flag: string }[] = [
  { code: "fr", label: "FR", flag: "🇫🇷" },
  { code: "en", label: "EN", flag: "🇬🇧" },
  { code: "es", label: "ES", flag: "🇪🇸" },
  { code: "ar", label: "AR", flag: "🇸🇦" },
];

type Dict = Record<string, Record<Lang, string>>;

export const T: Dict = {
  introducing:    { fr: "Nous avons l'honneur de vous inviter", en: "We have the honor to invite you", es: "Tenemos el honor de invitarles", ar: "يشرفنا دعوتكم" },
  weAreGetting:   { fr: "Nous nous marions",                    en: "We're getting married",            es: "Nos casamos",                    ar: "سنتزوج" },
  countdown:      { fr: "Compte à rebours",                     en: "Countdown",                        es: "Cuenta regresiva",               ar: "العد التنازلي" },
  bigDayIn:       { fr: "Le grand jour dans",                   en: "The big day in",                   es: "El gran día en",                 ar: "اليوم الكبير في" },
  days:           { fr: "Jours",     en: "Days",     es: "Días",     ar: "أيام" },
  hours:          { fr: "Heures",    en: "Hours",    es: "Horas",    ar: "ساعات" },
  minutes:        { fr: "Minutes",   en: "Minutes",  es: "Minutos",  ar: "دقائق" },
  seconds:        { fr: "Secondes",  en: "Seconds",  es: "Segundos", ar: "ثواني" },
  ourStory:       { fr: "Notre Histoire",   en: "Our Story",     es: "Nuestra Historia", ar: "قصتنا" },
  storyTitle:     { fr: "Comment tout a commencé…", en: "How it all began…", es: "Cómo empezó todo…", ar: "كيف بدأ كل شيء…" },
  twoSouls:       { fr: "Deux âmes, une seule aventure", en: "Two souls, one adventure", es: "Dos almas, una aventura", ar: "روحان، مغامرة واحدة" },
  unforgettable:  { fr: "Une rencontre inoubliable",  en: "An unforgettable encounter", es: "Un encuentro inolvidable", ar: "لقاء لا يُنسى" },
  gallery:        { fr: "Galerie",   en: "Gallery",  es: "Galería",  ar: "معرض الصور" },
  theDay:         { fr: "La Journée", en: "The Day", es: "El Día",   ar: "اليوم" },
  schedule:       { fr: "Programme du Jour", en: "Day Schedule", es: "Programa del Día", ar: "برنامج اليوم" },
  schedule2:      { fr: "Programme du Grand Jour", en: "Big Day Program", es: "Programa del Gran Día", ar: "برنامج اليوم الكبير" },
  flow:           { fr: "Déroulé",   en: "Schedule", es: "Itinerario", ar: "البرنامج" },
  venue:          { fr: "Le Lieu",   en: "The Venue", es: "El Lugar", ar: "المكان" },
  viewMap:        { fr: "Voir sur la carte", en: "View on map", es: "Ver en el mapa", ar: "عرض على الخريطة" },
  rsvp:           { fr: "Confirmer ma présence", en: "RSVP", es: "Confirmar asistencia", ar: "تأكيد الحضور" },
  music:          { fr: "Musique",   en: "Music",    es: "Música",   ar: "موسيقى" },
  pause:          { fr: "Pause",     en: "Pause",    es: "Pausa",    ar: "إيقاف" },
  weddingOf:      { fr: "Mariage de", en: "Wedding of", es: "Boda de", ar: "زفاف" },
  saveTheDate:    { fr: "Réservez la date", en: "Save the Date", es: "Reserva la fecha", ar: "احفظوا التاريخ" },
  dressCode:      { fr: "Tenue",     en: "Dress code", es: "Código de vestir", ar: "قواعد اللباس" },
};

export function tr(key: string, lang: Lang): string {
  return T[key]?.[lang] || T[key]?.fr || key;
}

const LOCALES: Record<Lang, string> = { fr: "fr-FR", en: "en-GB", es: "es-ES", ar: "ar" };

export function formatDateLong(iso: string | null | undefined, lang: Lang): string {
  if (!iso) return "";
  try {
    return new Date(iso).toLocaleDateString(LOCALES[lang], {
      weekday: "long", day: "numeric", month: "long", year: "numeric",
    });
  } catch { return iso; }
}

export function isRtl(lang: Lang) { return lang === "ar"; }
