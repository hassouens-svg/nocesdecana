export interface WeddingTemplate {
  id: string;
  name: string;
  description: string;
  palette: { primary: string; secondary: string; accent: string; bg: string };
  fontPair: string;
  hero: 'split' | 'centered' | 'fullphoto' | 'magazine' | 'parallax' | 'monogram' | 'bigtype' | 'card' | 'film' | 'minimal';
  motion: 'fade' | 'reveal' | 'parallax' | 'kenburns' | 'zoom' | 'slide';
}

export const TEMPLATES: WeddingTemplate[] = [
  { id: 'ivoire-sauge',  name: 'Ivoire & Sauge',  description: 'Doux, organique, intemporel',         palette: { primary: '#9CAF88', secondary: '#F5F1E8', accent: '#C9A96E', bg: '#FBF8F1' }, fontPair: 'playfair-inter',  hero: 'centered',  motion: 'fade' },
  { id: 'minuit-fleuri', name: 'Minuit Fleuri',   description: 'Bleu nuit & fleurs poudrées',         palette: { primary: '#1E2A47', secondary: '#E8C4C0', accent: '#D4AF37', bg: '#0F1729' }, fontPair: 'cormorant-inter', hero: 'fullphoto', motion: 'kenburns' },
  { id: 'cote-azur',     name: 'Côte Azur',       description: 'Méditerranée lumineuse',              palette: { primary: '#2E5F7F', secondary: '#F4E9D8', accent: '#E8B86D', bg: '#F5EFE2' }, fontPair: 'playfair-inter',  hero: 'split',     motion: 'reveal' },
  { id: 'blush-terrazzo',name: 'Blush Terrazzo',  description: 'Rose poudré & terracotta',            palette: { primary: '#C97D60', secondary: '#F5E1D8', accent: '#8B5A3C', bg: '#FBEEE6' }, fontPair: 'italiana-inter',  hero: 'magazine',  motion: 'reveal' },
  { id: 'foret-elope',   name: 'Élopement en Forêt', description: 'Vert profond & mousse',            palette: { primary: '#3A4A3F', secondary: '#E8E4D8', accent: '#A8956F', bg: '#1F2A24' }, fontPair: 'cormorant-inter', hero: 'parallax',  motion: 'parallax' },
  { id: 'art-deco',      name: 'Soirée Art Déco', description: 'Or, noir & géométrie',                palette: { primary: '#1A1A1A', secondary: '#F2E8D5', accent: '#D4AF37', bg: '#0A0A0A' }, fontPair: 'italiana-inter',  hero: 'monogram',  motion: 'zoom' },
  { id: 'nordique',      name: 'Simplicité Nordique', description: 'Blanc, gris, naturel',            palette: { primary: '#5C6B6B', secondary: '#FAFAF6', accent: '#B8A99A', bg: '#FFFFFF' }, fontPair: 'playfair-inter',  hero: 'minimal',   motion: 'fade' },
  { id: 'garden-party',  name: 'Garden Party',    description: 'Vert tendre & pivoines',              palette: { primary: '#7BA05B', secondary: '#FFF4E6', accent: '#F4B5A8' , bg: '#FFFAF0'}, fontPair: 'playfair-inter',  hero: 'card',      motion: 'fade' },
  { id: 'loft-urbain',   name: 'Loft Urbain',     description: 'Béton, noir & cuivre',                palette: { primary: '#2C2C2C', secondary: '#E8E4DD', accent: '#B87333', bg: '#1A1A1A' }, fontPair: 'cormorant-inter', hero: 'bigtype',   motion: 'slide' },
  { id: 'glamour-riviera',name: 'Glamour Riviera',description: 'Émeraude & or chaud',                 palette: { primary: '#0D5C4F', secondary: '#F5EFE0', accent: '#E5B95E', bg: '#F8F2DF' }, fontPair: 'italiana-inter',  hero: 'film',      motion: 'kenburns' },
];

export const FONT_PAIRS = [
  { id: 'playfair-inter',  name: 'Playfair × Inter',     heading: 'Playfair Display',    body: 'Inter' },
  { id: 'cormorant-inter', name: 'Cormorant × Inter',    heading: 'Cormorant Garamond',  body: 'Inter' },
  { id: 'italiana-inter',  name: 'Italiana × Inter',     heading: 'Italiana',            body: 'Inter' },
];

export const PALETTES_BY_TEMPLATE: Record<string, { name: string; primary: string; secondary: string; accent: string }[]> = {
  default: [
    { name: 'Original',     primary: '#9CAF88', secondary: '#F5F1E8', accent: '#C9A96E' },
    { name: 'Doré chaud',   primary: '#8B6F47', secondary: '#F5EDE0', accent: '#D4AF37' },
    { name: 'Rosé poudré',  primary: '#C97D60', secondary: '#F5E1D8', accent: '#8B5A3C' },
    { name: 'Vert sauge',   primary: '#7BA05B', secondary: '#F0F4E8', accent: '#A8956F' },
    { name: 'Bleu nuit',    primary: '#1E2A47', secondary: '#E8E4DD', accent: '#D4AF37' },
  ],
};

export function getTemplate(id: string): WeddingTemplate {
  return TEMPLATES.find(t => t.id === id) || TEMPLATES[0];
}
