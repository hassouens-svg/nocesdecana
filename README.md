# Éternelle: Wedding Bliss

Tu vas construire un SaaS de mariage premium appelé "Éternelle".

Commence UNIQUEMENT par la Partie 1. Ne construis pas les autres 

modules maintenant — ils viendront dans des prompts séparés.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

STACK TECHNIQUE

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

React + TypeScript + Tailwind CSS + Supabase (auth, base de données, 

stockage fichiers, realtime) + Lovable (emails transactionnels).

Toute la base de données est sur Supabase avec Row Level Security 

activé sur toutes les tables.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

PHILOSOPHIE DESIGN

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Esthétique : luxe éditorial épuré. Grandes zones blanches, 

typographie raffinée, aucun encombrement. Chaque écran ressemble 

à une page de magazine de mariage haut de gamme. 

Palette par défaut : ivoire, blanc cassé, noir doux, touches dorées.

Police : Playfair Display pour les titres, Inter pour le corps.

Entièrement responsive mobile-first.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

BLOC A — LANDING PAGE MARKETING

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Crée la page d'accueil publique d'Éternelle sur la route "/".

Sections dans l'ordre :

1. NAVBAR

   - Logo "Éternelle" (typographie serif élégante)

   - Liens : Fonctionnalités / Tarifs / Témoignages

   - Bouton "Commencer gratuitement" (accent doré)

2. HERO

   - Titre principal : "Votre mariage, magnifiquement organisé"

   - Sous-titre : "Créez une page publique époustouflante, gérez 

     vos invités, votre budget et vos tâches — tout en un seul endroit."

   - CTA principal : "Créer mon mariage gratuitement"

   - CTA secondaire : "Voir un exemple"

   - Image de fond : belle photo de mariage (utilise unsplash.com)

   - Compte à rebours factice stylisé en dessous

3. APERÇU DES TEMPLATES

   - Titre : "10 templates conçus pour vous"

   - Affiche 4 aperçus de templates en carousel horizontal

   - Chaque carte montre le nom du template + palette de couleurs

   - Noms des 10 templates :

     1. Ivoire & Sauge

     2. Minuit Fleuri

     3. Côte Azur

     4. Blush Terrazzo

     5. Élopement en Forêt

     6. Soirée Art Déco

     7. Simplicité Nordique

     8. Garden Party

     9. Loft Urbain

     10. Glamour Riviera

4. FONCTIONNALITÉS CLÉS

   - 6 cartes icône + titre + description courte :

     • Page publique personnalisable

     • RSVP en ligne avec confirmation automatique

     • Gestion des invités des deux côtés

     • Budget et suivi des dépenses

     • Plan de table interactif

     • Galerie photo collaborative avec QR code

5. SECTION DIFFÉRENCIATION

   - Titre : "Ce que les autres ne font pas"

   - Liste de 5 points différenciants avec icônes :

     ✦ Enveloppe digitale animée pour les invitations

     ✦ Moodboard collaboratif validé à deux

     ✦ Détection alimentaire automatique dans le plan de table

     ✦ Galerie photos triée par IA (photos avec les mariés)

     ✦ Espace don/cagnotte personnalisable

6. TARIFS

   - 3 colonnes : Gratuit / Essentiel (9€/mois) / Premium (19€/mois)

   

   GRATUIT :

   - 1 template (Ivoire & Sauge)

   - Jusqu'à 30 invités

   - RSVP basique

   - Budget simple

   - Filigrane Éternelle sur la page publique

   ESSENTIEL — 9€/mois ou 79€ accès à vie :

   - Tous les 10 templates

   - Jusqu'à 150 invités

   - RSVP complet avec menus

   - Budget avancé

   - Enveloppe digitale animée

   - Emails automatiques stylisés

   - Aucun filigrane

   PREMIUM — 19€/mois ou 149€ accès à vie :

   - Tout l'Essentiel +

   - Invités illimités

   - Plan de table interactif

   - Galerie photo + QR code + tri IA

   - Liste de cadeaux & cagnotte dons

   - Moodboard collaboratif

   - Journal privé du couple

   - Espace prestataires

   - Export PDF de tout

   - Support prioritaire

7. TÉMOIGNAGES

   - 3 témoignages fictifs stylisés avec photo (unsplash), prénom, 

     ville et citation courte

8. CTA FINAL

   - Grande section avec fond sombre/doré

   - "Votre grand jour mérite le meilleur"

   - Bouton "Commencer maintenant — c'est gratuit"

