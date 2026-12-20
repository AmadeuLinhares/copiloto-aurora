---
id: ti-acesso-e-senhas
title: Política de Acesso, Senhas e VPN
area: TI
owner: TI Corporativa
updated: 2026-10-02
tags: [senha, mfa, vpn, acesso, reset, gerenciador de senhas]
---

# Política de Acesso, Senhas e VPN

> Documento fictício, criado para fins acadêmicos.

## Conta corporativa e login único

Cada colaborador da Aurora Tech tem uma conta corporativa no formato `nome.sobrenome@auroratech.example`, usada no Google Workspace e como **login único (SSO)** nos sistemas internos: Portal Aurora, Aurora Help, Despesa Fácil, Slack e Jira. A conta é criada pela TI Corporativa antes do primeiro dia de trabalho e desativada no último dia, em caso de desligamento.

Acessos a sistemas além do pacote padrão do cargo devem ser solicitados pelo Aurora Help, com aprovação do gestor. Acessos são revisados a cada **6 meses**.

## Política de senhas

A senha da conta corporativa deve seguir estas regras:

- Mínimo de **14 caracteres**;
- Combinação de letras maiúsculas, minúsculas, números e símbolos (frases-senha são recomendadas);
- Não pode repetir nenhuma das **últimas 10 senhas**;
- Expira a cada **180 dias**; o sistema avisa 14 dias antes;
- Nunca deve ser compartilhada, nem com a TI. **A TI Corporativa nunca pede sua senha** por e-mail, Slack ou telefone.

Após **5 tentativas erradas**, a conta é bloqueada por **15 minutos**.

## MFA obrigatório

A **autenticação multifator (MFA) é obrigatória** para todos os colaboradores, estagiários e terceiros com conta corporativa. Métodos aceitos:

1. Aplicativo autenticador (Google Authenticator ou Microsoft Authenticator) — método padrão;
2. Chave de segurança física (obrigatória para administradores de sistemas e para a diretoria);
3. SMS **não é aceito** como método de MFA.

Ao trocar de celular, reconfigure o MFA antes de apagar o aparelho antigo. Se perder o acesso ao autenticador, abra um chamado P2 no Aurora Help ou ligue para o ramal **4000**; a identidade será confirmada por videochamada com documento.

## Gerenciador de senhas Cofre Aurora

Todas as senhas de trabalho que não usam login único devem ser guardadas no **Cofre Aurora**, o gerenciador de senhas corporativo (baseado em Bitwarden). Regras:

- É proibido guardar senhas em planilhas, documentos, notas adesivas ou no navegador;
- Senhas compartilhadas por um time devem ficar em uma **coleção do Cofre Aurora**, nunca no Slack;
- A senha mestra do Cofre Aurora deve ser diferente da senha corporativa.

O Cofre Aurora é instalado no primeiro dia de trabalho (ver Guia de Onboarding).

## VPN Aurora Connect

A **VPN Aurora Connect** é obrigatória para acessar sistemas internos e ambientes de clientes fora da rede do escritório. Regras:

- Instalada por padrão em todos os notebooks corporativos;
- Conecta com a conta corporativa e MFA;
- A sessão expira após **12 horas** e precisa ser renovada;
- Uso obrigatório em redes Wi-Fi públicas (aeroportos, hotéis, cafés);
- Para trabalhar do exterior, é preciso liberar o acesso com **5 dias úteis** de antecedência pelo Aurora Help (ver Política de Trabalho Híbrido).

Problemas de conexão: verifique sua internet, reinicie o Aurora Connect e, se continuar, abra chamado na categoria "VPN".

## Como resetar a senha

**Opção 1 – autoatendimento (recomendado):** acesse **senha.auroratech.example**, informe seu e-mail corporativo e confirme com o MFA. A nova senha vale imediatamente em todos os sistemas.

**Opção 2 – sem acesso ao MFA:** abra um chamado no Aurora Help pelo celular ou peça a um colega para abrir em seu nome, ou ligue para o ramal **4000** (8h às 19h). A TI confirma sua identidade por videochamada.

**Opção 3 – conta bloqueada por tentativas:** aguarde 15 minutos e tente novamente.

Se você suspeitar que sua senha foi exposta (ex.: digitou em um site falso), troque imediatamente e reporte como incidente de segurança (ver Política de Segurança da Informação).

## SLA dos chamados de acesso

Os chamados de TI seguem os SLAs padrão da Aurora Help (ver Guia de Abertura de Chamados):

| Prioridade | Exemplo de acesso | Primeira resposta | Resolução |
|---|---|---|---|
| P1 – Crítica | Conta comprometida, acesso bloqueado de toda uma equipe | 15 minutos | 4 horas |
| P2 – Alta | Perda do MFA, sem acesso para trabalhar | 1 hora útil | 8 horas úteis |
| P3 – Média | Novo acesso a sistema, VPN instável | 4 horas úteis | 2 dias úteis |
| P4 – Baixa | Dúvidas, ajustes de permissão não urgentes | 1 dia útil | 5 dias úteis |
