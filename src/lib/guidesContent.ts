// Contenu de référence pour l'onglet Guides, les astuces de page et l'assistant IA.
// Les médias (captures + vidéos) sont générés dans public/guides/.

export type Guide = {
  id: string;
  route: string;
  title: string;
  tagline: string;
  steps: string[];
  tips?: string[];
  shots: string[]; // chemins /guides/*.jpg
  video?: string; // chemin /guides/*.mp4
};

const shots = (id: string, n: number) =>
  Array.from({ length: n }, (_, i) => `/guides/${id}-${i + 1}.jpg`);

export const GUIDES: Guide[] = [
  {
    id: "accueil",
    route: "/dashboard",
    title: "Accueil",
    tagline: "Le pouls de votre mariage en un coup d'œil.",
    steps: [
      "Retrouvez vos indicateurs clés : invités confirmés, tâches restantes, budget consommé et compte à rebours jusqu'au jour J.",
      "Tous les chiffres se mettent à jour en temps réel : dès qu'un invité répond au RSVP ou qu'une tâche est terminée, les compteurs bougent sans recharger la page.",
      "Utilisez les raccourcis pour sauter directement à l'espace qui vous intéresse.",
    ],
    tips: ["Si un chiffre semble ancien, il se synchronise tout seul quelques secondes après la modification."],
    shots: shots("accueil", 1),
    video: "/guides/accueil.mp4",
  },
  {
    id: "invites",
    route: "/dashboard/invites",
    title: "Invités",
    tagline: "Votre liste d'invités, les RSVP et le check-in du jour J.",
    steps: [
      "Ajoutez vos invités un par un ou en masse, côté mariée, côté marié ou commun.",
      "Filtrez la liste par statut : Confirmés, En attente, Refusés — pratique pour relancer les retardataires.",
      "Pour chaque invité accompagné, précisez la relation (époux/épouse, fiancé(e), enfant…) grâce à la liste déroulante.",
      "Générez un QR code unique par invité : le jour J, scannez-le pour le check-in en une seconde.",
      "Les réponses RSVP de votre page publique arrivent ici automatiquement.",
    ],
    tips: [
      "Le message sur les enfants ou les accompagnants affiché aux invités se règle dans Paramètres.",
      "L'e-mail de l'invité est facultatif mais recommandé pour lui envoyer les confirmations.",
    ],
    shots: shots("invites", 1),
    video: "/guides/invites.mp4",
  },
  {
    id: "plan-de-table",
    route: "/dashboard/plan-de-table",
    title: "Plan de table",
    tagline: "Placez vos invités, dessinez votre salle, exportez pour vos prestataires.",
    steps: [
      "Créez vos tables et regroupez-les par catégories colorées (Famille, Amis, Collègues…) : le code couleur se retrouve partout, y compris sur le PDF.",
      "Glissez-déposez les invités depuis la colonne de gauche vers leur table. La zone des tables défile indépendamment : la liste des invités reste toujours visible.",
      "Passez en vue Disposition 2D pour dessiner la salle : déplacez les tables où vous voulez et ajoutez des formes libres (rectangles, ronds) redimensionnables avec du texte — piste de danse, scène, buffet…",
      "Importez un plan existant (Excel, PDF ou Word) : le système lit les colonnes, prend la première ligne comme nom de table et vérifie que chaque nom existe dans votre liste d'invités.",
      "Exportez le PDF : cochez « Garder les tables en ordre » pour une numérotation chronologique avec une page de garde récapitulant tables et couleurs par catégorie.",
    ],
    tips: [
      "L'import Excel lit chaque colonne verticalement : ligne 1 = nom de la table, lignes suivantes = invités, jusqu'à la première cellule vide.",
      "Les noms introuvables dans votre liste d'invités sont signalés avant validation — rien ne se perd.",
    ],
    shots: shots("plan-de-table", 2),
    video: "/guides/plan-de-table.mp4",
  },
  {
    id: "taches",
    route: "/dashboard/taches",
    title: "Tâches",
    tagline: "Un tableau Kanban par pôle pour ne rien oublier.",
    steps: [
      "Chaque pôle (Logistique, Décoration, Accueil…) a sa carte avec son responsable et sa mission principale.",
      "Cliquez sur un pôle pour voir uniquement ses tâches en mode Kanban : À faire, En cours, Terminé.",
      "Cochez plusieurs tâches à la fois pour les supprimer ou les traiter en masse.",
      "Importez un document Word ou PDF : l'IA identifie les actions et crée les tâches dans le bon pôle.",
      "Les actions insérées depuis un compte rendu ou une fiche de mission apparaissent ici automatiquement, rattachées au pôle du document.",
    ],
    tips: ["Une même action peut apparaître dans plusieurs pôles : la retirer d'un pôle ne la supprime pas des autres."],
    shots: shots("taches", 1),
    video: "/guides/taches.mp4",
  },
  {
    id: "deroule",
    route: "/dashboard/derouler",
    title: "Déroulé Jour J",
    tagline: "Cérémonie, logistique, vin d'honneur : chaque minute à sa place.",
    steps: [
      "Créez plusieurs déroulés (cérémonie, logistique, vin d'honneur, soirée…).",
      "Ajoutez des créneaux avec horaire, durée (calculée automatiquement), responsable et lieu.",
      "Réordonnez les créneaux par glisser-déposer, puis cliquez sur Enregistrer pour ne rien perdre.",
      "Importez un planning existant (Word, PDF) : l'IA reconstruit les créneaux.",
      "Exportez un PDF élégant et envoyez-le d'un clic à toutes vos équipes par e-mail.",
    ],
    shots: shots("deroule", 1),
    video: "/guides/deroule.mp4",
  },
  {
    id: "documents",
    route: "/dashboard/comptes-rendus",
    title: "Documents",
    tagline: "Comptes rendus et fiches de mission, organisés en dossiers.",
    steps: [
      "Vos documents sont rangés dans des dossiers : Comptes rendus et Fiches de mission sont créés par défaut, et vous pouvez ajouter vos propres dossiers.",
      "Dans un dossier, chaque nouveau document prend automatiquement le bon format : date et pôles pour un compte rendu ; responsable, mission principale et description pour une fiche de mission.",
      "L'éditeur propose deux colonnes : Besoins à gauche, Résultats à droite (bouton « Insérer des résultats »). Dans Résultats, insérez des tableaux et ajoutez/supprimez lignes et colonnes ; glissez le séparateur pour élargir une colonne.",
      "Le bouton « Insérer une action » crée une vraie tâche : si le document est rattaché à un pôle, la tâche rejoint ce pôle, peu importe la personne assignée.",
      "En bas d'une fiche rattachée à un pôle, vous voyez les tâches récentes de ce pôle uniquement.",
      "Exportez en PDF (la mise en page s'adapte au type de document) ou envoyez le document par e-mail à votre équipe.",
    ],
    tips: ["Vous pouvez aussi importer un compte rendu PDF existant : l'IA en extrait la date, les pôles et le contenu."],
    shots: shots("documents", 2),
    video: "/guides/documents.mp4",
  },
  {
    id: "budget",
    route: "/dashboard/budget",
    title: "Budget",
    tagline: "Dépenses, acomptes… et votre plan d'épargne intelligent.",
    steps: [
      "Centralisez vos dépenses par catégorie avec acomptes et soldes ; chaque ligne peut être liée à un prestataire.",
      "Créez un plan d'épargne : nom, participants (mariée, marié…), montant par mois, date de début et de fin — l'objectif total est calculé automatiquement.",
      "Chaque mois, cochez les versements effectués : le budget disponible se met à jour.",
      "En cas de retard de versement, une alerte vous le signale avant que ça ne déraille.",
      "Vous pouvez aussi gérer le budget manuellement, comme avant — les deux méthodes cohabitent.",
    ],
    shots: shots("budget", 1),
    video: "/guides/budget.mp4",
  },
  {
    id: "menus",
    route: "/dashboard/menus",
    title: "Menus",
    tagline: "Composez le dîner, du cocktail au dessert.",
    steps: [
      "Ajoutez entrées, plats et desserts, avec photos et options diététiques (végétarien, sans gluten…).",
      "Un mode Cocktail est disponible pour le vin d'honneur.",
      "Choisissez pour chaque élément s'il s'affiche sur la page publique d'invitation.",
      "Exportez le menu en PDF complet pour votre traiteur.",
    ],
    shots: shots("menus", 1),
  },
  {
    id: "prestataires",
    route: "/dashboard/prestataires",
    title: "Prestataires",
    tagline: "Une sélection de confiance, et vos propres pros.",
    steps: [
      "Parcourez les prestataires recommandés par notre équipe : lieux, traiteurs, photographes, fleuristes, DJ…",
      "Partagez le lien d'inscription à vos propres prestataires : ils remplissent leur fiche, vous la validez.",
      "Retrouvez les candidatures à valider dans l'espace d'administration.",
    ],
    shots: shots("prestataires", 1),
  },
  {
    id: "ma-page",
    route: "/dashboard/ma-page",
    title: "Ma Page",
    tagline: "La page publique de votre mariage, à votre image.",
    steps: [
      "Personnalisez couleurs, photos, programme, hébergement et FAQ.",
      "Cherchez une couleur par son nom (« terracotta », « sauge »…) au lieu de deviner un code.",
      "Activez le mode Mariage traditionnel : un rideau en pagne s'ouvre à l'arrivée des invités et des sections dédiées (Dot, Familles) s'ajoutent.",
      "La page est partagée à vos invités via un lien élégant : nocesdecana.app/votre-nom.",
    ],
    shots: shots("ma-page", 1),
    video: "/guides/ma-page.mp4",
  },
  {
    id: "galerie",
    route: "/dashboard/galerie",
    title: "Galerie & Souvenirs",
    tagline: "Les photos et messages de vos invités, triés par l'IA.",
    steps: [
      "Partagez le lien ou le QR code à vos invités : ils déposent leurs photos sans créer de compte.",
      "Chaque invité peut laisser soit une note audio, soit jusqu'à 3 photos, soit une vidéo de 10 secondes.",
      "L'IA trie automatiquement les photos (avec ou sans les mariés).",
      "Vous validez chaque souvenir avant qu'il n'apparaisse sur la page publique Souvenirs.",
      "Réglez la visibilité, la couverture et la phrase d'accueil des Souvenirs dans Paramètres.",
    ],
    shots: shots("galerie", 1),
    video: "/guides/galerie.mp4",
  },
  {
    id: "invitation",
    route: "/dashboard/invitation",
    title: "Invitation",
    tagline: "Une invitation digitale animée, palette et textes compris.",
    steps: [
      "Personnalisez votre invitation : image de palette, textes, programme.",
      "Votre palette s'affiche en grand dans la section logement de l'invitation.",
      "Les boutons Cagnotte et Liste de cadeaux apparaissent automatiquement si vous les avez configurés.",
      "L'accusé de réception RSVP arrive directement dans votre liste d'invités.",
    ],
    shots: shots("invitation", 1),
  },
  {
    id: "cadeaux",
    route: "/dashboard/cadeaux",
    title: "Cadeaux & Dons",
    tagline: "Liste de cadeaux et cagnotte de voyage de noces.",
    steps: [
      "Créez votre liste de cadeaux : les invités réservent ce qu'ils offrent, sans doublon.",
      "Ouvrez une cagnotte libre pour votre voyage de noces : la progression s'affiche en temps réel.",
      "Les boutons vers la cagnotte et la liste apparaissent sur votre page d'invitation, juste avant le livre d'or.",
    ],
    shots: shots("cadeaux", 1),
  },
  {
    id: "moodboard",
    route: "/dashboard/moodboard",
    title: "Moodboard",
    tagline: "Vos inspirations, validées à deux.",
    steps: [
      "Épinglez images et ambiances pour définir votre style.",
      "Validez ensemble les directions retenues.",
      "Partagez le moodboard avec vos prestataires (fleuriste, décorateur…) pour aligner tout le monde.",
    ],
    shots: shots("moodboard", 1),
  },
  {
    id: "journal",
    route: "/dashboard/journal",
    title: "Journal",
    tagline: "Le carnet intime de vos préparatifs.",
    steps: [
      "Notez les étapes, émotions et décisions au fil des mois.",
      "Relisez-vous après le grand jour : c'est votre histoire.",
    ],
    shots: shots("journal", 1),
  },
  {
    id: "livre-or",
    route: "/dashboard/livre-dor",
    title: "Livre d'or",
    tagline: "Les mots doux de vos invités, modérés par vous.",
    steps: [
      "Vos invités laissent un message avant ou après la cérémonie.",
      "Modérez les messages : rien ne s'affiche sans votre accord.",
      "Épinglez les plus beaux messages pour les mettre en avant.",
    ],
    shots: shots("livre-or", 1),
  },
  {
    id: "parametres",
    route: "/dashboard/parametres",
    title: "Paramètres",
    tagline: "Votre compte et les réglages fins de l'expérience invité.",
    steps: [
      "Gérez vos noms, la date du mariage et la date limite RSVP.",
      "Rédigez les messages affichés aux invités : enfants non conviés, précision sur les accompagnants — chacun s'active d'une case à cocher.",
      "Réglez la visibilité et l'apparence de la page Souvenirs.",
      "Retrouvez la section Guides & aide pour relancer la visite guidée ou réafficher les astuces.",
    ],
    shots: shots("parametres", 1),
  },
];

