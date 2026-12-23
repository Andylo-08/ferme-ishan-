# FERME ISHAN — Boutique en ligne et administration

Plateforme e-commerce complète pour **FERME ISHAN** (Niamey, Niger — quartier Koubia, à proximité de la Pharmacie SONUCI) avec catalogue dynamique, panier commercial, commande via WhatsApp et espace d'administration mobile-first (`/admin`).

## Fonctionnalités

- **Site public** : Accueil, Boutique (recherche, filtre par catégorie, tri par prix et disponibilité), Fiches produits détaillées, À propos, Contact.
- **Panier & Commande WhatsApp** : Gestion des quantités (contrôle du stock actif), livraison à Niamey ou retrait sur place, choix du moyen de paiement informatif (**NITA**, **AMANA**, **Espèces**), sélection du numéro WhatsApp (`+227 96 88 71 39` ou `+227 97 08 26 43`), génération automatique du message formaté et enregistrement optionnel de la demande.
- **Espace administrateur (`/admin`)** : Tableau de bord basé sur les données réelles, gestion complète des produits (ajout, édition, duplication, suppression, publication/dépublication, prix rapide, stock rapide, « Prix sur demande »), importation et réorganisation multi-photos avec compression automatique depuis smartphone (Android/iPhone) ou ordinateur, gestion des catégories, suivi des demandes de commande et paramètres de la ferme (incluant l'import du logo officiel).
- **Double mode de persistance** :
  - **Mode local intégré** (par défaut, sans configuration externe) : serveur Express + base SQLite (`data/ferme_ishan.db`) + stockage fichiers (`uploads/`).
  - **Mode Supabase** (recommandé pour un déploiement Vercel) : activé automatiquement dès que `VITE_SUPABASE_URL` et `VITE_SUPABASE_ANON_KEY` sont renseignées.

## Installation locale

```bash
npm install
cp .env.example .env
npm run dev
```

L'application est accessible sur `http://localhost:3000`.

### Première connexion administrateur (mode local)

Aucun mot de passe n'est inscrit dans le code source :

1. Ouvrez `/admin`.
2. Si `ADMIN_PASSWORD` n'est pas défini dans `.env`, un formulaire sécurisé de **première configuration** apparaît pour créer votre compte administrateur (mot de passe haché avec `scrypt` et sel aléatoire). Une fois créé, le formulaire se verrouille automatiquement.
3. En alternative, définissez `ADMIN_EMAIL` et `ADMIN_PASSWORD` dans vos variables d'environnement serveur.

## Configuration Supabase (Production)

1. Créez un projet sur [Supabase](https://supabase.com).
2. Ouvrez **SQL Editor** et exécutez l'intégralité du fichier `supabase/schema.sql`.
   - Crée les tables `categories`, `products`, `product_images`, `orders`, `farm_settings`, `admin_users`.
   - Active **Row Level Security (RLS)** (lecture publique limitée aux produits publiés/épuisés, écriture réservée aux administrateurs).
   - Crée le bucket de stockage public `product-images` (JPG/PNG/WebP, 8 Mo max).
   - Insère les 5 catégories initiales et les coordonnées officielles (aucun produit fictif).
3. **Créer le premier administrateur** :
   - Dans **Authentication → Users**, cliquez sur **Add user** et créez votre compte (e-mail + mot de passe fort).
   - Copiez l'UUID de l'utilisateur créé, puis exécutez dans **SQL Editor** :

```sql
insert into public.admin_users (user_id, email)
values ('REMPLACER-PAR-UUID', 'votre-email@exemple.com');
```

4. **Récupérer les clés** :
   - Dans **Project Settings → API**, copiez **Project URL** (`VITE_SUPABASE_URL`) et **anon public key** (`VITE_SUPABASE_ANON_KEY`).
   - **Ne copiez jamais la clé `service_role` dans le front-end.**

## Déploiement sur Vercel

1. Poussez le dépôt sur GitHub (le fichier `.gitignore` exclut `.env`, `data/` et `uploads/`).
2. Importez le projet sur [Vercel](https://vercel.com) (framework détecté : **Vite**, build : `npm run build`, sortie : `dist`).
3. Dans **Settings → Environment Variables**, ajoutez :
   - `VITE_SITE_URL` : votre domaine public (ex. `https://ferme-ishan.vercel.app`)
   - `VITE_SUPABASE_URL` : URL de votre projet Supabase
   - `VITE_SUPABASE_ANON_KEY` : clé publique `anon` Supabase
4. Lancez le déploiement. Le fichier `vercel.json` redirige automatiquement toutes les routes SPA (y compris `/admin`).
