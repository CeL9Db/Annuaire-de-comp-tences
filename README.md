# Annuaire de compétences

Application web et bot Discord qui recensent les compétences techniques de la
promo : qui maîtrise quelle technologie, et à quel niveau (de 1 à 5).
Projet AAW, sujet 7, Master 1 Informatique, Université de Poitiers.

**Groupe :** DVD · **Trigramme :** `dvd`

| Membre             | Partie principale          |
| ------------------ | -------------------------- |
| Dmytro Honcharenko | Serveur, connexion Discord |
| Dmytro Honcharenko | Bot Discord                |
| Vladyslav Rybak    | Données (Google Sheets)    |
| Dmytro Stremskyi   | Site (React)               |

## Fonctionnalités

**Site web**

- Annuaire des étudiants, filtrable par technologie et par niveau minimal.
- Fiche d'un étudiant : ses compétences et la date de dernière mise à jour.
- Connexion avec Discord (OAuth2), sans mot de passe local.
- Page « Mes compétences » : ajouter, modifier et retirer ses propres compétences.

**Administration**

- Ajouter et renommer des technologies ; supprimer celles qu'aucun étudiant n'utilise.
- Fusionner deux technologies en doublon.
- Modifier les compétences de n'importe quel étudiant, administrateurs compris.
- Déconnecter n'importe quel utilisateur (son token de session est supprimé).
- Super-administrateur : nommer ou retirer des administrateurs.