// Astuces contextuelles affichées en petit pop-up à la première visite d'une page.
export type PageHintContent = {
  title: string;
  points: string[];
  guide: string; // id de guide pour « En savoir plus »
};

export const PAGE_HINTS: Record<string, PageHintContent> = {
  "/dashboard": {
    title: "Votre tableau de bord",
    points: [
      "Les compteurs (invités, tâches, budget) se mettent à jour en temps réel.",
      "Le compte à rebours suit la date définie dans Paramètres.",
    ],
    guide: "accueil",
  },
  "/dashboard/invites": {
    title: "Gérer vos invités",
    points: [
      "Filtrez par statut pour relancer les invités sans réponse.",
      "Chaque invité a un QR code unique pour le check-in du jour J.",
      "Pour un accompagnant, précisez la relation (époux, fiancée, enfant…).",
    ],
    guide: "invites",
  },
  "/dashboard/plan-de-table": {
    title: "Composer votre plan de table",
    points: [
      "Glissez les invités depuis la colonne de gauche vers leur table.",
      "Vue Disposition 2D : dessinez la salle et ajoutez des formes (piste de danse…).",
      "Importez un Excel existant : les noms sont vérifiés automatiquement.",
    ],
    guide: "plan-de-table",
  },
  "/dashboard/taches": {
    title: "Piloter vos tâches",
    points: [
      "Cliquez sur un pôle pour ne voir que ses tâches en mode Kanban.",
      "Cochez plusieurs tâches pour une action groupée.",
      "Importez un document : l'IA en extrait les actions.",
    ],
    guide: "taches",
  },
  "/dashboard/derouler": {
    title: "Préparer le déroulé",
    points: [
      "Réordonnez les créneaux par glisser-déposer puis cliquez Enregistrer.",
      "Exportez le PDF et envoyez-le à vos équipes en un clic.",
    ],
    guide: "deroule",
  },
  "/dashboard/comptes-rendus": {
    title: "Vos documents",
    points: [
      "Comptes rendus et Fiches de mission sont rangés en dossiers.",
      "« Insérer une action » crée une vraie tâche rattachée au pôle du document.",
      "« Insérer des résultats » ouvre une seconde colonne avec tableaux modifiables.",
    ],
    guide: "documents",
  },
  "/dashboard/budget": {
    title: "Suivre votre budget",
    points: [
      "Créez un plan d'épargne : mensualités, participants, alertes de retard.",
      "Chaque dépense peut être liée à un prestataire.",
    ],
    guide: "budget",
  },
  "/dashboard/menus": {
    title: "Composer le menu",
    points: [
      "Photos et options diététiques pour chaque plat.",
      "Choisissez ce qui s'affiche sur l'invitation, puis exportez le PDF.",
    ],
    guide: "menus",
  },
  "/dashboard/prestataires": {
    title: "Vos prestataires",
    points: [
      "Parcourez la sélection de confiance de l'équipe.",
      "Partagez le lien d'inscription à vos propres prestataires.",
    ],
    guide: "prestataires",
  },
  "/dashboard/ma-page": {
    title: "Personnaliser votre page publique",
    points: [
      "Cherchez les couleurs par leur nom, sans code.",
      "Le mode Mariage traditionnel ajoute le rideau en pagne et les sections Dot & Familles.",
    ],
    guide: "ma-page",
  },
  "/dashboard/galerie": {
    title: "Galerie & souvenirs",
    points: [
      "Les invités déposent photos, note audio ou vidéo de 10 s via QR code.",
      "Vous validez chaque souvenir avant publication.",
    ],
    guide: "galerie",
  },
  "/dashboard/invitation": {
    title: "Votre invitation",
    points: [
      "Palette, textes et programme sont personnalisables.",
      "Cagnotte et liste de cadeaux s'affichent automatiquement si configurées.",
    ],
    guide: "invitation",
  },
  "/dashboard/cadeaux": {
    title: "Cadeaux & cagnotte",
    points: [
      "Les invités réservent un cadeau ou participent librement à la cagnotte.",
      "La progression de la cagnotte s'affiche sur votre page publique.",
    ],
    guide: "cadeaux",
  },
  "/dashboard/livre-dor": {
    title: "Le livre d'or",
    points: [
      "Modérez chaque message avant publication.",
      "Épinglez vos messages préférés.",
    ],
    guide: "livre-or",
  },
  "/dashboard/parametres": {
    title: "Les réglages",
    points: [
      "Activez les messages RSVP (enfants, accompagnants) d'une case à cocher.",
      "Relancez la visite guidée depuis la section Guides & aide ci-dessous.",
    ],
    guide: "parametres",
  },
};
