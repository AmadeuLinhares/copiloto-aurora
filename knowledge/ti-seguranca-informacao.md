---
id: ti-seguranca-informacao
title: Política de Segurança da Informação e Uso de IA Generativa
area: TI
owner: Segurança da Informação
updated: 2026-11-05
tags: [segurança, classificação de dados, phishing, ia generativa, incidentes, lgpd]
---

# Política de Segurança da Informação e Uso de IA Generativa

> Documento fictício, criado para fins acadêmicos.

## Objetivo e abrangência

Esta política define como colaboradores, estagiários e terceiros da Aurora Tech devem proteger as informações da empresa e dos clientes. Ela é complementada pela Política de Acesso e Senhas, pela Política de Equipamentos e pelo Código de Conduta (seção LGPD). A equipe de Segurança da Informação faz parte da TI Corporativa e pode ser contatada em seguranca@auroratech.example ou no canal `#seguranca-info`.

## Classificação de dados

Toda informação da Aurora Tech deve ser classificada em um dos quatro níveis:

| Nível | Descrição | Exemplos | Pode compartilhar com |
|---|---|---|---|
| **Pública** | Informação divulgada oficialmente | Site, vagas publicadas, posts oficiais | Qualquer pessoa |
| **Interna** | Uso interno, sem dano relevante se vazar | Políticas internas, organograma, comunicados | Colaboradores e terceiros sob contrato |
| **Confidencial** | Dano relevante se vazar | Propostas comerciais, código-fonte, dados financeiros, contratos | Apenas pessoas que precisam saber |
| **Restrita** | Dano grave, legal ou regulatório | Dados pessoais de clientes, dados de saúde, salários, credenciais | Apenas pessoas autorizadas formalmente |

Documentos sem classificação são tratados como **Interna**. Dados de clientes são sempre **Confidencial** ou **Restrita**. Arquivos Confidenciais e Restritos não podem ser compartilhados por link público no Google Drive nem enviados para e-mails pessoais.

## Phishing e engenharia social

Phishing é a tentativa de enganar pessoas para roubar senhas, dados ou dinheiro. Sinais de alerta: urgência exagerada, remetente estranho, links encurtados, pedidos de senha ou de pagamento fora do processo.

Se receber uma mensagem suspeita:

1. **Não clique** em links nem abra anexos;
2. Use o botão **"Reportar phishing"** do Gmail ou encaminhe para phishing@auroratech.example;
3. Se já clicou ou digitou a senha, troque a senha imediatamente e abra um chamado **P1** no Aurora Help.

A Segurança da Informação faz **simulações de phishing trimestrais**. Quem cair em duas simulações seguidas refaz o treinamento obrigatório no Aurora Hub.

## Uso de IA generativa: ferramentas aprovadas

A Aurora Tech incentiva o uso de IA generativa, desde que em **ferramentas aprovadas** pelo Comitê de IA:

| Ferramenta | Uso permitido | Dados permitidos |
|---|---|---|
| **Copiloto Corporativo** (interno) | Dúvidas sobre políticas e processos internos | Até Interna |
| **Gemini no Google Workspace** (conta corporativa) | Textos, resumos, e-mails, planilhas | Até Confidencial |
| **GitHub Copilot Business** | Apoio ao desenvolvimento de código | Código da Aurora Tech; código de cliente somente se o contrato permitir |
| **Ambiente de IA de Dados & IA** | Projetos de clientes com IA | Conforme contrato e aprovação do DPO |

A lista atualizada fica no Aurora Hub > Segurança > IA Generativa.

## Uso de IA generativa: o que é proibido

É **proibido**:

- Colar **dados de clientes**, dados pessoais, código-fonte de clientes, credenciais ou qualquer informação **Confidencial ou Restrita** em ferramentas de IA **não aprovadas** (por exemplo, contas pessoais ou gratuitas de chatbots públicos);
- Usar contas pessoais de IA para trabalho, mesmo com dados Internos;
- Publicar conteúdo gerado por IA para clientes sem revisão humana;
- Instalar extensões de navegador com IA sem aprovação da TI.

Para pedir a aprovação de uma nova ferramenta, abra chamado no Aurora Help na categoria **"Avaliação de ferramenta"**. O Comitê de IA responde em até **15 dias úteis**. Violações podem gerar medidas disciplinares conforme o Código de Conduta.

## Incidentes de segurança

Incidente de segurança é qualquer evento que comprometa a confidencialidade, integridade ou disponibilidade de informações. Exemplos: perda de notebook, envio de dados para o destinatário errado, senha exposta, malware, dados colados em IA não aprovada.

Como reportar:

- **Prazo:** em até **1 hora** após perceber o incidente;
- **Canais:** chamado **P1** no Aurora Help, e-mail seguranca@auroratech.example ou ramal **4000** (plantão 24x7);
- Não tente investigar sozinho nem apagar evidências.

Se o incidente envolver dados pessoais, a Segurança aciona o DPO (dpo@auroratech.example), que avalia a comunicação à ANPD e aos titulares, conforme a LGPD (ver Código de Conduta). Reportar rapidamente um erro próprio **não gera punição**; ocultar um incidente é falta grave.

## Boas práticas do dia a dia

- Bloqueie a tela ao se afastar (Windows + L / Ctrl + Cmd + Q);
- Use sempre a VPN Aurora Connect fora do escritório;
- Não discuta projetos de clientes em locais públicos;
- Descarte papéis Confidenciais nas fragmentadoras dos escritórios;
- Mantenha o sistema operacional atualizado: atualizações críticas devem ser instaladas em até **7 dias**.
