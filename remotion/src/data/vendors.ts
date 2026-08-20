export type V = { n: string; c: string; k: string; la: number; lo: number; img: string };

/* Prestataires réels de l'annuaire (échantillon mis en avant) */
export const FEATURED: V[] = [
  { n: "Mathieu Lavenu", c: "Lorient", k: "Photographe", la: 47.75, lo: -3.38, img: "vendors/v1.jpg" },
  { n: "The Parisian Celebrant", c: "Paris", k: "Officiant", la: 48.86, lo: 2.35, img: "vendors/v2.jpg" },
  { n: "My Karma", c: "Bastia", k: "Traiteur", la: 42.69, lo: 9.44, img: "vendors/v3.jpg" },
  { n: "La Vie en Fleurs", c: "Nantes", k: "Fleuriste", la: 47.24, lo: -1.56, img: "vendors/v4.jpg" },
  { n: "Écailles Productions", c: "Rennes", k: "Vidéaste", la: 48.11, lo: -1.68, img: "vendors/v5.jpg" },
  { n: "Music Event", c: "Ajaccio", k: "DJ & Musique", la: 41.93, lo: 8.72, img: "vendors/v6.jpg" },
  { n: "Eleven Limousines", c: "Villiers-le-Bel", k: "Voiture", la: 49.0, lo: 2.4, img: "vendors/v7.jpg" },
  { n: "Made Event", c: "Porto-Vecchio", k: "Wedding planner", la: 41.58, lo: 9.26, img: "vendors/v8.jpg" },
  { n: "Anémone", c: "Prunay-en-Yvelines", k: "Fleurs & Déco", la: 48.53, lo: 1.8, img: "vendors/v2.jpg" },
  { n: "Little Bouille Atelier", c: "Bondy", k: "Wedding cake", la: 48.9, lo: 2.49, img: "vendors/v4.jpg" },
  { n: "Justine Fleurs", c: "Vendée", k: "Fleuriste", la: 46.49, lo: -1.44, img: "vendors/v1.jpg" },
  { n: "Casellu", c: "Bastia", k: "Traiteur", la: 42.69, lo: 9.44, img: "vendors/v5.jpg" },
];

/* Prestataires autour de Dijon / Bourgogne (scène géolocalisation) */
export const NEARBY: V[] = [
  { n: "Château d'Entre-Deux-Monts", c: "Dijon", k: "Lieu de réception", la: 47.55, lo: 5.05, img: "vendors/v2.jpg" },
  { n: "BLG Capture", c: "Beaune", k: "Photographe", la: 46.85, lo: 4.55, img: "vendors/v1.jpg" },
  { n: "Almega Events", c: "Dijon", k: "DJ & Animation", la: 47.05, lo: 5.55, img: "vendors/v7.jpg" },
  { n: "Grand Nanteux", c: "Besançon", k: "Lieu", la: 47.60, lo: 6.35, img: "vendors/v3.jpg" },
  { n: "Caro&Co", c: "Chalon", k: "Wedding planner", la: 46.55, lo: 5.55, img: "vendors/v8.jpg" },
  { n: "Franck Georgeon", c: "Nuits-St-Georges", k: "Vidéaste", la: 47.35, lo: 4.05, img: "vendors/v5.jpg" },
];

