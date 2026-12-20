// Avaliação offline da recuperação (sem custo de API): para cada pergunta de
// teste, verifica se o documento esperado aparece entre os k primeiros trechos.
// Uso: npm run eval
import { searchKnowledgeBase } from "../src/lib/kb";

const CASES: { q: string; doc: string }[] = [
  { q: "Com quanto tempo de antecedência preciso pedir férias?", doc: "rh-ferias" },
  { q: "Posso dividir minhas férias em 3 partes?", doc: "rh-ferias" },
  { q: "Quantos dias de licença paternidade eu tenho?", doc: "rh-ferias" },
  { q: "Tenho folga no dia do meu aniversário?", doc: "rh-ferias" },
  { q: "Qual o valor do vale-refeição?", doc: "rh-beneficios" },
  { q: "A empresa paga curso de pós-graduação?", doc: "rh-beneficios" },
  { q: "Tem auxílio para internet e energia em casa?", doc: "rh-beneficios" },
  { q: "Quantos dias por semana preciso ir ao escritório?", doc: "rh-trabalho-hibrido" },
  { q: "Como reservo uma mesa no escritório?", doc: "rh-trabalho-hibrido" },
  { q: "Como funciona a avaliação de desempenho e o PDI?", doc: "rh-avaliacao-desempenho" },
  { q: "Quando acontecem as promoções?", doc: "rh-avaliacao-desempenho" },
  { q: "Esqueci minha senha, como reseto?", doc: "ti-acesso-e-senhas" },
  { q: "Como configuro a VPN?", doc: "ti-acesso-e-senhas" },
  { q: "O MFA é obrigatório?", doc: "ti-acesso-e-senhas" },
  { q: "Roubaram meu notebook, o que faço?", doc: "ti-equipamentos" },
  { q: "Como peço um monitor extra?", doc: "ti-equipamentos" },
  { q: "Posso usar meu celular pessoal para acessar o e-mail?", doc: "ti-equipamentos" },
  { q: "Posso colar dados de um cliente no ChatGPT?", doc: "ti-seguranca-informacao" },
  { q: "Recebi um e-mail suspeito de phishing", doc: "ti-seguranca-informacao" },
  { q: "Quais ferramentas de IA generativa são aprovadas?", doc: "ti-seguranca-informacao" },
  { q: "Qual o limite de reembolso de hotel em São Paulo?", doc: "financeiro-reembolso-despesas" },
  { q: "Até quando posso pedir reembolso de uma despesa?", doc: "financeiro-reembolso-despesas" },
  { q: "Bebida alcoólica é reembolsável?", doc: "financeiro-reembolso-despesas" },
  { q: "Com quanta antecedência devo comprar passagem aérea?", doc: "financeiro-viagens" },
  { q: "Posso viajar de classe executiva?", doc: "financeiro-viagens" },
  { q: "Qual o SLA de um chamado P1?", doc: "operacoes-abertura-chamados" },
  { q: "Como abro um chamado para Facilities?", doc: "operacoes-abertura-chamados" },
  { q: "Um fornecedor quer me dar um presente de R$ 300, posso aceitar?", doc: "juridico-codigo-de-conduta" },
  { q: "Como faço uma denúncia anônima?", doc: "juridico-codigo-de-conduta" },
  { q: "O que é conflito de interesses?", doc: "juridico-codigo-de-conduta" },
  { q: "Sou novo, o que fazer no primeiro dia?", doc: "geral-onboarding" },
  { q: "O que é o programa buddy?", doc: "geral-onboarding" },
  { q: "Quais são os valores da empresa?", doc: "geral-sobre-a-empresa" },
  { q: "Onde ficam os escritórios da Aurora?", doc: "geral-sobre-a-empresa" },
];

let hit1 = 0;
let hit3 = 0;
let rr = 0;
const misses: string[] = [];

for (const c of CASES) {
  const docs = [...new Set(searchKnowledgeBase(c.q, { limit: 10 }).map((h) => h.docId))];
  const rank = docs.indexOf(c.doc);
  if (rank === 0) hit1++;
  if (rank >= 0 && rank < 3) hit3++;
  if (rank >= 0) rr += 1 / (rank + 1);
  if (rank !== 0) misses.push(`  [rank ${rank < 0 ? "—" : rank + 1}] ${c.q}  → esperado ${c.doc}, top1 ${docs[0] ?? "nenhum"}`);
}

const pct = (n: number) => `${((n / CASES.length) * 100).toFixed(1)}%`;
console.log(`Avaliação da busca — ${CASES.length} perguntas`);
console.log(`  hit@1: ${pct(hit1)}   hit@3: ${pct(hit3)}   MRR: ${(rr / CASES.length).toFixed(3)}`);
if (misses.length) console.log(`\nNão ficaram em 1º lugar:\n${misses.join("\n")}`);
