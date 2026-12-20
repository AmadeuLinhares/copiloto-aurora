# Evidências do uso de IA no desenvolvimento

Registro de como eu usei a IA na construção do Copiloto Aurora: o que foi decisão minha e o que foi
execução da IA. Os prints da aplicação estão em `docs/screenshots/`.

## Ferramenta principal
**Claude Code** (CLI) com o modelo **Claude Opus 5.5**, operando como agente de programação no terminal:
lê arquivos, executa comandos, escreve código e itera sobre erros, sempre a partir das minhas decisões e com a minha aprovação e revisão.

## Linha do tempo da sessão

Cada etapa mostra a minha decisão ou pedido e o que a IA executou a partir dele.

| # | Etapa | Minha decisão / pedido | Execução da IA | Evidência |
|---|---|---|---|---|
| 1 | Requisitos | Trouxe o enunciado e escolhi: Claude como modelo, Next.js como stack, empresa fictícia como base | Levantou as decisões em aberto e apresentou opções com recomendação | print das perguntas |
| 2 | Pesquisa | Exigi código alinhado às versões atuais | Consultou a documentação do Next.js 16 e a referência atual da API do Claude | log da sessão |
| 3 | Scaffold | Aprovei a estrutura do projeto | `create-next-app` + dependências (`@anthropic-ai/sdk`, `@modelcontextprotocol/sdk`, `zod`, `react-markdown`) | `package.json` |
| 4 | Base de conhecimento | Defini o perfil da empresa e revisei os documentos | Um **subagente** escreveu os 13 documentos em paralelo ao código | `knowledge/` |
| 5 | Busca | Aprovei a busca BM25 local (sem banco vetorial) | Indexador (`scripts/build-kb.mjs`) e BM25 com normalização para português (`src/lib/kb.ts`) | código |
| 6 | Agentes | Validei a arquitetura roteador + especialistas | Roteador com saída estruturada, 5 especialistas, 3 ferramentas, sugestões (`src/lib/agents.ts`) | código |
| 7 | API e interface | Revisei o comportamento e a experiência de uso | Streaming, fontes, histórico, painel de documentos, resumo com IA | prints da app |
| 8 | MCP | Quis o diferencial de MCP no projeto | Servidor MCP com 3 ferramentas e 13 recursos, testado com handshake JSON-RPC real | saída do teste |
| 9 | Testes reais | Gerei a chave da API (com expiração) e acompanhei os testes | Rodou as perguntas da demo; a contradição de prazos na base foi corrigida | log da sessão |
| 10 | Avaliação | Pedi uma medida objetiva da busca | 34 perguntas de teste: **hit@1 91,2%, hit@3 100%, MRR 0,951** | `npm run eval` |
| 11 | Bibliotecas | Exigi React Query, React Hook Form e Zod no front-end | Refatorou os componentes; esquemas Zod compartilhados entre front-end e API | `src/lib/schemas.ts`, `src/components/api.ts` |
| 12 | Entrega | Decidi entregar pelo GitHub (repositório público), gravei o vídeo | Criou o repositório, ajustou o vídeo para caber em 4 minutos e montou o pacote | GitHub, `entrega/` |
| 13 | Documentação | Revisei os textos e pedi a reescrita onde o meu papel estava subestimado | Rascunhos do README, parte teórica, este arquivo e roteiro | `docs/` |

## Exemplos de prompts / instruções usados

**Prompt inicial do desenvolvedor (resumo):**
> "Claude, temos que fazer esse projeto: Construindo um Copiloto Corporativo com IA [...]" + enunciado completo.

**Briefing do subagente da base de conhecimento (trecho):**
> "Write a fictional corporate knowledge base (in Brazilian Portuguese) [...] Each file MUST start with YAML
> frontmatter [...] Use `##` section headings (the app chunks documents by heading), so each section must make
> sense standalone [...] Keep facts consistent across docs (same system names, same SLAs, same values)."

**Prompt de sistema do produto (trecho, `src/lib/agents.ts`):**
> "Antes de responder qualquer dúvida sobre políticas, processos, valores, prazos ou sistemas, use
> search_knowledge_base [...] Nunca invente políticas, valores, prazos, nomes de sistemas ou e-mails.
> Cite as fontes inline usando o id do documento entre colchetes, ex.: [rh-ferias]."

## Técnicas de engenharia de prompt aplicadas no produto
- **Papel + regras + formato** separados no prompt de sistema; persona específica por especialista.
- **Grounding obrigatório:** buscar antes de responder; dizer "não encontrei" quando não houver base.
- **Citações verificáveis** no formato `[doc-id]`, cruzadas com os documentos realmente consultados.
- **Saídas estruturadas** (JSON Schema via Zod) para o roteador e as sugestões, sem parsing frágil de texto.
- **Delimitação por tags** (`<trecho>`, `<documento>`) nos resultados das ferramentas.
- **Controle de tamanho** (≤ ~250 palavras) e de esforço de raciocínio (`effort: low`) para respostas rápidas.

## Gerenciamento de contexto
- `CLAUDE.md`: arquitetura, convenções e comandos, carregados automaticamente em cada sessão do Claude Code.
- `AGENTS.md` (gerado pelo Next.js 16): alerta a IA de que a versão do framework mudou e aponta a documentação local.
- `.mcp.json`: dá à IA de desenvolvimento acesso à base de conhecimento via MCP.

## O que foi decisão minha
- Definição do produto: um copiloto que responde só com base nos documentos e sempre cita a fonte.
- Escolha do modelo (Claude), da stack (Next.js) e do tipo de base (empresa fictícia).
- Exigência de React Query, React Hook Form e Zod no front-end.
- Controle de custo e segurança: geração da chave com expiração, limite de gastos, testes sem custo sempre que possível.
- Validação da aplicação, revisão de todo o conteúdo gerado e pedidos de correção.
- Forma de entrega (repositório público no GitHub), gravação do vídeo pitch e revisão final dos documentos.
