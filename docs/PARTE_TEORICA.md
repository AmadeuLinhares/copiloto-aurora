# Construindo um Copiloto Corporativo com IA: da Ideia à Aplicação Utilizando Desenvolvimento Assistido por IA

**Projeto:** Copiloto Aurora — assistente corporativo com IA generativa
**Disciplina:** IA Generativa Aplicada ao Desenvolvimento
**Autor:** Amadeu Linhares · **Data:** dezembro de 2026

---

## 1. Contextualização do problema

Empresas em crescimento acumulam rapidamente conhecimento interno: políticas de RH, procedimentos de TI,
regras de reembolso, códigos de conduta, guias de onboarding e treinamentos. Esse conhecimento costuma
existir, mas está **fragmentado** em planilhas, PDFs, apresentações, wikis e conversas de chat.

O resultado é um padrão conhecido:

- **Tempo perdido procurando informação.** O colaborador não sabe em qual documento está a resposta, nem se a versão que encontrou é a atual.
- **Interrupções recorrentes.** As mesmas perguntas ("quanto tempo antes peço férias?", "qual o limite do hotel?") chegam repetidamente ao RH, ao Financeiro e à TI, por mensagens diretas e grupos.
- **Conhecimento concentrado em pessoas.** Quem está há mais tempo vira "o oráculo", o que cria gargalos e risco quando essas pessoas saem.
- **Onboarding lento.** Novos colaboradores demoram a ganhar autonomia por não saberem onde procurar.
- **Erros por informação desatualizada ou mal interpretada**, como reembolsos fora do prazo ou uso indevido de ferramentas.

A IA generativa muda essa equação: modelos de linguagem entendem perguntas em linguagem natural e
conseguem sintetizar respostas a partir de documentos. Porém, um modelo "puro" não conhece as políticas
da empresa e pode **alucinar** (inventar informações plausíveis). A solução precisa combinar a fluência
do modelo com o **conhecimento verificável** da organização.

Para o projeto, foi criada a **Aurora Tech Soluções Ltda.**, empresa fictícia de tecnologia com cerca de
420 colaboradores, sede em Belo Horizonte, escritório em São Paulo e modelo de trabalho híbrido, com 13
documentos internos em seis áreas (RH, TI, Financeiro, Operações, Jurídico e Geral).

## 2. Descrição da solução desenvolvida

O **Copiloto Aurora** é uma aplicação web em que o colaborador conversa com um assistente que responde
com base **exclusivamente** nos documentos internos, citando as fontes.

### 2.1 Funcionalidades

1. **Chat em linguagem natural**, com respostas em streaming (o texto aparece enquanto é gerado).
2. **Roteamento para agentes especializados:** um modelo rápido (Claude Haiku 5.5) classifica a pergunta e escolhe entre cinco especialistas (Gente & Cultura, TI & Segurança, Financeiro, Operações & Compliance e Geral), cada um com instruções próprias.
3. **RAG agêntico (Retrieval-Augmented Generation):** o especialista (Claude Opus 5.5) tem três ferramentas (buscar trechos, ler um documento completo, listar documentos) e **decide sozinho** quantas buscas fazer, como reformular a consulta e quando ler o documento inteiro.
4. **Citação de fontes:** a resposta cita os documentos (`[rh-ferias]`). As citações e os chips de "Fontes" abrem o documento original em um painel lateral.
5. **Transparência do raciocínio operacional:** a interface mostra qual agente foi acionado, por quê, e quais buscas foram feitas.
6. **Resumo de documentos com IA:** qualquer documento pode ser resumido em TL;DR, pontos-chave, passo a passo e pontos de atenção.
7. **Recomendações:** após cada resposta, três perguntas de acompanhamento sugeridas.
8. **Histórico de conversas** persistido no navegador, com contexto multi-turno.
9. **Servidor MCP (Model Context Protocol):** a mesma base de conhecimento é exposta como servidor MCP, usável no Claude Code, no Claude Desktop ou em IDEs.
10. **Feedback** (👍/👎) e cópia de respostas.

### 2.2 Arquitetura

