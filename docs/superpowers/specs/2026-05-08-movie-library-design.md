# Ma Cinéthèque — Design Spec

**Date:** 2026-05-08
**Stack:** Next.js + Supabase + TMDB API

---

## 1. Vue d'ensemble

Application web personnelle de gestion de collection DVD/Blu-ray/4K. L'utilisateur peut rechercher des films via TMDB, les ajouter à sa bibliothèque ou à sa liste de souhaits, les noter, et les filtrer/trier selon plusieurs critères.

---

## 2. Architecture

```
Navigateur
  └── Next.js App (React, App Router)
        ├── Pages : bibliothèque, liste de souhaits, détail film, connexion
        └── API Routes : proxy TMDB (cache clé API côté serveur)

Supabase
  ├── Auth : email/mot de passe
  └── PostgreSQL : collection de l'utilisateur

TMDB API
  └── Recherche, métadonnées, affiches (langue : FR avec fallback EN)
```

Le flux principal :
1. L'utilisateur cherche un film → Next.js appelle TMDB via une API Route
2. Les résultats s'affichent avec affiche + infos
3. L'utilisateur ajoute le film à sa bibliothèque ou liste de souhaits → enregistré dans Supabase
4. La bibliothèque affiche les films en récupérant les métadonnées TMDB à la volée (par `tmdb_id`)

---

## 3. Modèle de données

### Table `user_movies`

| Colonne | Type | Description |
|---|---|---|
| `id` | uuid | Clé primaire (généré auto) |
| `user_id` | uuid | Référence à `auth.users` (Row Level Security) |
| `tmdb_id` | integer | Identifiant du film sur TMDB |
| `status` | enum(`library`, `wishlist`) | Bibliothèque ou liste de souhaits |
| `rating` | integer (0–5, nullable) | Note personnelle, null = non noté |
| `added_at` | timestamptz | Date d'ajout (défaut : now()) |

Contrainte : `(user_id, tmdb_id)` unique — un film ne peut être ajouté qu'une fois par utilisateur.

Les métadonnées du film (titre, réalisateur, genre, synopsis, affiche) ne sont **pas stockées** — elles sont récupérées depuis TMDB à la volée. Un cache court (ISR Next.js ou cache en mémoire) limite les appels répétés.

### Row Level Security (Supabase)
Chaque utilisateur ne peut lire et modifier que ses propres lignes (`user_id = auth.uid()`).

---

## 4. Écrans

### 4.1 Bibliothèque (écran principal)

**Structure de la page :**
- **En-tête** : logo "Ma Cinéthèque" à gauche, icône compte à droite
- **Barre d'ajout** : champ de recherche TMDB + bouton "+ Ajouter"
- **Barre de navigation/filtres** (une seule ligne) :
  - Bouton "Bibliothèque" (actif) | Bouton "Souhaits"
  - Séparateur visuel
  - Filtre "Genre ▾" | Filtre "Réalisateur ▾" | Filtre "Titre A→Z ▾" (tri croissant/décroissant)
  - Bouton bascule ⊞/☰ (grille / liste) aligné à droite
- **Contenu** : grille ou liste selon le mode actif

**Mode grille :** affiches en format portrait, ratio 2:3, note en bas de l'affiche, titre + année en dessous.

**Mode liste :** petite vignette | titre + réalisateur + genre | note — une ligne par film.

### 4.2 Liste de souhaits

Même structure que la bibliothèque, avec le bouton "Souhaits" actif. Les films sans note affichent "—". Chaque film peut être déplacé vers la bibliothèque depuis la fiche détail.

### 4.3 Recherche & ajout

Déclenchée depuis la barre d'ajout. Affiche les résultats TMDB sous forme de liste :
- Affiche miniature | Titre (FR) | Année · Réalisateur | Genre
- Bouton "+ Ma bibliothèque" et bouton "♡ Souhaits" sur chaque résultat
- Si le film est déjà dans la collection, affiche son statut actuel à la place des boutons

### 4.4 Fiche détail d'un film

Accessible en cliquant sur n'importe quel film de la bibliothèque ou des souhaits.

Contenu :
- Affiche grande format
- Titre (FR + EN si différent)
- Année · Réalisateur · Durée
- Genres
- Synopsis (FR avec fallback EN)
- Note : étoiles cliquables 0–5 (clic sur étoile déjà sélectionnée = retirer la note)
- Actions : "Déplacer vers Souhaits/Bibliothèque" | "Supprimer de ma collection"

### 4.5 Authentification

- Page de connexion : email + mot de passe
- Page d'inscription : email + mot de passe + confirmation
- Gestion de session via Supabase Auth (JWT stocké en cookie HttpOnly via `@supabase/ssr`)
- Toutes les pages sont protégées par middleware Next.js — redirection vers `/login` si non connecté

---

## 5. Fonctionnalités de tri et filtres

- **Genre** : liste déroulante des genres présents dans la collection (extraits de TMDB)
- **Réalisateur** : liste déroulante des réalisateurs présents dans la collection
- **Titre** : tri alphabétique A→Z / Z→A
- Les filtres sont cumulables (genre + réalisateur + tri)
- Le tri par année (croissant/décroissant) est également disponible dans le sélecteur de tri

---

## 6. Gestion de la langue

TMDB supporte la localisation. Pour chaque appel :
- Langue primaire : `fr-FR`
- Fallback automatique : si le titre ou synopsis est vide en FR, afficher la version EN

---

## 7. Déploiement

- **Frontend** : Vercel (plan gratuit suffisant)
- **Base de données + Auth** : Supabase (plan gratuit suffisant pour usage personnel)
- **Variables d'environnement** : `TMDB_API_KEY`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`

---

## 8. Hors périmètre

- Format physique du support (DVD, Blu-ray, 4K) — non tracé
- Partage de bibliothèque entre utilisateurs
- Application mobile native
- Import/export de la collection
