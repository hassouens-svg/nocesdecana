# Plan — Installation app, notifications & emails transactionnels

## 1. PWA installable (Landing + popup après connexion)

**Manifest & icônes**
- `public/manifest.webmanifest` : name "Noces de Cana", short_name, theme_color (or/ivoire de la charte), background_color, display `standalone`, start_url `/`, icônes 192/512 (générées depuis le logo existant).
- Tags `<link rel="manifest">`, `<meta name="theme-color">`, `apple-touch-icon` ajoutés dans `index.html`.

**Composant `InstallAppButton`** (Landing) — texte "Installer l'application"
1. Modale : choix **iPhone** / **Android**.
2. Android : déclenche l'event `beforeinstallprompt` capturé en mémoire → installation native automatique. Fallback : instructions menu navigateur.
3. iPhone : tutoriel étape par étape illustré (Partager → Sur l'écran d'accueil → Ajouter).
4. Encadré explicatif : "Installer l'app permet de recevoir des notifications natives quand votre équipe avance sur les tâches ou pour vous alerter d'événements importants."

**Popup post-connexion** (`PostLoginInstallPrompt`)
- Affiché 1× après première connexion (flag `prompted_install` en localStorage + colonne `weddings.install_prompted`).
- Propose : Installer l'app + Activer les notifications.

## 2. Notifications natives (Web Push)

**Backend**
- Nouvelle table `push_subscriptions` (user_id, endpoint, p256dh, auth, created_at) + RLS user-scoped + GRANT.
- Nouvelle table `notification_preferences` (user_id, task_updates bool, task_assigned bool, rsvp_received bool, reminders bool, …) + RLS + GRANT.
- Secret VAPID : `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` (demandés via add_secret).
- Edge function `push-subscribe` : enregistre la souscription.
- Edge function `push-send` : envoie via web-push (utilise `npm:web-push`).
- Service worker `public/sw.js` minimal : gère `push` event + `notificationclick`.

**Frontend**
- Hook `useWebPush` : `register()`, `requestPermission()`, `subscribe()`.
- Page Settings : section "Notifications" avec switches par type + bouton **Tester** (envoie une notif test via edge function).
- Déclencheurs : à l'assignation d'une tâche (`tasks.member_id` update/insert) → trigger DB ou côté client appelle `push-send`. À l'avancement d'une tâche → notif aux propriétaires du mariage.

## 3. Emails transactionnels

**Infra** : déjà en place (`send-transactional-email`, queue, domaine `notify.my-events-church.org`). Sender name passé à **"Noces de Cana"**, from `noreply@…`.

**Nouveau template `rsvp-noces-confirmation.tsx`**
- Header : photo principale des mariés (depuis `weddings.cover_photo_url`) + noms format "Claire & Julien".
- Couleurs charte (or `#C9A961`, ivoire `#FAF7F2`, noir doux).
- Corps : remerciement, détails événement (date, lieu, table).
- Identifiant personnel (généré : `NDC-<short_uid>`, stocké dans `guests.personal_code`).
- QR code en bas (image générée via `https://api.qrserver.com/v1/create-qr-code/?data=…` pointant vers la page de check-in du guest).
- Footer : "Confirmation au mariage de Claire & Julien".

**Nouveau template `task-assigned.tsx`**
- Header Noces de Cana + couple.
- Corps : "Une nouvelle tâche vous a été attribuée" + titre, description, deadline, lien vers la page membre (`/equipe/<token>`).

**Déclencheurs**
- `RsvpPage` : après confirmation, invoke `send-transactional-email` avec template `rsvp-noces-confirmation`. Génère `personal_code` si absent.
- Page `Tasks` : à l'attribution (`member_id` set), invoke `send-transactional-email` avec template `task-assigned` vers l'email du membre.

**Registry** : ajout des 2 templates dans `_shared/transactional-email-templates/registry.ts`.

## 4. Migrations DB
```sql
-- push subscriptions
CREATE TABLE public.push_subscriptions(...);
GRANT … TO authenticated, service_role;
ALTER TABLE … ENABLE RLS;
CREATE POLICY … (auth.uid() = user_id);

-- notification preferences (1 row par user, défaut tout activé)
CREATE TABLE public.notification_preferences(...);

-- guests.personal_code
ALTER TABLE public.guests ADD COLUMN personal_code text UNIQUE;

-- weddings.install_prompted (optionnel — peut rester en localStorage)
```

## 5. Fichiers créés / modifiés

**Créés**
- `public/manifest.webmanifest`, `public/sw.js`, icônes PNG
- `src/components/install/InstallAppButton.tsx`, `InstallInstructionsModal.tsx`, `PostLoginInstallPrompt.tsx`
- `src/hooks/useWebPush.ts`
- `src/components/settings/NotificationSettings.tsx`
- `supabase/functions/push-subscribe/index.ts`, `push-send/index.ts`
- `supabase/functions/_shared/transactional-email-templates/rsvp-noces-confirmation.tsx`
- `supabase/functions/_shared/transactional-email-templates/task-assigned.tsx`
- Migration SQL

**Modifiés**
- `index.html` (manifest + meta)
- `src/pages/Landing.tsx` (bouton Installer)
- `src/components/dashboard/DashboardLayout.tsx` (popup post-login)
- `src/pages/dashboard/Settings.tsx` (section notifications)
- `src/pages/RsvpPage.tsx` (envoi email + code perso)
- `src/pages/dashboard/Tasks.tsx` (envoi email à l'assignation)
- `supabase/functions/_shared/transactional-email-templates/registry.ts`
- `supabase/functions/send-transactional-email/index.ts` (SITE_NAME → "Noces de Cana")

## Question pour démarrer
Pour activer les notifications natives, j'ai besoin de générer une paire de clés **VAPID** (standard Web Push). Je peux les générer automatiquement et te demander de les stocker — ok ?