```
Colaborador ─► Interface (Next.js/React)
                  │ POST /api/chat (streaming NDJSON)
                  ▼
          Roteador — Claude Haiku 5.5 (saída estruturada: agente + motivo)
                  ▼
          Agente especialista — Claude Opus 5.5 (tool runner)
             ├─ search_knowledge_base ─┐
             ├─ read_document ─────────┼─► Base de conhecimento (13 docs, 106 trechos, BM25)
             └─ list_documents ────────┘            │
                  ▼                                  └─► Servidor MCP (stdio)
          Resposta com citações ─► Sugestões (Claude Haiku 5.5) ─► Interface
```

**Base de conhecimento.** Os documentos são arquivos Markdown com metadados (área, responsável, data de
atualização). Um script de build divide cada documento em trechos por seção (`##`) e gera um índice. A busca
usa **BM25**, algoritmo clássico de recuperação de informação, com normalização de acentos e stemming leve
para português. Em uma avaliação com 34 perguntas de teste, o documento correto ficou em 1º lugar em 91,2% dos
casos e entre os 3 primeiros em 100% (MRR 0,951).

**Por que BM25 e não embeddings?** Para uma base de dezenas de documentos, a busca lexical é rápida, gratuita,
determinística e não exige banco vetorial. Como o agente pode reformular consultas e fazer várias buscas,
parte da vantagem semântica dos embeddings é recuperada pelo próprio modelo. A arquitetura permite trocar
a função de busca por uma busca vetorial sem alterar o agente.

**Por que vários modelos?** O modelo mais capaz (Opus 5.5) fica com a tarefa que exige raciocínio (decidir
buscas, sintetizar e citar). Tarefas simples (classificar a pergunta, sugerir perguntas) usam um modelo menor
e mais barato (Haiku 5.5), com **saídas estruturadas** validadas por schema (Zod).

**Robustez e custo.** Prompt caching do prompt de sistema e das ferramentas, limite de iterações do agente,
tratamento de erros com classes tipadas do SDK, fallback automático no servidor caso o modelo recuse uma
solicitação, e esforço de raciocínio (`effort`) baixo, adequado a perguntas e respostas.

### 2.3 Tecnologias

Next.js 16, React 19, Tailwind CSS 4, TypeScript, SDK oficial da Anthropic (`@anthropic-ai/sdk`), SDK do
Model Context Protocol, TanStack React Query (cache de dados e estado das requisições), React Hook Form e
Zod. Os mesmos esquemas Zod validam o formulário no navegador e as requisições na API. O projeto está
pronto para deploy na Vercel.

## 3. Ferramentas de IA utilizadas durante o desenvolvimento

| Ferramenta | Papel |
|---|---|
| **Claude Code** (agente de programação em terminal, com Claude Opus 5.5) | Parceiro principal de desenvolvimento: planejamento, geração de código, execução de comandos, depuração e documentação |
| **Subagentes do Claude Code** | Execução paralela: um subagente produziu os 13 documentos da base enquanto o agente principal escrevia o código |
| **Skills do Claude Code** | Pacotes de instruções carregados sob demanda. A skill `claude-api` trouxe a referência atualizada da API (modelos atuais, tool runner, saídas estruturadas, parâmetros novos) |
| **CLAUDE.md / AGENTS.md** | Arquivos de contexto persistente do projeto |
| **Servidor MCP próprio** | Permite que a própria IA de desenvolvimento consulte a base de conhecimento durante o trabalho |
| **Claude API** | A IA dentro do produto (roteador, especialistas, resumos e recomendações) |

## 4. Como a IA auxiliou na criação da aplicação

O desenvolvimento seguiu o modelo de **"IA como par de programação"**: o desenvolvedor define objetivos,
restrições e decisões de produto; a IA propõe, implementa, testa e corrige, sempre com revisão humana.

