// Indexa a base de conhecimento (knowledge/*.md) em um JSON estático.
// Roda antes de `dev` e `build` (scripts predev/prebuild), assim a aplicação
// não depende de leitura de disco em runtime (funciona em serverless/Vercel).
import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";

const ROOT = process.cwd();
const KB_DIR = path.join(ROOT, "knowledge");
const OUT = path.join(ROOT, "src", "generated", "kb.json");

const docs = [];
const chunks = [];

for (const file of fs.readdirSync(KB_DIR).filter((f) => f.endsWith(".md")).sort()) {
  const raw = fs.readFileSync(path.join(KB_DIR, file), "utf8");
  const { data, content } = matter(raw);
  const id = data.id ?? file.replace(/\.md$/, "");
  const doc = {
    id,
    title: data.title ?? id,
    area: data.area ?? "Geral",
    owner: data.owner ?? "",
    updated: data.updated ? String(data.updated instanceof Date ? data.updated.toISOString().slice(0, 10) : data.updated) : "",
    tags: data.tags ?? [],
    content: content.trim(),
  };
  docs.push(doc);

  // Chunking por seção (## heading). O texto antes do primeiro ## vira "Introdução".
  const sections = content.split(/^(?=## )/m);
  sections.forEach((section, i) => {
    const text = section.trim();
    if (!text) return;
    const headingMatch = text.match(/^## (.+)$/m);
    const heading = i === 0 && !text.startsWith("## ") ? "Introdução" : (headingMatch?.[1] ?? "Seção").trim();
    chunks.push({
      id: `${id}#${i}`,
      docId: id,
      docTitle: doc.title,
      area: doc.area,
      heading,
      text: text.replace(/^# .+$/m, "").trim(),
    });
  });
}

fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify({ docs, chunks }, null, 0));
console.log(`[kb] ${docs.length} documentos, ${chunks.length} trechos -> ${path.relative(ROOT, OUT)}`);
