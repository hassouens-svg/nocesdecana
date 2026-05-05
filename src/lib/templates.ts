export type TemplateTier = 'free' | 'premium';

export interface WeddingTemplate {
  id: string;
  name: string;
  description: string;
  palette: { primary: string; secondary: string; accent: string; bg: string };
  fontPair: string;
  hero:
    | 'split' | 'centered' | 'fullphoto' | 'magazine' | 'parallax'
    | 'monogram' | 'bigtype' | 'card' | 'film' | 'minimal'
    | 'botanical' | 'arch' | 'polaroid' | 'waxseal' | 'boho'
    | 'stamp' | 'mosaic' | 'watercolor'
    | 'editorial' | 'cinema' | 'noir'
    | 'ivory-elegance' | 'midnight-garden' | 'blush-moderne';
  motion: 'fade' | 'reveal' | 'parallax' | 'kenburns' | 'zoom' | 'slide';
  tier?: TemplateTier;
  /** When true, the template is rendered standalone (its own full layout) and bypasses the shared sections */
  standalone?: boolean;
}

export const TEMPLATES: WeddingTemplate[] = [
  // ----- Originaux -----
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

  // ----- Nouveaux templates créatifs -----
  { id: 'bordeaux-velours', name: 'Bordeaux Velours', description: 'Bordeaux profond & or vintage', palette: { primary: '#6B1E2C', secondary: '#F3E7D3', accent: '#C9A96E', bg: '#FBF6EC' }, fontPair: 'cormorant-inter', hero: 'waxseal',  motion: 'fade' },
  { id: 'jardin-anglais',   name: 'Jardin Anglais',   description: 'Vert mousse & illustrations botaniques', palette: { primary: '#3F5D45', secondary: '#F4EFE3', accent: '#B07A4A', bg: '#F8F4E9' }, fontPair: 'playfair-inter',  hero: 'botanical', motion: 'fade' },
  { id: 'arche-toscane',    name: 'Arche Toscane',    description: 'Terracotta & arches méditerranéennes',   palette: { primary: '#B8553A', secondary: '#F2E5D0', accent: '#7A4B2A', bg: '#FBF1E2' }, fontPair: 'italiana-inter',  hero: 'arch',      motion: 'reveal' },
  { id: 'polaroid-souvenirs', name: 'Polaroid Souvenirs', description: 'Cartes photo, ruban washi, esprit album', palette: { primary: '#2D3E50', secondary: '#FFF9F1', accent: '#E8A87C', bg: '#FFFCF6' }, fontPair: 'playfair-inter',  hero: 'polaroid',  motion: 'reveal' },
  { id: 'boheme-desert',    name: 'Bohème Désert',    description: 'Sable, rouille, macramé & pampa',         palette: { primary: '#A0522D', secondary: '#F5E6D3', accent: '#8B4513', bg: '#FAF0E0' }, fontPair: 'cormorant-inter', hero: 'boho',      motion: 'fade' },
  { id: 'cachet-postal',    name: 'Cachet Postal',    description: 'Style timbre vintage, par avion',         palette: { primary: '#1F3A5F', secondary: '#F5EFE0', accent: '#B91C1C', bg: '#F8F2E2' }, fontPair: 'cormorant-inter', hero: 'stamp',     motion: 'fade' },
  { id: 'mosaique-marrakech', name: 'Mosaïque Marrakech', description: 'Bleu majorelle & motifs géométriques', palette: { primary: '#1E5F8C', secondary: '#F5E9D0', accent: '#D97706', bg: '#FBF3DD' }, fontPair: 'italiana-inter',  hero: 'mosaic',    motion: 'zoom' },
  { id: 'aquarelle-pivoine', name: 'Aquarelle Pivoine', description: 'Lavis aquarellé, rose & vieux rose',    palette: { primary: '#B8556B', secondary: '#FCF1ED', accent: '#7A8B5C', bg: '#FFF7F4' }, fontPair: 'playfair-inter',  hero: 'watercolor', motion: 'fade' },

  // ----- Premium templates (haute couture, photo plein écran, animations soignées) -----
  { id: 'editorial-blanc',  name: 'Éditorial Blanc',  description: 'Magazine de luxe, espace, typographie fine — esprit éditorial',  palette: { primary: '#1A1A1A', secondary: '#FAFAF7', accent: '#A89272', bg: '#FFFFFF' }, fontPair: 'italiana-inter',  hero: 'editorial', motion: 'reveal',  tier: 'premium' },
  { id: 'cinema-doree',     name: 'Cinéma Dorée',     description: 'Photo cinématographique plein écran, dorures, lettres serif — élégance feutrée', palette: { primary: '#2C2620', secondary: '#F4EEE2', accent: '#C8A45C', bg: '#1F1A14' }, fontPair: 'cormorant-inter', hero: 'cinema',   motion: 'kenburns', tier: 'premium' },
  { id: 'noir-couture',     name: 'Noir Couture',     description: 'Noir profond, ivoire, accents or — minimalisme couture',         palette: { primary: '#0E0E0E', secondary: '#F2EBDD', accent: '#B8945A', bg: '#0A0A0A' }, fontPair: 'italiana-inter',  hero: 'noir',     motion: 'fade',     tier: 'premium' },

  // ----- Premium "Couture" — full standalone designs (own layout, photo plein écran) -----
  { id: 'ivory-elegance',   name: 'Candlelight',     description: 'Éditorial luxe — hero plein écran Ken Burns, doré chaleureux, multilingue', palette: { primary: '#B8935A', secondary: '#F5EFE5', accent: '#B8935A', bg: '#F5EFE5' }, fontPair: 'cormorant-inter', hero: 'ivory-elegance',   motion: 'kenburns', tier: 'premium', standalone: true },
  { id: 'midnight-garden',  name: 'Editorial',       description: 'Magazine de luxe — hero split, typo Italiana, galerie mosaïque, multilingue', palette: { primary: '#A89272', secondary: '#F8F5F0', accent: '#A89272', bg: '#FFFFFF' }, fontPair: 'italiana-inter',  hero: 'midnight-garden',  motion: 'reveal',   tier: 'premium', standalone: true },
  { id: 'blush-moderne',    name: 'Mediterranean',   description: 'Lumière méditerranéenne — blush & terracotta, arc décoratif, multilingue',   palette: { primary: '#C4866A', secondary: '#F0DDD5', accent: '#8B5E52', bg: '#FAF7F4' }, fontPair: 'playfair-inter',  hero: 'blush-moderne',    motion: 'reveal',   tier: 'premium', standalone: true },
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
    { name: 'Bordeaux',     primary: '#6B1E2C', secondary: '#F3E7D3', accent: '#C9A96E' },
    { name: 'Vert forêt',   primary: '#3F5D45', secondary: '#F4EFE3', accent: '#B07A4A' },
    { name: 'Terracotta',   primary: '#B8553A', secondary: '#F2E5D0', accent: '#7A4B2A' },
    { name: 'Bleu majorelle', primary: '#1E5F8C', secondary: '#F5E9D0', accent: '#D97706' },
    { name: 'Vieux rose',   primary: '#B8556B', secondary: '#FCF1ED', accent: '#7A8B5C' },
    { name: 'Vert émeraude', primary: '#0F7A3D', secondary: '#F1F7F2', accent: '#C9A96E' },
    { name: 'Vert sapin',    primary: '#0B6623', secondary: '#EFF4EC', accent: '#B8956A' },
    { name: 'Vert prairie',  primary: '#2E8B57', secondary: '#F2F8F1', accent: '#C9A96E' },
  ],
};

export function getTemplate(id: string): WeddingTemplate {
  return TEMPLATES.find(t => t.id === id) || TEMPLATES[0];
}
