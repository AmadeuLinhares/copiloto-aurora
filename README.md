# ✦ Copiloto Aurora — Copiloto Corporativo com IA Generativa

> Assistente corporativo inteligente: colaboradores perguntam em linguagem natural e recebem respostas
> fundamentadas nos documentos internos da empresa, com **citação de fontes**, **agentes especializados**,
> **histórico de conversas**, **resumos** e **recomendações** — construído com desenvolvimento assistido por IA.

**▶️ Demonstração:** o vídeo pitch (`video-pitch-copiloto-aurora.mp4`, entregue junto com este repositório) mostra a aplicação funcionando de ponta a ponta. Para rodar localmente, veja [Como executar](#-como-executar-ou-acessar).

**🎥 Vídeo pitch:** `<link do vídeo>` · **📄 Parte teórica:** [docs/PARTE_TEORICA.md](docs/PARTE_TEORICA.md) · **🧪 Evidências de IA:** [docs/EVIDENCIAS_IA.md](docs/EVIDENCIAS_IA.md)

---

## 📌 Descrição da aplicação

A **Aurora Tech Soluções** (empresa fictícia, ~420 colaboradores) tem políticas, procedimentos e guias
espalhados em vários lugares. O **Copiloto Aurora** centraliza esse conhecimento em uma interface de chat:

| Funcionalidade | Como funciona |
|---|---|
| 💬 **Consulta em linguagem natural** | O colaborador pergunta como falaria com um colega: _"Roubaram meu notebook, o que faço?"_ |
| 🧭 **Agentes especializados** | Um roteador (Claude Haiku 5.5) classifica a pergunta e aciona o especialista: RH, TI & Segurança, Financeiro, Operações & Compliance ou Geral |
| 🔎 **RAG agêntico** | O especialista (Claude Opus 5.5) **decide sozinho** quando e como buscar, usando ferramentas (tool use): `search_knowledge_base`, `read_document`, `list_documents` |
| 📄 **Fontes citadas** | Cada resposta cita os documentos usados (`[rh-ferias]`); um clique abre o documento original |
| 📝 **Resumos com IA** | Qualquer documento da base pode ser resumido (TL;DR, pontos-chave, passo a passo, atenção) |
| 💡 **Recomendações** | Após cada resposta, 3 perguntas de acompanhamento sugeridas pela IA |
| 🕘 **Histórico de conversas** | Conversas salvas no navegador, com retomada de contexto (multi-turno) |
| 🔌 **Servidor MCP** | A mesma base é exposta via Model Context Protocol para Claude Code, Claude Desktop e IDEs |
| 🧪 **Avaliação** | Script de avaliação offline da busca (hit@1, hit@3, MRR) |

### Arquitetura

```mermaid
flowchart LR
    U[Colaborador] -->|pergunta| UI[Interface Next.js]
    UI -->|POST /api/chat| R{Roteador<br/>Claude Haiku 5.5<br/>saída estruturada}
    R -->|rh / ti / financeiro<br/>compliance / geral| A[Agente especialista<br/>Claude Opus 5.5]
    A <-->|tool use| T1[search_knowledge_base]
    A <-->|tool use| T2[read_document]
    A <-->|tool use| T3[list_documents]
    T1 & T2 & T3 --> KB[(Base de conhecimento<br/>13 docs · 106 trechos<br/>índice BM25)]
    A -->|resposta em streaming<br/>+ citações| UI
    A --> S[Sugestões<br/>Claude Haiku 5.5] --> UI
    KB --> MCP[Servidor MCP<br/>stdio] --> CC[Claude Code / Desktop]
```

**Por que RAG agêntico (e não "colar tudo no prompt")?** O agente pode fazer várias buscas, reformular
consultas, ler o documento inteiro quando precisa de uma tabela e combinar áreas diferentes
(ex.: _"vou viajar a SP, quanto posso gastar com hotel e como peço reembolso?"_ → busca em Viagens **e** Reembolso).
Isso escala para centenas de documentos sem estourar a janela de contexto.

---

## 🧰 Tecnologias utilizadas

| Camada | Tecnologia |
|---|---|
| Front-end | Next.js 16 (App Router), React 19, Tailwind CSS 4, react-markdown |
| Dados e formulários | **TanStack React Query** (catálogo e documentos em cache, `useMutation` para perguntas e resumos), **React Hook Form** (campo de pergunta e filtro), **Zod** (esquemas compartilhados entre front-end e API) |
| Back-end | Route Handlers do Next.js (Node.js), streaming NDJSON |
| IA (produto) | Claude API via `@anthropic-ai/sdk` — **Claude Opus 5.5** (agente), **Claude Haiku 5.5** (roteador e sugestões); tool runner, saídas estruturadas (Zod), prompt caching, fallback de recusa no servidor |
| Busca | BM25 implementado em TypeScript, com normalização de acentos e stemming leve para português |
| Integração | Model Context Protocol (`@modelcontextprotocol/sdk`) |
| Deploy | Pronto para Vercel (opcional) |

## 🤖 Ferramentas de IA utilizadas no desenvolvimento

| Ferramenta | Uso no projeto |
|---|---|
| **Claude Code** (CLI, Claude Opus 5.5) | Par de programação: executou as decisões de produto e arquitetura que eu tomei (código, testes, depuração), com a minha revisão em cada etapa |
| **Subagentes do Claude Code** | Um subagente gerou em paralelo os 13 documentos da base fictícia enquanto o agente principal escrevia o código |
| **Skills do Claude Code** (`claude-api`) | Referência atualizada da API (modelos, tool runner, saídas estruturadas), evitando código baseado em APIs desatualizadas |
| **CLAUDE.md / AGENTS.md** | Gerenciamento de contexto: decisões e convenções do projeto carregadas automaticamente em toda sessão |
| **Claude (API)** | É a IA dentro do produto: roteamento, agentes, resumos e recomendações |

Detalhes, prompts usados e linha do tempo: [docs/EVIDENCIAS_IA.md](docs/EVIDENCIAS_IA.md).

---

## 🖼️ Prints da aplicação

| Tela inicial | Resposta com agente, ferramentas e fontes |
|---|---|
| ![Tela inicial](docs/screenshots/01-inicio.png) | ![Resposta](docs/screenshots/02-resposta.png) |

| Fonte aberta no painel de documentos |
|---|
| ![Documento](docs/screenshots/03-documento.png) |

---

## 🚀 Como executar ou acessar

### Rodar localmente
Pré-requisitos: Node.js 20+ e uma chave da API da Anthropic ([platform.claude.com](https://platform.claude.com), opção "API key").
Sem chave, a interface, a base de conhecimento, o `npm run eval` e o servidor MCP funcionam normalmente; só as respostas da IA precisam dela.

```bash
git clone <url-do-repositorio> && cd copiloto
npm install
cp .env.example .env.local      # cole sua ANTHROPIC_API_KEY
npm run dev                     # http://localhost:3000
```

### Outros comandos
```bash
npm run eval    # avaliação offline da busca (não usa a API)
npm run mcp     # inicia o servidor MCP (stdio)
npm run build   # build de produção
```

### Usar a base via MCP no Claude Code
O arquivo `.mcp.json` já registra o servidor. Abra o Claude Code dentro da pasta do projeto e pergunte, por exemplo:
_"Use o aurora-kb para me dizer o limite de brindes do código de conduta."_
Para outro diretório: `claude mcp add aurora-kb -- npm --prefix /caminho/para/copiloto run -s mcp`.

### Publicar na Vercel (opcional)
1. Suba o repositório no GitHub.
2. Em [vercel.com/new](https://vercel.com/new), importe o repositório (framework detectado: Next.js).
3. Em **Environment Variables**, adicione `ANTHROPIC_API_KEY`.
4. Deploy. O `prebuild` indexa a base automaticamente.

### Adicionar documentos à base
Crie um `.md` em `knowledge/` com o frontmatter (`id`, `title`, `area`, `owner`, `updated`, `tags`) e seções `##`.
O índice é regerado no próximo `dev`/`build` (ou `npm run kb`).

---

## 📁 Estrutura

```
copiloto/
├── knowledge/              # base de conhecimento (13 documentos .md)
├── scripts/
│   ├── build-kb.mjs        # indexa knowledge/ → src/generated/kb.json
│   └── eval-search.ts      # avaliação da busca (34 perguntas)
├── mcp/server.ts           # servidor MCP da base
├── src/
│   ├── lib/kb.ts           # BM25 + acesso aos documentos
│   ├── lib/agents.ts       # roteador, especialistas, ferramentas, sugestões
│   ├── app/api/chat        # orquestração + streaming
│   ├── app/api/summarize   # resumo de documentos
│   ├── app/api/documents   # catálogo
│   └── components/         # interface (chat, histórico, painel de documentos)
├── docs/                   # parte teórica, evidências de IA, roteiro do pitch
└── CLAUDE.md               # contexto do projeto para a IA de desenvolvimento
```

## ⚖️ Uso responsável
- Respostas restritas à base interna, com citação obrigatória e instrução explícita para não inventar.
- Aviso permanente na interface de que as respostas são geradas por IA.
- Dados fictícios; nenhum dado pessoal real. O histórico fica apenas no navegador do usuário.
- Discussão completa em [docs/PARTE_TEORICA.md](docs/PARTE_TEORICA.md#7-aspectos-éticos-responsabilidade-e-governança).
