# Mode démo + visite guidée

## 1. Bouton « Utiliser en démo »
- Ajouter un bouton bien visible sur la page d'accueil (`Landing`) et sur les pages `Connexion` / `Inscription`.
- Au clic → appelle une nouvelle edge function `demo-create-session`.

## 2. Edge function `demo-create-session`
- Crée à la volée un utilisateur temporaire via `auth.admin.createUser` (email aléatoire `demo+<uuid>@nocesdecana.demo`, mot de passe random, email confirmé).
- Crée un mariage complet "Démo" rattaché à cet user, puis remplit en masse :
  - 200 invités (noms générés, RSVP variés, tables assignées)
  - Plans de table (~25 tables de 8) générés automatiquement
  - Menu complet (entrée / plat / dessert / boissons)
  - Tâches, budget, prestataires (lecture depuis l'admin), cagnotte, livre d'or, galerie (quelques photos), moodboard, journal
  - Page web publique configurée (slug `demo-<id>`, couleurs, textes)
- Marque le mariage `is_demo = true` et stocke `demo_expires_at = now() + 5 min`.
- Retourne `{ email, password, expires_at }`.

## 3. Connexion auto + compte à rebours
- Côté client, après réception : `supabase.auth.signInWithPassword(...)` puis redirection vers `/dashboard`.
- Bandeau flottant permanent « Mode démo — expire dans 04:59 » avec compte à rebours et bouton « Créer un vrai compte ».
- À expiration → `signOut` + redirection landing + toast.

## 4. Nettoyage des démos expirées
- Cron `pg_cron` toutes les minutes appelant une edge function `demo-cleanup` qui supprime les mariages `is_demo` expirés (cascade) + l'utilisateur auth associé.

## 5. Visite guidée (pop-ups flottants)
- Nouveau composant `GuidedTour` (driver.js-like, fait maison léger : overlay + tooltip ancré à un sélecteur).
- Étapes : Accueil dashboard → Invités → Plan de table → Menu → Budget → Prestataires → Ma page → Paramètres.
- Déclenchée automatiquement :
  - 1ère connexion d'un vrai utilisateur (flag `tour_completed` sur `weddings`, faux par défaut).
  - Toujours en mode démo (déclenché systématiquement).
- Bouton « Relancer la visite » dans Paramètres.
- Marquage `tour_completed = true` à la fin.

## Détails techniques
- Migration : ajouter `is_demo boolean`, `demo_expires_at timestamptz`, `tour_completed boolean` sur `weddings`.
- Edge functions avec `SUPABASE_SERVICE_ROLE_KEY` (déjà dispo).
- Génération des 200 invités via tableau de prénoms/noms FR.
- Composant `DemoBanner` monté dans `DashboardLayout`.
- Composant `GuidedTour` monté dans `DashboardLayout`, lit `wedding.tour_completed` / `is_demo`.

## Fichiers principaux
- `supabase/functions/demo-create-session/index.ts` (nouveau)
- `supabase/functions/demo-cleanup/index.ts` (nouveau)
- `supabase/migrations/...sql` (colonnes + cron)
- `src/components/demo/DemoButton.tsx`, `DemoBanner.tsx`
- `src/components/tour/GuidedTour.tsx`
- Modifs : `Landing.tsx`, `Connexion.tsx`, `Inscription.tsx`, `DashboardLayout.tsx`, `Settings.tsx`