**Bot Discord** : voir [Commandes du bot](#commandes).

**Sécurité** : chaque connexion crée un token de session stocké dans la base,
avec une date d'expiration. Un token expiré est refusé par le site comme par le bot.

## Stack

| Partie | Technologies |
| ------ | ------------ |
| Client | React 19, React Router, TypeScript, Vite |
| Serveur | Node.js 24 ou 26, Express 5, TypeScript (exécuté sans build) |
| Données | Google Sheets via l'API Google (compte de service) |
| Connexion | Discord OAuth2 |

## Structure du dépôt

```
client/            site React (Vite, port 5173)
  src/routes/      une page par fichier : Annuaire, FicheEtudiant, MesCompetences, Admin
  src/admin/       composants de la page d'administration
  src/components/  composants réutilisables (LevelMeter…)
server/            API Express (port 3000)
  src/routes/      routes : auth.ts, api.ts, admin.ts
  src/middleware/  vérification de la session et des rôles
  src/store/       lecture et écriture du Google Sheet
  test/            tests du serveur
shared/            code commun au client et au serveur
  apiPaths.ts      toutes les URL de l'API
  types.ts         types des données (User, Skill, Student…)
  constants.ts     identifiants des rôles
```

Le dossier `shared/` garantit que le client et le serveur utilisent les mêmes
URL et les mêmes types.

## Installation

Prérequis : **Node.js 24 ou 26** (le serveur exécute le TypeScript directement).
Avec [fnm](https://github.com/Schniz/fnm) : `fnm install --use 26`.

```sh
npm install
cp .env.example .env     # puis le remplir, voir « Configuration »
npm run dev              # lance le serveur (3000) et le client (5173)
```

Ouvrir ensuite **http://localhost:5173**. Le port 3000 ne sert que l'API :
y ouvrir `/` affiche `Cannot GET /`, c'est normal.

| Commande | Rôle |
| -------- | ---- |
| `npm run dev` | serveur + client en mode développement |
| `npm test` | tests du serveur |
| `npm run test:sheets` | vérifie l'accès au Google Sheet (affiche le nombre de lignes par table) |
| `npm run -w server bot:deploy` | enregistre les commandes du bot Discord |
| `npm run -w server bot` | démarre le bot Discord |

## Configuration

Copier `.env.example` en `.env` et le remplir. Pour le Google Sheet :
`SHEET_ID` (la partie entre `/d/` et `/edit` dans le lien) et
`GOOGLE_KEY_FILE` (clé JSON du compte de service, chemin depuis la racine du
projet). Partager la table avec le `client_email` de la clé en éditeur.

Le Google Sheet a un onglet par table : `user`, `role`, `technologie`,
`skill`, `session`. Colonnes et types : `shared/types.ts`.

- L'onglet `user` doit avoir une colonne `date_update` : elle date le dernier
  retrait de compétence. Sans elle, un retrait ne compte pas comme mise à jour.
- Un étudiant a un seul niveau par technologie : mettre à jour la ligne
  existante au lieu d'en ajouter une.
- Saisir les IDs Discord au format **Texte brut**, sinon Sheets les arrondit.
- Fuseau de la table : **UTC** (1 h de moins que Paris en hiver, 2 h en été).

Vérifier l'accès : `npm run test:sheets` affiche le nombre de lignes des cinq tables.

## Bot Discord

Le bot lit et écrit le même Google Sheet que le site. En production, il démarre
avec le site (`index.js`) si `DISCORD_BOT_TOKEN` est renseigné. En
développement, `npm run dev` ne le lance pas : utiliser `npm run -w server bot`.
Ne pas le lancer en local pendant que la version hébergée tourne, sinon les deux
répondent aux mêmes commandes.

### Configuration

Dans `.env` :

| Variable            | Valeur                                                                                         |
| ------------------- | ---------------------------------------------------------------------------------------------- |
| `DISCORD_BOT_TOKEN` | Developer Portal → l'application → **Bot** → _Reset Token_                                     |
| `DISCORD_GUILD_ID`  | ID du serveur de test (Discord → Mode développeur → clic droit sur le serveur → _Copier l'ID_) |
| `BOT_PREFIX`        | Trigramme du groupe, obligatoire (`dvd` → `/dvd-skills`)                                       |

`DISCORD_CLIENT_ID` est celui de la connexion OAuth2 (même application).

Inviter le bot : Developer Portal → **OAuth2 → URL Generator**, scopes `bot`
et `applications.commands`, puis ouvrir l'URL et choisir le serveur.

```sh
npm run -w server bot:deploy   # enregistre les commandes (à relancer après les avoir modifiées)
npm run -w server bot          # démarre le bot en local
```

### Commandes

Chaque commande est préfixée par `BOT_PREFIX` : `/dvd-skills`, `/dvd-set`.

| Commande              | Paramètres                                                              | Effet                                                                       |
| --------------------- | ----------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| `/dvd-skills student` | `student` (obligatoire, autocomplété) : étudiant inscrit                | Compétences de l'étudiant et date de dernière mise à jour                   |
| `/dvd-skills tech`    | `technology` (obligatoire, autocomplété), `min_level` (1-5, facultatif) | Étudiants qui maîtrisent la technologie, au niveau minimal donné            |
| `/dvd-set`            | `technology` (obligatoire, autocomplété), `level` (1-5, obligatoire)    | Définit son propre niveau dans la technologie (réponse visible de soi seul) |

### Session

`/dvd-set` exige une session valide en base : se connecter d'abord sur le site.
« Se déconnecter » sur le site met fin à toutes les sessions de l'utilisateur,
sur tous ses navigateurs. Si le token a expiré ou a été supprimé (déconnexion
par l'utilisateur ou par un administrateur), le bot refuse la commande et
renvoie le lien de connexion. Les commandes de consultation sont publiques.

## Déploiement sur Hostinger

Le ZIP de déploiement contient le client déjà compilé dans `client/dist`.
Dans hPanel, ajouter une application Node.js distincte et importer le ZIP.

| Paramètre | Valeur |
| --- | --- |
| Runtime | Node.js 24.x |
| Framework preset | Other |
| Gestionnaire de paquets | npm |
| Racine | `./` |
| Build command | None |
| Output directory | Laisser vide |
| Entry file | `index.js` |

Dans les variables d’environnement de l’application, renseigner
`DISCORD_CLIENT_ID`, `DISCORD_CLIENT_SECRET`, `DISCORD_REDIRECT_URI`,
`SHEET_ID` et `GOOGLE_KEY_JSON`, puis, pour le bot, `DISCORD_BOT_TOKEN`,
`DISCORD_GUILD_ID` et `BOT_PREFIX`. `GOOGLE_KEY_JSON` contient le JSON
complet du compte de service sur une seule ligne. Garder les séquences
`\n` de la valeur `private_key`. Les valeurs réelles restent dans hPanel.

`DISCORD_REDIRECT_URI` doit correspondre à l’URL HTTPS de ce déploiement
suivie de `/auth/callback`. Ajouter la même URL dans Discord Developer Portal,
sous **OAuth2 → Redirects**. Le serveur lit le port fourni par l’hébergement.

Pour reconstruire après une modification du client, faire `npm ci` puis
`npm run build` avant de refaire le ZIP. Pour vérifier le démarrage localement,
renseigner `.env` et lancer `npm start` (démarre aussi le bot). Les journaux
affichent `Bot logged in as …` quand le bot est connecté.