1. **Levantamento de requisitos e decisões.** A partir do enunciado, a IA identificou as decisões que dependiam do desenvolvedor (provedor de LLM, stack e deploy, origem da base) e as apresentou como perguntas objetivas, com uma opção recomendada. O restante seguiu padrões sensatos, sem interrupções desnecessárias.
2. **Pesquisa antes de codificar.** Antes de escrever código, a IA leu a documentação embarcada no Next.js 16 (que tem mudanças incompatíveis com versões anteriores, como `runtime = 'edge'` depreciado e Cache Components) e a referência atual da API da Anthropic. Isso evitou código baseado em APIs desatualizadas, um risco comum quando o modelo depende só do conhecimento de treino.
3. **Geração de código.** Scaffold do projeto, indexador da base, motor BM25, camada de agentes, rotas de API com streaming, interface completa, servidor MCP e script de avaliação.
4. **Geração de conteúdo sintético.** Os documentos da empresa fictícia foram gerados por um subagente com especificação detalhada (frontmatter, áreas, valores consistentes entre documentos, seções independentes para busca).
5. **Depuração guiada por ferramentas.** A IA rodou lint, verificação de tipos e build, interpretou os erros e corrigiu. Exemplos reais:
   - *Lint:* chamadas de `setState` dentro de `useEffect` foram refatoradas (componente com `key` por documento e renderização só no cliente para o histórico).
   - *Execução:* o servidor MCP falhou com "Top-level await não suportado no formato CJS"; a IA reescreveu a inicialização com `.then()` e validou com um handshake JSON-RPC real.
   - *Encoding:* uma edição via `sed` converteu escapes Unicode de uma regex em caracteres literais; a IA detectou o problema inspecionando os bytes (`od -c`) e restaurou os escapes.
6. **Avaliação e qualidade.** A IA criou um conjunto de 34 perguntas de teste e um script de métricas (hit@1, hit@3, MRR) para medir a busca de forma objetiva e sem custo de API.
7. **Documentação.** README, esta parte teórica, as evidências e o roteiro do vídeo foram redigidos com a IA e revisados pelo autor.

## 5. Como agentes, automações e gerenciamento de contexto foram utilizados

### 5.1 No produto
- **Agente com ferramentas (tool use).** O especialista não recebe a resposta pronta: ele recebe ferramentas e decide o que fazer, em um loop "pensar → chamar ferramenta → observar → responder", implementado com o *tool runner* do SDK e limitado a 8 iterações.
- **Multiagente por especialização.** Um roteador seleciona o agente especialista (padrão *router/dispatcher*). Cada especialista tem persona, área prioritária e instruções próprias, sobre o mesmo núcleo de regras (citar fontes, não inventar).
- **Gerenciamento de contexto em tempo de execução.** Em vez de enviar todos os documentos em cada pergunta, o agente traz para o contexto **só os trechos relevantes** (RAG). O histórico enviado é limitado às últimas mensagens, e o prompt de sistema e as ferramentas são reaproveitados via *prompt caching*.
- **MCP.** A base de conhecimento é exposta por um protocolo aberto, e assim qualquer cliente compatível (Claude Code, Claude Desktop, IDEs) pode usar as mesmas ferramentas: o conhecimento deixa de ficar preso a uma única interface.

### 5.2 No processo de desenvolvimento
- **Agente de programação (Claude Code)** executando ciclos autônomos de escrever → rodar → ler erro → corrigir.
- **Subagente em paralelo** para a geração da base de conhecimento, com especificação explícita (o "briefing" do subagente é o único contexto que ele recebe).
- **CLAUDE.md como memória do projeto:** arquitetura, convenções, comandos e decisões ficam registrados e são carregados automaticamente em novas sessões, o que evita reexplicar o projeto e reduz decisões inconsistentes.
- **Skills** carregadas sob demanda, com conhecimento especializado e atualizado só quando necessário, o que economiza contexto.
- **Automação de build:** scripts `predev`/`prebuild` regeneram o índice da base automaticamente; `npm run eval` mede a qualidade da busca.

## 6. Benefícios obtidos e limitações encontradas

### 6.1 Benefícios
- **Velocidade:** uma aplicação completa (back-end com agentes, front-end, MCP, avaliação e documentação) foi construída em uma única sessão de trabalho guiada, algo que manualmente levaria dias.
- **Qualidade desde o início:** lint, tipagem, build e avaliação foram executados pela própria IA durante o desenvolvimento, não só no final.
- **Atualização técnica:** a consulta à documentação atual (Next.js 16, API da Anthropic) reduziu o uso de padrões obsoletos.
- **Para o usuário final:** respostas imediatas, padronizadas e rastreáveis (com fonte), menos interrupções para as áreas de apoio e onboarding mais autônomo.

