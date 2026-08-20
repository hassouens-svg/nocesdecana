# Vidéo prestataires v4 + Espace Wedding Planner + Traçabilité des activités

Quatre chantiers distincts. Je les livre dans cet ordre.

## 1. Vidéo : mise en avant du plan d'épargne à deux

Avant la scène finale, ajout d'une nouvelle séquence (~10 s) centrée sur deux fonctionnalités phares :

- **Plan d'épargne à deux** : « Commencez à économiser ensemble », deux noms (mariée / marié), montant mensuel, durée, total à la date du mariage, cases cochées mois par mois, alerte de retard.
- **Le mobile en mouvement** : maquettes téléphone animées (parallaxe, inclinaison 3D légère, scroll interne des écrans, compteurs qui grimpent), rythme calé sur la musique.

Ajustements associés :
- Nouvelle voix off : les 7 segments existants sont complétés par un 8e segment (épargne) et le segment final est réécrit pour parler du mode démo + inscription prestataire.
- Nouveau mixage voix + musique, re-calage des durées de toutes les scènes.
- Écran de fin retravaillé (texte, hiérarchie, animation du bouton) pour correspondre exactement à la phrase finale.
- Rendu en `noces-de-cana-prestataires-v4.mp4`.

## 2. Troisième profil à l'inscription : organisateur / wedding planner

Sur `/inscription`, un troisième onglet à côté de « En couple » et « Je suis seul·e » : **Organisateur**.

- Champs : nom, prénom, société (optionnel), email, téléphone, mot de passe.
- À la création, le compte est marqué comme profil organisateur (nouveau rôle en base) et n'ouvre pas un mariage personnel mais un **espace organisateur**.
- Dans son espace : liste de ses mariages clients, création d'un mariage (noms des futurs mariés, date ou « date à définir »), accès au tableau de bord de chaque mariage, réglages du profil organisateur.
- En admin : possibilité de créer un mariage et de l'attribuer à un organisateur, et de voir quel organisateur suit quel mariage.

## 3. Documents : trace des modifications

Dans l'en-tête de chaque document (comptes rendus, fiches de mission) : « Modifié le JJ/MM à HH:MM par Prénom ». Mis à jour à chaque enregistrement.

## 4. Tableau de bord : flux d'activité complet

Nouveau bloc « Dernières activités » listant, du plus récent au plus ancien :
- invitations envoyées et réponses RSVP (accepté / refusé),
- documents créés ou modifiés,
- tâches créées, changées de statut, terminées,
- prestataires ajoutés / étapes franchies,
- versements du plan d'épargne, lignes de budget,
- souvenirs et messages du livre d'or.

Chaque ligne : icône, libellé lisible, auteur, horodatage relatif, lien vers l'élément. Mise à jour en temps réel.

## Détails techniques

- Base : table `wedding_activities` alimentée par triggers sur les tables concernées (guests, documents, tasks, vendors, savings, guestbook) + RLS scopée au mariage ; colonnes `updated_at` / `updated_by` sur les documents ; rôle `planner` dans `user_roles` et table de liaison organisateur ↔ mariage avec policies dédiées.
- Vidéo : nouvelle scène `VSavings` dans `remotion/src/scenes/`, maquettes téléphone animées via `interpolate`/`spring`, voix off régénérée segment par segment et remixée avec la piste musicale, durées recalées dans `VendorsVideo.tsx` et `Root.tsx`.