9. FOOTER

   - Logo + tagline

   - Liens : CGU / Politique de confidentialité / Contact

   - Réseaux sociaux (icônes)

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

BLOC B — AUTHENTIFICATION

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Routes : /inscription  /connexion  /mot-de-passe-oublie

Page /inscription :

- Champs : Prénom Marié 1 / Prénom Marié 2 / Email / Mot de passe

- Champ : Date du mariage (date picker)

- Champ : Slug URL souhaité (eternelle.app/[slug]) avec vérification 

  disponibilité en temps réel

- Checkbox CGU

- Bouton "Créer notre mariage"

- Lien "Déjà un compte ? Se connecter"

- Auth via Supabase email/mot de passe

Page /connexion :

- Email + mot de passe

- Lien "Mot de passe oublié"

- Lien vers inscription

Page /mot-de-passe-oublie :

- Champ email + bouton "Recevoir le lien"

- Géré par Supabase Auth

Structure base de données Supabase à créer :

Table "weddings" :

- id (uuid, PK)

- slug (text, unique)

- partner1_name (text)

- partner2_name (text)

- email (text)

- wedding_date (date)

- plan (text : 'free' | 'essential' | 'premium')

- template_id (text)

- primary_color (text)

- secondary_color (text)

- font_pair (text)

- page_password (text, nullable)

- donation_text (text, nullable)

- donation_button_label (text, nullable)

- donation_url (text, nullable)

- created_at (timestamptz)

- user_id (uuid, FK vers auth.users)

Table "guests" :

- id (uuid, PK)

- wedding_id (uuid, FK)

- first_name (text)

- last_name (text)

- email (text)

- phone (text)

- side (text : 'partner1' | 'partner2')

- group_type (text : 'famille' | 'amis' | 'collegues' | 'autres')

- rsvp_status (text : 'confirmed' | 'declined' | 'pending' | 

  'no_response')

- guest_count (int)

- starter_choice (text)

- main_choice (text)

- dessert_choice (text)

- dietary (text[])

- message (text)

- table_id (uuid, nullable)

- created_at (timestamptz)

Table "tasks" :

- id (uuid, PK)

- wedding_id (uuid, FK)

- title (text)

- description (text)

- due_date (date)

- priority (text : 'high' | 'medium' | 'low')

- status (text : 'todo' | 'in_progress' | 'waiting' | 'done')

- assigned_to (text : 'partner1' | 'partner2' | 'vendor')

- category (text)

- created_at (timestamptz)

Table "budget_items" :

- id (uuid, PK)

- wedding_id (uuid, FK)

- category (text)

- vendor_name (text)

- estimated_amount (numeric)

- actual_amount (numeric)

- payment_status (text : 'none' | 'deposit' | 'balance' | 'paid')

- payment_due_date (date)

- notes (text)

- created_at (timestamptz)

Table "menus" :

- id (uuid, PK)

- wedding_id (uuid, FK)

- moment (text : 'dejeuner' | 'cocktail' | 'diner' | 'brunch')

- starters (jsonb)

- mains (jsonb)

- desserts (jsonb)

- dietary_options (text[])

Table "vendors" :

- id (uuid, PK)

- wedding_id (uuid, FK)

- name (text)

- service_type (text)

- contact_email (text)

- contact_phone (text)

- contract_amount (numeric)

- deposit_paid (numeric)

- payment_due_date (date)

- payment_status (text)

- notes (text)

- contract_url (text)

- satisfaction (int : 1-5)

- created_at (timestamptz)

Table "gallery_photos" :

- id (uuid, PK)

- wedding_id (uuid, FK)

- uploader_name (text)

- storage_path (text)

- is_approved (bool, default false)

- has_couple (bool, default false)

- ai_analyzed (bool, default false)

- uploaded_at (timestamptz)

Table "admins" :

- id (uuid, PK)

- email (text, unique)

- password_hash (text)

- created_at (timestamptz)

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

BLOC C — ONBOARDING POST-INSCRIPTION

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Route : /onboarding

Wizard en 4 étapes après inscription :

Étape 1 — Choix du template :

- Affiche les 10 templates en grille visuelle

- Chaque template montre un aperçu stylisé avec son nom et sa palette

- Sélection en un clic, aperçu live en temps réel à droite

Étape 2 — Palette & Polices :

- Affiche 5 palettes de couleurs pour le template sélectionné

- 3 paires de polices au choix