### 6.2 Limitações
- **Alucinação não é zero.** Instruções e citações reduzem o risco, mas o modelo ainda pode interpretar mal um trecho. Por isso a interface sempre mostra as fontes e um aviso.
- **Busca lexical:** perguntas com vocabulário muito diferente do documento ("grana para o almoço" × "vale-refeição") dependem de o agente reformular a busca. Para bases grandes, recomenda-se busca híbrida (BM25 + embeddings).
- **Base estática:** os documentos são indexados no build. Uma versão corporativa precisaria de conectores (Google Drive, SharePoint, Confluence) e reindexação contínua.
- **Sem controle de acesso por documento:** todos os usuários veem toda a base. Em produção, a busca deve respeitar as permissões de cada usuário.
- **Custo e latência:** cada pergunta envolve várias chamadas de modelo. O uso de modelos menores para tarefas simples, o cache e o esforço reduzido mitigam, mas não eliminam, esse custo.
- **Dependência de revisão humana no desenvolvimento:** a IA gerou código funcional, mas decisões de produto, revisão de conteúdo e validação final continuaram sendo do desenvolvedor.

## 7. Aspectos éticos, responsabilidade e governança da IA

**Transparência.** A interface informa permanentemente que as respostas são geradas por IA, mostra qual
agente respondeu, quais buscas foram feitas e quais documentos embasaram a resposta. O usuário pode
verificar tudo na fonte.

**Fundamentação e honestidade.** O prompt de sistema proíbe inventar políticas, valores ou prazos, e
exige dizer "não encontrei" e indicar a área responsável quando a base não cobre o assunto.

**Privacidade e LGPD.** A base é fictícia e não contém dados pessoais. O histórico fica apenas no navegador
do usuário. A interface orienta a não compartilhar dados sensíveis. Em produção, seria necessário: base legal
para o tratamento, minimização de dados, política de retenção de logs, contrato com o provedor de IA sobre
uso e retenção dos dados, e controle de acesso por perfil.

**Decisões que exigem humanos.** O agente é instruído a encaminhar para a área responsável assuntos
sensíveis (questões disciplinares, saúde, denúncias), sem tomar decisões nem dar pareceres individuais.

**Segurança.** A chave da API fica só no servidor (variável de ambiente). As entradas são validadas por
schema. O agente tem limite de iterações e só tem ferramentas de leitura, sem nenhuma ação destrutiva. O
próprio conteúdo da base reforça o uso apenas de ferramentas de IA aprovadas pela empresa.

**Viés e equidade.** As respostas refletem os documentos: se uma política for injusta ou ambígua, o
copiloto vai reproduzi-la. A governança do conteúdo (dono de cada documento, data de atualização,
revisão periódica) é tão importante quanto a tecnologia. Por isso cada documento tem `owner` e `updated`.

**Governança proposta para uso real:**
1. Comitê de IA com RH, TI, Jurídico e Segurança para aprovar fontes e casos de uso.
2. Dono responsável por cada documento e ciclo de revisão (ex.: semestral).
3. Monitoramento: feedback 👍/👎, perguntas sem resposta (lacunas da base) e auditoria por amostragem.
4. Conjunto de avaliação versionado (como o `npm run eval`), executado a cada mudança de prompt, modelo ou base.
5. Política de uso de IA no desenvolvimento: revisão humana de todo código gerado, sem dados reais de clientes em ferramentas não aprovadas, e registro de quais partes foram geradas por IA.

**IA no desenvolvimento: responsabilidade de autoria.** Ferramentas de IA aceleram a produção de código,
mas a responsabilidade pelo que é entregue continua sendo do desenvolvedor. Neste projeto, todo código
gerado foi executado, testado e revisado, e o uso de IA está documentado de forma transparente em
[EVIDENCIAS_IA.md](EVIDENCIAS_IA.md).

## 8. Conclusão

O Copiloto Aurora mostra, na prática, duas faces da IA generativa aplicada ao software: **como produto**, um
assistente que transforma documentos dispersos em respostas imediatas e rastreáveis; e **como ferramenta de
desenvolvimento**, um agente de programação que acelerou cada etapa, da arquitetura à documentação. O maior
aprendizado é que os melhores resultados vêm da combinação de **IA com contexto bem gerenciado** (documentação
atual, CLAUDE.md, ferramentas, recuperação de trechos relevantes) e **julgamento humano** nas decisões e na validação.
