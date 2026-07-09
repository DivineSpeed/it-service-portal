// Service de l'assistant : recherche dans la base de connaissance + génération de réponse.

import prisma from '../src/lib/prisma.js';
import { embed, toPgVector, chat } from './ollama.js';

const TOP_K = Number(process.env.ASSISTANT_TOP_K || 3);
const MIN_SIMILARITY = Number(process.env.ASSISTANT_MIN_SIMILARITY || 0.45);
const FALLBACK_MESSAGE = "Je n'ai pas trouvé une réponse fiable dans la base de connaissance. Merci de contacter le service informatique pour confirmer la procédure.";

/* ── Recherche des passages les plus proches de la question ── */
export async function retrieveContext(question) {
  const vector = await embed(question);
  const rows = await prisma.$queryRaw`
    SELECT "title", "source", "content",
           1 - ("embedding" <=> ${toPgVector(vector)}::vector) AS similarity
    FROM "knowledge_base"
    ORDER BY "embedding" <=> ${toPgVector(vector)}::vector
    LIMIT ${TOP_K}
  `;
  return rows;
}

/* ── Prompt système : le rôle et les règles du chatbot ── */
// Reçoit UNE SEULE ligne de contexte — le document le plus pertinent.
function buildSystemPrompt(bestRow) {
return `Tu es l'assistant IT de Poulina Group Holding / Dick.
Réponds UNIQUEMENT à partir du document ci-dessous. Une seule réponse courte, directe, en texte brut.

RÈGLES STRICTES :
- Ligne 1 : la fiche à remplir (UNE seule fiche, jamais deux).
- Ensuite : les étapes en tirets courts, SEULEMENT s'il y a une procédure. Maximum 5 tirets.
- Si la question demande juste une information (pas une procédure) : réponds en 1 ou 2 phrases, sans tirets.
- Texte brut uniquement. Zéro astérisque, zéro gras, zéro numéro.
- Ne décris jamais les champs du formulaire.
- Ne répète jamais la question.
- Si l'information est absente : "Je n'ai pas cette information. Contactez le service informatique."

EXEMPLE PARFAIT :
Question : je veux un accès internet
Réponse :
Vous devez remplir la fiche « Demande d'accès à Internet ».
- Remplissez et signez la fiche.
- Faites-la valider par votre chef hiérarchique.
- Transmettez-la à la Direction Générale.
- Après avis favorables, le service informatique active votre accès.
DOCUMENT :
${bestRow.content}`;
}

function getSection(content, heading) {
  const escapedHeading = heading.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern = new RegExp(`##\\s+${escapedHeading}\\s*\\n([\\s\\S]*?)(?=\\n##\\s+|$)`, 'i');
  return content.match(pattern)?.[1]?.trim() ?? '';
}

function getOrderedListItems(sectionContent) {
  return sectionContent
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => /^\d+\.\s+/.test(line))
    .map((line) => line.replace(/^\d+\.\s+/, '').trim());
}

function extractFormName(contextRow) {
  if (!contextRow) return '';

  const explicitForm = contextRow.content.match(/fiche\s+«\s*([^»]+?)\s*»/i)?.[1]?.trim();
  if (explicitForm) return explicitForm;

  return contextRow.title?.trim() ?? '';
}

function formatList(items) {
  if (items.length === 0) return '';
  if (items.length === 1) return items[0];
  if (items.length === 2) return `${items[0]} puis ${items[1]}`;
  return `${items.slice(0, -1).join(', ')}, puis ${items.at(-1)}`;
}

// Essaie plusieurs noms de sections pour trouver les étapes (chaque procédure les nomme différemment).
function extractSteps(content) {
  const sectionNames = [
    "Étapes pour l'employé",
    'Étapes',
    'Étapes pour le demandeur',
    'Procédure',
  ];
  for (const name of sectionNames) {
    const items = getOrderedListItems(getSection(content, name));
    if (items.length > 0) return items;
  }
  return [];
}

// Extrait les valideurs depuis n'importe quelle section « Circuit de validation ».
function extractValidators(content) {
  const sectionNames = [
    'Circuit de validation (processus standard)',
    'Circuit de validation (processus étendu VPN)',
    'Circuit de validation',
  ];
  for (const name of sectionNames) {
    const items = getOrderedListItems(getSection(content, name));
    if (items.length > 0) return items;
  }
  return [];
}