- Aperçu live du rendu

Étape 3 — Informations du mariage :

- Lieu de la cérémonie

- Lieu de la réception (si différent)

- Photo du couple (upload)

- Message d'accueil personnalisé

Étape 4 — Activation :

- Résumé de configuration

- Bouton "Lancer ma page de mariage"

- Redirige vers le dashboard principal

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

BLOC D — PAGE PUBLIQUE DU MARIAGE

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Route : /[slug]  (page publique accessible sans compte)

Si la page est protégée par mot de passe, afficher un écran élégant 

de saisie du mot de passe avant l'accès.

La page publique affiche dans l'ordre ces sections 

(chacune activable/désactivable depuis le dashboard) :

1. HERO

   - Photo du couple en plein écran

   - Prénom Marié 1 & Prénom Marié 2 en grand

   - Date du mariage formatée (ex : "Samedi 14 Juin 2026")

   - Compte à rebours animé multi-phases :

     → Si la date RSVP n'est pas passée : "Plus que X jours pour 

       confirmer votre présence"

     → Si la date RSVP est passée : "Plus que X jours avant le grand 

       jour !"

     → Si c'est le jour J : mode spécial "C'est aujourd'hui ! 🎉"

   - Bouton RSVP prominent

2. NOTRE HISTOIRE

   - Texte riche (configuré dans le dashboard)

   - Timeline visuelle des moments clés du couple

3. DÉTAILS DU MARIAGE

   - Carte avec icônes : date, heure cérémonie, lieu cérémonie

   - Carte : heure réception, lieu réception

   - Carte Google Maps intégrée (iframe)

4. PROGRAMME DE LA JOURNÉE

   - Timeline verticale : Cérémonie / Cocktail / Repas / Soirée

   - Heure + description de chaque moment

5. GALERIE PHOTOS

   - Grille masonry des photos uploadées

   - Lightbox au clic

6. SECTION DON / CAGNOTTE

   - Affichée uniquement si le couple a configuré un lien de paiement

   - Texte personnalisé par le couple (ex : "Participez à notre 

     voyage de noces")

   - Bouton avec label personnalisé (ex : "Faire un cadeau") 

     qui redirige vers l'URL configurée (PayPal, Leetchi, Lydia, 

     virement, etc.)

7. COMMENT VENIR

   - Texte libre + lien Google Maps

8. HÉBERGEMENTS

   - Liste libre de suggestions d'hôtels/gîtes avec liens

9. FAQ

   - Accordéon avec questions/réponses configurables

10. LIVRE D'OR

    - Formulaire : prénom + message + photo optionnelle

    - Affichage des messages approuvés en grille de cartes

    - (La modération se fait dans le dashboard)

11. RSVP (section dédiée ou bouton flottant)

    - Bouton permanent flottant en bas à droite sur mobile

Route : /[slug]/rsvp  (formulaire RSVP dédié)

Formulaire RSVP :

- Prénom + Nom

- Email

- Téléphone (optionnel)

- Présence : Oui / Non / Je ne sais pas encore

- Si Oui : nombre d'accompagnants

- Choix des menus (affichés dynamiquement selon la config du couple)

  → Entrée / Plat / Dessert avec les options configurées

- Régimes alimentaires (cases à cocher multiples) :

  Végétarien / Vegan / Sans gluten / Sans lactose / Halal / Kasher / 

  Allergie (champ texte libre)

- Message pour le couple

- Bouton "Confirmer ma présence"

Après soumission RSVP :

→ Page de confirmation élégante affichée ("Merci [prénom] ! 

  Nous avons hâte de vous voir !")

→ Email automatique envoyé à l'invité via Resend avec :

  - Design dans le style du template du couple

  - Prénom de l'invité en titre

  - Récapitulatif : statut de présence, menu choisi, régimes, 

    date, lieu, heure

  - Lien vers la page publique du mariage

→ Notification email envoyée au couple

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

ARRÊTE ICI.

La Partie 2 (dashboard couple) et la Partie 3 (admin + galerie IA) 

seront données dans des prompts séparés.

Concentre-toi sur la qualité visuelle et la solidité technique 

des éléments ci-dessus. Assure-toi que toutes les routes fonctionnent, 

que Supabase est correctement configuré avec toutes les tables listées, 

et que les emails transactionnels de lovable marchent(je vais configurer le domaien après)

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://nocesdecana.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/f4abb02f-5254-4a8d-a29e-0061e1353f4c).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
