// Ingestion : lit chatbot/knowledge/*.md → découpe → embeddings → table knowledge_base
// Lancement :  node --env-file=.env chatbot/ingest-knowledge.js   (depuis apps/backend)

import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PrismaClient } from '@prisma/client';
import { embed, toPgVector, checkOllama } from './ollama.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const KNOWLEDGE_DIR = path.resolve(__dirname, './knowledge');

const prisma = new PrismaClient();

/* ── Lecture du front-matter (l'en-tête entre --- des fichiers .md) ── */
function parseFrontMatter(raw) {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if (!match) return { meta: {}, body: raw };
  const meta = {};
  for (const line of match[1].split(/\r?\n/)) {
    const idx = line.indexOf(':');
    if (idx === -1) continue;
    meta[line.slice(0, idx).trim()] = line.slice(idx + 1).trim();
  }
  return { meta, body: raw.slice(match[0].length) };
}

/* ── Découpage en chunks par section "##" ── */
const MAX_CHUNK_CHARS = 2200;

function chunkMarkdown(body, title) {
  const withoutH1 = body.replace(/^#\s+.*\r?\n/, '').trim();
  const sections = withoutH1.split(/\r?\n(?=##\s)/).map((s) => s.trim()).filter(Boolean);

  const chunks = [];
  let buffer = '';

  for (const section of sections) {
    if (buffer && buffer.length + section.length > MAX_CHUNK_CHARS) {
      chunks.push(buffer);
      buffer = '';
    }
    if (section.length > MAX_CHUNK_CHARS) {
      if (buffer) { chunks.push(buffer); buffer = ''; }
      let part = '';
      for (const para of section.split(/\r?\n\r?\n/)) {
        if (part && part.length + para.length > MAX_CHUNK_CHARS) {
          chunks.push(part);
          part = '';
        }
        part += (part ? '\n\n' : '') + para;
      }
      if (part) chunks.push(part);
    } else {
      buffer += (buffer ? '\n\n' : '') + section;
    }
  }
  if (buffer) chunks.push(buffer);

  // Chaque chunk commence par le titre du document → le contexte est conservé
  return chunks.map((c) => `# ${title}\n\n${c}`);
}

/* ── Insertion d'un chunk avec son embedding ── */
async function insertChunk({ source, title, docType, keywords, chunkIndex, content, vector }) {
  await prisma.$executeRaw`
    INSERT INTO "knowledge_base"
      ("id", "source", "title", "docType", "keywords", "chunkIndex", "content", "embedding", "createdAt")
    VALUES
      (gen_random_uuid(), ${source}, ${title}, ${docType}, ${keywords},
       ${chunkIndex}, ${content}, ${toPgVector(vector)}::vector, now())
  `;
}

async function main() {
  console.log('── Ingestion de la base de connaissance ──');

  const status = await checkOllama();
  if (!status.ok) {
    console.error(`✗ Modèles Ollama manquants : ${status.missing.join(', ')}`);
    console.error('  → lancez : ollama pull nomic-embed-text');
    process.exit(1);
  }
  console.log('✓ Ollama opérationnel');

  const files = (await readdir(KNOWLEDGE_DIR)).filter(
    (f) => f.endsWith('.md') && f.toLowerCase() !== 'readme.md'
  );
  console.log(`✓ ${files.length} documents trouvés`);

  const deleted = await prisma.knowledgeBase.deleteMany();
  console.log(`✓ Table vidée (${deleted.count} anciens chunks)`);

  let total = 0;
  for (const file of files.sort()) {
    const raw = await readFile(path.join(KNOWLEDGE_DIR, file), 'utf8');
    const { meta, body } = parseFrontMatter(raw);
    const title = meta.titre || file;
    const chunks = chunkMarkdown(body, title);

    for (let i = 0; i < chunks.length; i++) {
      const vector = await embed(`${chunks[i]}\n\nMots-clés : ${meta.mots_cles || ''}`);
      await insertChunk({
        source: meta.source || file,
        title,
        docType: meta.type || 'document',
        keywords: meta.mots_cles || '',
        chunkIndex: i,
        content: chunks[i],
        vector,
      });
      total++;
    }
    console.log(`  • ${file} → ${chunks.length} chunks`);
  }
  console.log(`✓ Ingestion terminée : ${total} chunks indexés`);

  // Test final : une vraie recherche de similarité
  const probe = await embed('comment demander un accès VPN ?');
  const top = await prisma.$queryRaw`
    SELECT "title", "chunkIndex",
           1 - ("embedding" <=> ${toPgVector(probe)}::vector) AS similarity
    FROM "knowledge_base"
    ORDER BY "embedding" <=> ${toPgVector(probe)}::vector
    LIMIT 3
  `;
  console.log('── Test : "comment demander un accès VPN ?" ──');
  for (const row of top) {
    console.log(`  ${Number(row.similarity).toFixed(3)}  ${row.title} (chunk ${row.chunkIndex})`);
  }
}

main()
  .catch((err) => { console.error('✗ Échec :', err); process.exitCode = 1; })
  .finally(() => prisma.$disconnect());