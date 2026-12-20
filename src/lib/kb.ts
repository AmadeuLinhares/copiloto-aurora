// Base de conhecimento + busca lexical BM25 (sem dependências externas).
// A busca é exposta ao modelo como ferramenta (tool use): o próprio agente
// decide o que pesquisar, reformula a consulta e lê documentos completos.
import kbData from "@/generated/kb.json";

export type KbDoc = {
  id: string;
  title: string;
  area: string;
  owner: string;
  updated: string;
  tags: string[];
  content: string;
};

export type KbChunk = {
  id: string;
  docId: string;
  docTitle: string;
  area: string;
  heading: string;
  text: string;
};

export type SearchHit = KbChunk & { score: number };

const kb = kbData as { docs: KbDoc[]; chunks: KbChunk[] };

export const AREAS = ["RH", "TI", "Financeiro", "Operações", "Jurídico", "Geral"] as const;
export type Area = (typeof AREAS)[number];

const STOPWORDS = new Set(
  (
    "a o e é de da do das dos em no na nos nas um uma uns umas para por com sem que se ao aos à às " +
    "como qual quais quando onde quem meu minha meus minhas seu sua seus suas ele ela eles elas eu " +
    "você vocês nós isso isto esse essa este esta ou mas mais menos muito pra pro já tem ter ser " +
    "foi são está estão posso pode podem preciso devo fazer faço sobre também lhe me te"
  ).split(" "),
);

export function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function stem(token: string): string {
  // Stemming leve para português: remove plurais e sufixos comuns.
  if (token.length <= 4) return token;
  return token
    .replace(/(oes|aes)$/, "ao")
    .replace(/(mente|cao|coes)$/, "")
    .replace(/(s)$/, "");
}

export function tokenize(text: string): string[] {
  return normalize(text)
    .split(/[^a-z0-9$]+/)
    .filter((t) => t.length > 1 && !STOPWORDS.has(t))
    .map(stem);
}

// ---- Índice BM25 pré-computado em memória ----
const K1 = 1.4;
const B = 0.75;

const chunkTokens = kb.chunks.map((c) => tokenize(`${c.docTitle} ${c.heading} ${c.heading} ${c.text}`));
const avgLen = chunkTokens.reduce((s, t) => s + t.length, 0) / Math.max(chunkTokens.length, 1);
const docFreq = new Map<string, number>();
for (const tokens of chunkTokens) {
  for (const t of new Set(tokens)) docFreq.set(t, (docFreq.get(t) ?? 0) + 1);
}
const termFreqs = chunkTokens.map((tokens) => {
  const tf = new Map<string, number>();
  for (const t of tokens) tf.set(t, (tf.get(t) ?? 0) + 1);
  return tf;
});

function idf(term: string): number {
  const n = kb.chunks.length;
  const df = docFreq.get(term) ?? 0;
  return Math.log(1 + (n - df + 0.5) / (df + 0.5));
}

export function searchKnowledgeBase(query: string, opts: { area?: string; limit?: number } = {}): SearchHit[] {
  const terms = [...new Set(tokenize(query))];
  const limit = opts.limit ?? 5;
  const hits: SearchHit[] = [];

  kb.chunks.forEach((chunk, i) => {
    if (opts.area && chunk.area !== opts.area) return;
    const tf = termFreqs[i];
    const len = chunkTokens[i].length;
    let score = 0;
    for (const term of terms) {
      const f = tf.get(term) ?? 0;
      if (!f) continue;
      score += idf(term) * ((f * (K1 + 1)) / (f + K1 * (1 - B + (B * len) / avgLen)));
    }
    if (score > 0) hits.push({ ...chunk, score: Number(score.toFixed(3)) });
  });

  return hits.sort((a, b) => b.score - a.score).slice(0, limit);
}

export function getDocument(id: string): KbDoc | undefined {
  return kb.docs.find((d) => d.id === id);
}

export function listDocuments(area?: string): Omit<KbDoc, "content">[] {
  return kb.docs
    .filter((d) => !area || d.area === area)
    .map((d) => ({ id: d.id, title: d.title, area: d.area, owner: d.owner, updated: d.updated, tags: d.tags }));
}

export function kbStats() {
  return { documents: kb.docs.length, chunks: kb.chunks.length, areas: [...new Set(kb.docs.map((d) => d.area))] };
}
