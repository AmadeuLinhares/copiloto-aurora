# Roteiro do vídeo pitch (até 4 minutos)

O que está **[entre colchetes]** é o que você faz na tela; o resto é o que você fala.
Lendo em ritmo tranquilo, fecha em cerca de 3min45s.

---

## 0:00 – 0:25 · O problema
**[Tela: slide com o título do projeto ou a tela inicial do Copiloto]**

> Em toda empresa que cresce, o conhecimento fica espalhado: PDFs, planilhas, apresentações, wikis e grupos de mensagem.
>
> As pessoas perdem tempo procurando respostas e interrompem os colegas com as mesmas perguntas: quanto tempo antes eu peço férias? Qual o limite do hotel numa viagem? O que eu faço se perder o notebook?

## 0:25 – 0:50 · A solução
**[Tela: tela inicial do Copiloto, com os exemplos de perguntas]**

> Para resolver isso, eu construí o Copiloto Aurora, um assistente corporativo com IA generativa.
>
> O colaborador pergunta em linguagem natural e recebe uma resposta baseada nos documentos internos da empresa, sempre com a fonte.
>
> A empresa é fictícia, a Aurora Tech, com 13 documentos de RH, TI, Financeiro e Compliance.

## 0:50 – 2:10 · Demonstração

**[Clique no exemplo "Perdi meu notebook, o que eu faço?"]**

> Vou começar com uma pergunta comum.
>
> Repare: um roteador escolheu o especialista de TI e mostra o motivo. Depois, o agente decidiu sozinho fazer buscas na base. Aqui estão as consultas que ele fez.

**[Aponte a resposta]**

> A resposta vem em passo a passo e cita o documento de onde tirou cada informação.

**[Aponte os chips de Fontes e as sugestões embaixo]**

> Embaixo ficam as fontes e as sugestões de próximas perguntas, também geradas pela IA.

**[Clique em uma fonte → o documento abre ao lado → clique em "Resumir com IA"]**

> Posso abrir o documento original para conferir, e também gerar um resumo executivo de qualquer documento da base.

**[Clique em "Nova conversa" e digite: "Vou viajar a São Paulo: quanto posso gastar com hotel e até quando peço reembolso?"]**

> Agora uma pergunta que cruza duas políticas.
>
> O especialista financeiro buscou em Viagens e em Reembolso e juntou as duas: até 380 reais por noite de hotel e 30 dias para pedir o reembolso, com as duas fontes citadas.

**[Digite: "Qual o cardápio do restaurante hoje?"]**

> E se eu perguntar algo que não está na base?
>
> Ele não inventa. Diz que não encontrou, mostra o que existe de relacionado e indica a quem perguntar.

**[Aponte o histórico de conversas na barra lateral]**

> E todas as conversas ficam salvas no histórico.

## 2:10 – 3:05 · Como a IA foi usada no desenvolvimento
**[Tela: terminal do Claude Code, depois o arquivo CLAUDE.md, depois o resultado do `npm run eval`]**

> A aplicação inteira foi construída com o Claude Code como par de programação.
>
> Ele começou fazendo as perguntas de decisão: qual modelo usar, qual stack e onde publicar. Depois leu a documentação atual do Next.js 16 e da API do Claude antes de escrever código, gerou o código e rodou lint, build e testes, corrigindo os próprios erros.
>
> Usei um subagente em paralelo para gerar a base de conhecimento enquanto o código era escrito. O arquivo CLAUDE.md guarda o contexto do projeto entre sessões.
>
> Também expus a base como servidor MCP, então o próprio Claude Code consegue consultar as políticas da empresa. E criei uma avaliação automática da busca: o documento certo aparece entre os três primeiros em 100% dos testes.

## 3:05 – 3:20 · Ferramentas
**[Tela: README, na tabela de tecnologias]**

> As ferramentas: Next.js, React e Tailwind, com React Query, React Hook Form e Zod no front-end. O Claude Opus 5.5 é o agente principal e o Claude Haiku 5.5 faz o roteamento e as sugestões.

## 3:20 – 3:50 · Desafios e aprendizados
**[Tela: o app]**

> O principal desafio foi evitar que a IA inventasse respostas. Resolvi com busca obrigatória e citação das fontes. Inclusive, nos testes o Copiloto encontrou uma contradição entre dois documentos, e eu corrigi a base.
>
> O outro desafio foi lidar com ferramentas que mudam rápido. Resolvi dando à IA a documentação atualizada.
>
> O maior aprendizado: a IA rende muito mais quando recebe bom contexto, e a responsabilidade pelo resultado continua sendo humana.
>
> Obrigado!

---

## Antes de gravar
- [ ] App rodando local (`npm run dev`) com a chave no `.env.local`
- [ ] Histórico limpo (comece em "Nova conversa")
- [ ] Faça as perguntas da demo uma vez antes. Cada resposta leva de 10 a 15 segundos; na edição, você pode cortar a espera.
- [ ] Zoom do navegador entre 110% e 125%
- [ ] Prints salvos em `docs/screenshots/` (01-inicio, 02-resposta, 03-resumo, 04-mcp)

As respostas da IA podem variar um pouco de uma vez para outra. Se a resposta da viagem não trouxer exatamente "380 reais" e "30 dias", leia o que aparecer na tela.