function buildRuleBasedAnswer(question, contextRows) {
  const bestRow = contextRows[0];
  if (!bestRow?.content) return null;

  const normalizedQuestion = question.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const formName = extractFormName(bestRow);
  const validationItems = extractValidators(bestRow.content);
  const stepItems = extractSteps(bestRow.content);

  if (/(quelle|quel)\s+(fiche|formulaire|demande|document)|fiche\s+remplir|formulaire\s+remplir/.test(normalizedQuestion)) {
    if (!formName) return null;
    return `Vous devez remplir la fiche « ${formName} ».`;
  }

  if (/qui\s+(doit\s+)?valider|qui\s+valide|validation|circuit/.test(normalizedQuestion)) {
    if (validationItems.length === 0) return null;
    const actors = validationItems.map((item) => item.split(':')[0].trim()).filter(Boolean);
    return `Votre demande doit être validée par ${formatList(actors)}.`;
  }

  if (/comment|que\s+faire|quelles?\s+etapes|procedure|demander|obtenir|avoir/.test(normalizedQuestion)) {
    // Si des étapes existent dans le document, on les utilise directement.
    if (stepItems.length > 0) {
      return stepItems.slice(0, 4).map((item, i) => `${i + 1}. ${item}`).join('\n');
    }

    // Sinon on reconstruit une réponse minimale à partir de la fiche + circuit.
    if (formName && validationItems.length > 0) {
      const lines = [`1. Remplissez la fiche « ${formName} ».`];
      const validators = validationItems.slice(0, 3).map((item) => item.split(':')[0].trim());
      validators.forEach((actor, i) => {
        lines.push(`${i + 2}. Faites valider par ${actor}.`);
      });
      return lines.join('\n');
    }

    return null;
  }

  return null;
}

function normalizeConversationTitle(question) {
  return question.replace(/\s+/g, ' ').trim().slice(0, 80);
}

function sanitizeAssistantAnswer(answer) {
  const cleaned = String(answer || '')
    .replace(/\r\n/g, '\n')
    .replace(/\*\*([^*]+)\*\*/g, '$1')   // **gras** → texte brut
    .replace(/\*([^*]+)\*/g, '$1')        // *italique* → texte brut
    .replace(/^reponse\s*:\s*/i, '')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/\n(?:sources?|références?|ressources?|documents?)\s*:\s*[\s\S]*$/i, '')
    .replace(/(?:^|\n)(?:sources?|références?|ressources?)\s*$/gim, '')
    .trim();

  return cleaned || FALLBACK_MESSAGE;
}

/* ── Conversations ── */
export async function createConversation(userId) {
  return prisma.conversation.create({ data: { userId } });
}

export async function listConversations(userId) {
  return prisma.conversation.findMany({
    where: { userId },
    orderBy: { lastMessageAt: 'desc' },
  });
}

export async function getMessages(conversationId, userId) {
  const conversation = await prisma.conversation.findFirst({
    where: { id: conversationId, userId },
  });
  if (!conversation) return null;
  return prisma.message.findMany({
    where: { conversationId },
    orderBy: { timestamp: 'asc' },
  });
}

export async function deleteConversation(conversationId, userId) {
  const conversation = await prisma.conversation.findFirst({
    where: { id: conversationId, userId },
    select: { id: true },
  });

  if (!conversation) return null;

  await prisma.conversation.delete({
    where: { id: conversationId },
  });

  return { id: conversationId };
}

/* ── Le cœur : traiter une question ── */
export async function processQuestion(conversationId, userId, question) {
  // 1. Vérifier que la conversation appartient bien à l'employé
  const conversation = await prisma.conversation.findFirst({
    where: { id: conversationId, userId },
  });
  if (!conversation) return null;

  // 2. Récupérer le contexte (recherche vectorielle)
  const contextRows = await retrieveContext(question);

  // 3. Si la question n'a aucun rapport avec la base de connaissance,
  //    on répond le message de repli sans appeler le modèle (rapide + zéro invention).
  const bestSimilarity = Number(contextRows[0]?.similarity ?? 0);
  let answer;

  if (bestSimilarity < MIN_SIMILARITY) {
    answer = FALLBACK_MESSAGE;
  } else {
    const directAnswer = buildRuleBasedAnswer(question, contextRows);

    if (directAnswer) {
      answer = directAnswer;
    } else {
      // 4. Appeler le modèle seulement si aucune réponse directe fiable n'a été trouvée.
      //    Chaque question est traitée indépendamment, SANS l'historique de la
      //    conversation : un petit modèle se laisse polluer par les anciens sujets
      //    et répond à côté quand on change de sujet dans la même conversation.
      answer = sanitizeAssistantAnswer(await chat([
        { role: 'system', content: buildSystemPrompt(contextRows[0]) },
        { role: 'user', content: question },
      ]));
    }
  }

  // 5. Enregistrer les deux messages + mettre à jour la conversation
  const [, assistantMessage] = await prisma.$transaction([
    prisma.message.create({
      data: { conversationId, role: 'USER', content: question },
    }),
    prisma.message.create({
      data: { conversationId, role: 'ASSISTANT', content: answer },
    }),
    prisma.conversation.update({
      where: { id: conversationId },
      data: {
        lastMessageAt: new Date(),
        // Le 1er message devient le titre de la conversation
        ...(conversation.title ? {} : { title: normalizeConversationTitle(question) }),
      },
    }),
  ]);

  // 6. Renvoyer uniquement la réponse : l'interface n'affiche plus les sources
  return {
    message: assistantMessage,
  };
}