/* Coordonnées réelles de l'ensemble de l'annuaire (densité de la carte) */
const RAW = `48.62,-3.67 47.64,-2.06 48.30,-0.62 48.86,2.35 47.24,6.02 48.11,-1.68 41.93,8.72 48.04,-4.19 48.20,-1.48 48.26,-1.60 48.80,2.25 47.14,4.95 47.34,-1.36 47.47,-0.56 48.89,1.87 47.34,5.17 48.45,-4.26 47.84,-1.68 48.00,-4.09 48.63,1.79 48.72,3.03 47.32,5.04 48.77,2.67 48.92,2.72 48.68,2.41 48.82,3.96 47.79,-0.44 46.85,-1.35 48.11,-1.19 48.21,-4.08 48.79,1.60 48.74,-2.98 48.57,2.17 48.07,-3.86 48.59,2.25 48.41,-4.50 48.78,2.03 47.03,4.84 47.33,5.03 47.73,-1.72 47.02,4.85 47.32,5.05 46.97,4.82 46.98,4.77 47.33,5.05 48.81,1.77 47.47,-0.49 46.67,-1.41 48.07,-2.98 48.51,-2.77 48.25,-1.80 48.63,2.55 49.06,2.06 47.75,-3.38 48.27,-1.27 49.12,2.02 48.56,-1.93 48.84,2.72 46.86,2.34 49.16,1.93 48.97,2.33 48.35,-1.31 48.03,-1.75 41.98,8.87 49.05,2.12 48.54,2.01 47.75,0.19 48.81,2.58 42.55,8.77 48.61,-2.25 47.66,-2.75 46.69,-1.93 49.00,2.10 49.00,1.63 47.06,-1.31 43.70,4.41 43.84,2.69 46.26,2.45 49.01,1.92 47.24,-1.56 47.24,-0.32 47.93,-3.34 47.99,-1.66 48.55,-2.92 47.91,-4.27 47.98,0.20 48.56,2.60 48.92,2.44 48.96,2.90 49.04,2.05 47.33,5.06 48.79,2.61 47.12,-2.05 47.23,-0.12 47.63,-2.65 46.77,-1.38 47.67,-2.99 48.48,-2.05 48.55,-2.78 46.81,-1.61 48.84,2.55 47.10,-1.87 47.62,-2.74 47.70,-3.11 47.11,-1.32 48.97,2.08 47.62,-2.90 48.80,2.12 48.99,2.30 47.70,-2.74 48.49,-2.80 47.71,-0.85 47.04,-0.88 48.08,-1.84 48.70,2.31 46.28,5.28 48.49,-2.51 49.00,2.40 48.55,2.41 48.85,2.59 48.83,2.67 48.18,-1.95 48.43,2.15 47.29,-2.36 48.92,2.11 48.84,2.24 48.79,2.29 47.17,-1.62 48.64,1.84 46.64,-1.87 47.76,-2.85 48.35,2.57 48.64,-1.99 47.27,-1.78 47.46,-1.28 47.60,-3.07 48.97,2.20 48.41,-2.03 47.90,0.20 48.49,-4.50 48.77,2.07 47.40,-1.38 48.01,0.33 48.16,-1.68 47.75,0.39 48.94,2.67 47.95,-1.62 48.38,-1.98 49.08,2.51 47.86,-2.53 48.79,-3.23 48.92,2.53 48.10,-3.87 48.13,-2.69 48.23,-4.36 46.49,-1.44 46.74,-0.85 48.59,2.58 47.16,-1.47 48.46,3.22 48.91,1.86 49.03,2.33 48.80,2.06 48.57,-3.11 48.75,-3.47 47.63,-2.99 48.93,2.21 48.53,-1.84 47.14,-1.77 47.54,-2.25 49.01,2.24 49.02,1.48 48.53,-3.80 48.53,1.80 48.99,2.32 48.58,-3.14 48.10,-1.79 48.69,2.62 48.72,1.89 46.86,-1.03 48.51,-1.65 47.30,-1.56 46.61,-1.48 48.12,-1.26 47.08,-1.10 42.69,9.44 41.58,9.26 48.90,2.49 43.30,5.37 43.60,1.44 44.84,-0.58 45.76,4.84 43.70,7.27 47.22,-1.55 45.19,5.72 43.13,5.93 48.58,7.75 43.55,1.51 44.93,4.89 45.90,6.13`;

export const ALL_DOTS = RAW.trim()
  .split(/\s+/)
  .map((p) => {
    const [la, lo] = p.split(",").map(Number);
    return { la, lo };
  });

export const CATEGORIES = [
  { k: "Photographe", n: 49, i: "◎" },
  { k: "DJ & Musique", n: 40, i: "♪" },
  { k: "Fleurs & Décoration", n: 37, i: "❋" },
  { k: "Officiant", n: 36, i: "✦" },
  { k: "Traiteur", n: 33, i: "✽" },
  { k: "Vidéaste", n: 32, i: "▷" },
  { k: "Wedding planner", n: 27, i: "◆" },
  { k: "Lieu de réception", n: 24, i: "⌂" },
];
