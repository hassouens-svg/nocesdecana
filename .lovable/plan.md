
## Précision honnête sur la "Reconstruction IA photoréaliste"

Aucun modèle accessible (Gemini, GPT) ne génère de **vraie géométrie 3D** (mesh, GLTF) à partir de photos. Les outils qui font ça (NeRF, Gaussian Splatting, Luma AI, Polycam) demandent 50-200 photos + serveurs GPU dédiés + plusieurs minutes de calcul. Impossible à intégrer fiablement dans Lovable.

**Ce que je peux faire de réaliste avec tes 3 photos** (et qui rend très bien) :
1. L'IA (Gemini Vision) **analyse les 3 photos** pour estimer : dimensions approx de la salle, couleur des murs, du sol, position des fenêtres/portes, style général.
2. Je construis une **vraie salle 3D paramétrique** (murs, sol, plafond, fenêtres) aux dimensions estimées.
3. Tes **3 photos sont projetées comme textures sur les murs** correspondants → tu reconnais immédiatement ta salle quand tu navigues dedans.
4. Tu peux ajuster manuellement dimensions, couleurs, position des murs après l'auto-génération.

C'est le meilleur compromis "je reconnais ma salle" + "ça marche vraiment". Si tu veux du vrai photoréaliste pur, il faudra passer par Matterport ou Polycam à part.

## Plan technique

### 1. Stack 3D
Installer `@react-three/fiber@^8.18`, `@react-three/drei@^9.122`, `three@^0.160`. WebGPU non requis, WebGL classique suffit (compatible mobile + desktop).

### 2. Base de données
Nouvelle migration :
- Ajouter à `weddings` : `room_3d_config jsonb` (dimensions salle, photos murs, couleurs, fenêtres).
- Ajouter à `plan_tables` : `position_3d jsonb` (x, y, z), `rotation_3d numeric`, `width numeric`, `length numeric`, `radius numeric`, `seats jsonb` (positions chaises + numéros).
- Ajouter à `guests` : `seat_id text` (référence "table_id:seat_number").
- Bucket Storage `room-photos` pour les 3 photos.

### 3. Edge function `analyze-room-photos`
Appelle Gemini 2.5 Pro (vision) avec les 3 photos → renvoie JSON structuré : `{ width_m, length_m, height_m, wall_color, floor_color, wall_assignments: { north, south, east, west } }`.

### 4. Composant `Plan3DMode.tsx`
- Onglet "Mode 2D" / "Mode 3D" en haut de la page Plan de table (le mode 2D existant reste intact).
- **Étape 1** : upload 3 photos (vue d'entrée, vue depuis le fond, vue d'angle) → bouton "Analyser et générer la salle 3D".
- **Étape 2** : éditeur 3D plein écran avec :
  - Canvas R3F + `OrbitControls` (orbite, zoom, pan).
  - `<Room />` : murs paramétriques avec textures des photos en `meshBasicMaterial map=...`.
  - `<Table3D />` : forme ronde / rectangulaire / carrée, dimensions ajustables, chaises auto autour numérotées.
  - `TransformControls` de drei → drag & rotation directs en 3D sur la table sélectionnée.
  - Panneau latéral : forme, dimensions (largeur, longueur, diamètre), nombre de chaises, capacité.
  - Clic sur une chaise → popover pour assigner un invité (recherche dans la liste des confirmés non assignés).
- **Étape 3** : sauvegarde temps réel dans Supabase (`plan_tables.position_3d`, `guests.seat_id`).

### 5. Vue check-in mise à jour
Le check-in (`/checkin/:token`) affiche le numéro de siège en plus du nom de table.

### 6. Performance / mobile
- Limiter à 60fps, désactiver `antialias` sur mobile.
- Modèles de chaises = simples cylindres (pas de GLTF lourd).
- Lazy-load le mode 3D (import dynamique R3F) pour ne pas alourdir le bundle 2D.

## Ce qui reste identique
- Mode 2D actuel (liste invités + tables avec drag & drop) → **inchangé**, accessible via l'onglet "Mode liste".
- Lien check-in hôtesses, auto-assignation des confirmés, etc.

## Coût IA
~1 appel Gemini Vision par génération de salle (≈ 0,01-0,03 $). L'édition 3D ensuite est 100% locale, gratuite.

## Limites assumées
- La salle 3D ne sera pas "photoréaliste pure" — c'est une boîte 3D avec tes photos sur les murs. Reconnaissable et utilisable, pas un jumeau numérique.
- Pas d'objets décoratifs auto-détectés (estrade, piste de danse, bar) → tu peux les ajouter manuellement en Phase 2 si besoin.

OK pour partir là-dessus ?
