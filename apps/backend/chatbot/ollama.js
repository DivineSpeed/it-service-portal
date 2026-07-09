// Client Ollama : embeddings (ingestion + recherche) et chat.

import http from 'node:http';
import https from 'node:https';

const OLLAMA_URL = process.env.OLLAMA_URL || 'http://localhost:11434';
const EMBED_MODEL = process.env.OLLAMA_EMBED_MODEL || 'nomic-embed-text';
const CHAT_MODEL = process.env.OLLAMA_CHAT_MODEL || 'llama3.2:1b';
const CHAT_TIMEOUT_MS = 10 * 60 * 1000;   // 10 min — un modèle local peut être lent à la 1re réponse
const EMBED_TIMEOUT_MS = 60 * 1000;
const CHAT_MAX_TOKENS = Number(process.env.OLLAMA_CHAT_MAX_TOKENS || 160);
const CHAT_TEMPERATURE = Number(process.env.OLLAMA_CHAT_TEMPERATURE || 0.2);
const CHAT_KEEP_ALIVE = process.env.OLLAMA_CHAT_KEEP_ALIVE || '15m';

export const EMBEDDING_DIM = 768;

async function ollamaRequest(path, payload, timeoutMs) {
  const url = new URL(path, OLLAMA_URL);
  const transport = url.protocol === 'https:' ? https : http;

  return new Promise((resolve, reject) => {
    const request = transport.request(
      url,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      },
      (response) => {
        let body = '';

        response.setEncoding('utf8');
        response.on('data', (chunk) => {
          body += chunk;
        });

        response.on('end', () => {
          const ok = response.statusCode >= 200 && response.statusCode < 300;
          if (!ok) {
            reject(new Error(`Ollama request failed (${response.statusCode}): ${body}`));
            return;
          }

          try {
            resolve(JSON.parse(body));
          } catch (error) {
            reject(new Error(`Invalid Ollama JSON response: ${error.message}`));
          }
        });
      }
    );

    request.setTimeout(timeoutMs, () => {
      request.destroy(new Error(`Ollama request timed out after ${timeoutMs}ms`));
    });

    request.on('error', reject);
    request.write(JSON.stringify(payload));
    request.end();
  });
}

/** Calcule l'embedding (vecteur de 768 nombres) d'un texte. */
export async function embed(text) {
  const data = await ollamaRequest('/api/embeddings', {
    model: EMBED_MODEL,
    prompt: text,
  }, EMBED_TIMEOUT_MS);

  if (!Array.isArray(data.embedding) || data.embedding.length !== EMBEDDING_DIM) {
    throw new Error(`Unexpected embedding size: ${data.embedding?.length}`);
  }
  return data.embedding;
}

/** Transforme un vecteur au format pgvector : '[0.1,0.2,...]' */
export function toPgVector(vector) {
  return `[${vector.join(',')}]`;
}

/** Appel au modèle de chat (rédige les réponses de l'assistant). */
export async function chat(messages) {
  const data = await ollamaRequest('/api/chat', {
    model: CHAT_MODEL,
    messages,
    stream: false,
    keep_alive: CHAT_KEEP_ALIVE,
    options: {
      temperature: CHAT_TEMPERATURE,
      num_predict: CHAT_MAX_TOKENS,
    },
  }, CHAT_TIMEOUT_MS);

  return data.message?.content?.trim() ?? '';
}

/** Vérifie qu'Ollama tourne et que les modèles sont installés. */
export async function checkOllama() {
  const res = await fetch(`${OLLAMA_URL}/api/tags`);
  if (!res.ok) throw new Error(`Ollama unreachable at ${OLLAMA_URL}`);
  const { models = [] } = await res.json();
  const names = models.map((m) => m.name);
  const missing = [EMBED_MODEL, CHAT_MODEL].filter(
    (m) => !names.some((n) => n === m || n.startsWith(`${m}:`))
  );
  return { ok: missing.length === 0, missing, available: names };
}