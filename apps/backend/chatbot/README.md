# Module Chatbot — Assistant IT (RAG)

Assistant conversationnel du portail DPG Connect. Il répond aux questions des
employés sur les procédures IT (quelle fiche remplir, étapes, circuits de
validation) en s'appuyant **uniquement** sur la base de connaissance interne.

## Comment ça marche (RAG)

1. Les documents markdown de `knowledge/` sont découpés en morceaux (chunks)
   et transformés en vecteurs (embeddings) stockés dans PostgreSQL (pgvector).
2. Quand un employé pose une question, elle est transformée en vecteur, et les
   passages les plus proches sont récupérés (similarité cosinus).
3. Le passage le plus pertinent + la question sont envoyés au modèle de langage
   (Ollama), qui rédige une réponse courte guidée par un prompt strict.
4. Pour les questions simples (« quelle fiche ? », « qui valide ? »), une
   réponse directe est extraite des documents sans appeler le modèle.
5. Si aucune similarité suffisante n'est trouvée (question hors sujet),
   un message de repli est renvoyé sans invention.

## Structure du dossier
chatbot/
├── knowledge/               # Base de connaissance (fichiers .md avec front-matter)
├── ingest-knowledge.js      # Script d'ingestion : md → chunks → embeddings → DB
├── ollama.js                # Client Ollama (embeddings + chat)
├── assistant.service.js     # Logique métier (recherche, prompt, conversations)
├── assistant.controller.js  # Contrôleurs Express
├── assistant.schema.js      # Validation Zod
├── assistant.routes.js      # Routes (protégées par authentification)
└── README.md

Côté frontend : `apps/frontend/src/chatbot/` (ChatPage, bouton flottant, API client).
Route : `/chatbot` (tout utilisateur connecté).

## Prérequis

- PostgreSQL avec l'extension **pgvector** (image Docker `pgvector/pgvector:pg16`)
- **Ollama** installé localement avec les modèles :
  - `ollama pull nomic-embed-text` (embeddings, 768 dimensions)
  - `ollama pull llama3.2:1b` (génération)

## Variables d'environnement (`apps/backend/.env`)

| Variable | Défaut | Rôle |
|---|---|---|
| `OLLAMA_URL` | `http://localhost:11434` | Adresse du serveur Ollama |
| `OLLAMA_EMBED_MODEL` | `nomic-embed-text` | Modèle d'embeddings |
| `OLLAMA_CHAT_MODEL` | `llama3.2:1b` | Modèle de génération |
| `OLLAMA_CHAT_MAX_TOKENS` | `500` | Longueur max d'une réponse |
| `OLLAMA_CHAT_TEMPERATURE` | `0.2` | Créativité (basse = factuel) |
| `ASSISTANT_TOP_K` | `3` | Nombre de passages récupérés |
| `ASSISTANT_MIN_SIMILARITY` | `0.45` | Seuil sous lequel on répond « je ne sais pas » |

## Base de données (modèles Prisma)

- `Conversation` — une discussion d'un utilisateur (titre = 1re question)
- `Message` — un message (rôle `USER` / `ASSISTANT` / `SYSTEM`)
- `KnowledgeBase` — un chunk de document avec son embedding `vector(768)`

## Mettre à jour la base de connaissance

1. Ajouter / modifier les fichiers `.md` dans `chatbot/knowledge/`
   (avec l'en-tête `titre / type / source / mots_cles` entre `---`).
2. Relancer l'ingestion (Docker + Ollama démarrés) :

```bash
cd apps/backend
node --env-file=.env chatbot/ingest-knowledge.js
```

Le script est idempotent : il vide la table et réingère tout. Il se termine
par un test de recherche qui affiche les meilleurs résultats.

## API (préfixe `/api/v1/assistant`, cookie de session requis)

| Méthode | Route | Rôle |
|---|---|---|
| POST | `/conversations` | Créer une conversation |
| GET | `/conversations` | Lister ses conversations |
| GET | `/conversations/:id/messages` | Historique d'une conversation |
| POST | `/conversations/:id/messages` | Poser une question → réponse |
| DELETE | `/conversations/:id` | Supprimer une conversation |
