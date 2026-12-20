"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { ChatFormSchema, QUESTION_MAX, type ChatFormValues } from "@/lib/schemas";
import { streamChat, type ChatStreamEvent } from "./api";
import { DocPanel } from "./DocPanel";
import { Markdown } from "./Markdown";
import { loadConversations, newId, saveConversations } from "./storage";
import type { ChatMessage, Conversation, ToolStep } from "./types";

const EXAMPLES = [
  { area: "RH", q: "Com quanto tempo de antecedência preciso pedir férias?" },
  { area: "Financeiro", q: "Qual o limite de reembolso de hotel em viagem a São Paulo?" },
  { area: "TI", q: "Perdi meu notebook, o que eu faço?" },
  { area: "TI", q: "Posso colar dados de cliente no ChatGPT?" },
  { area: "Compliance", q: "Um fornecedor quer me dar um presente de fim de ano. Posso aceitar?" },
  { area: "Geral", q: "Sou novo na empresa. O que devo fazer na primeira semana?" },
];

function describeStep(step: ToolStep): string {
  const area = step.input.area ? ` em ${step.input.area}` : "";
  if (step.tool === "search_knowledge_base") return `Buscou “${step.input.query}”${area} · ${step.resultCount ?? 0} trechos`;
  if (step.tool === "read_document") return `Leu o documento ${step.input.doc_id}`;
  if (step.tool === "list_documents") return `Listou documentos${area} · ${step.resultCount ?? 0}`;
  return step.tool;
}

/** Aplica um evento do streaming à mensagem do assistente. */
function applyEvent(m: ChatMessage, ev: ChatStreamEvent): ChatMessage {
  switch (ev.type) {
    case "route":
      return { ...m, agent: { id: ev.agent, name: ev.name, emoji: ev.emoji, reason: ev.reason } };
    case "tool":
      return { ...m, steps: [...(m.steps ?? []), { tool: ev.tool, input: ev.input, resultCount: ev.resultCount }] };
    case "text":
      return { ...m, content: m.content + ev.delta };
    case "sources":
      return { ...m, sources: ev.sources };
    case "suggestions":
      return { ...m, suggestions: ev.suggestions };
    case "error":
      return { ...m, error: ev.message, pending: false };
    case "done":
      return { ...m, pending: false };
  }
}

export default function Chat() {
  // Componente renderizado só no cliente (ver ChatLoader), então pode ler o localStorage na inicialização.
  const [conversations, setConversations] = useState<Conversation[]>(() => loadConversations());
  const [activeId, setActiveId] = useState<string | null>(null);
  const [panelOpen, setPanelOpen] = useState(false);
  const [panelDoc, setPanelDoc] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const active = conversations.find((c) => c.id === activeId) ?? null;
  const messages = active?.messages ?? [];

  const lastContent = messages[messages.length - 1]?.content;
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages.length, lastContent]);

  function persist(updater: (list: Conversation[]) => Conversation[]) {
    setConversations((prev) => {
      const next = updater(prev).sort((a, b) => b.updatedAt - a.updatedAt);
      saveConversations(next);
      return next;
    });
  }

  function updateMessage(convId: string, msgId: string, patch: (m: ChatMessage) => ChatMessage) {
    persist((list) =>
      list.map((c) =>
        c.id === convId ? { ...c, updatedAt: Date.now(), messages: c.messages.map((m) => (m.id === msgId ? patch(m) : m)) } : c,
      ),
    );
  }

  function openDoc(id: string | null) {
    setPanelDoc(id);
    setPanelOpen(true);
  }

  // Campo de pergunta: React Hook Form validado pelo mesmo esquema Zod usado na API.
  const form = useForm<ChatFormValues>({ resolver: zodResolver(ChatFormSchema), defaultValues: { question: "" } });
  const questionField = form.register("question");
  const questionError = form.formState.errors.question?.message;

  // Envio da pergunta: useMutation do React Query controla o estado "enviando" e os erros.
  const chat = useMutation({
    mutationFn: ({ convId, botId, history }: { convId: string; botId: string; history: ChatMessage[] }) =>
      streamChat(
        {
          messages: history
            .filter((m) => m.content && !m.error)
            .slice(-20)
            .map((m) => ({ role: m.role, content: m.content })),
        },
        (ev) => updateMessage(convId, botId, (m) => applyEvent(m, ev)),
      ),
    onError: (_err, { convId, botId }) =>
      updateMessage(convId, botId, (m) => ({ ...m, error: "Falha de conexão com o servidor.", pending: false })),
    onSettled: (_data, _err, { convId, botId }) => {
      updateMessage(convId, botId, (m) => ({ ...m, pending: false }));
      textareaRef.current?.focus();
    },
  });
  const busy = chat.isPending;

  function send(text: string) {
    const question = text.trim();
    if (!question || busy) return;
    form.reset({ question: "" });

    const convId = active?.id ?? newId();
    const userMsg: ChatMessage = { id: newId(), role: "user", content: question };
    const botMsg: ChatMessage = { id: newId(), role: "assistant", content: "", steps: [], pending: true };
    const history = [...messages, userMsg];

    persist((list) => {
      const exists = list.some((c) => c.id === convId);
      const base: Conversation = exists
        ? list.find((c) => c.id === convId)!
        : { id: convId, title: question.slice(0, 60), updatedAt: Date.now(), messages: [] };
      const updated = { ...base, updatedAt: Date.now(), messages: [...base.messages, userMsg, botMsg] };
      return exists ? list.map((c) => (c.id === convId ? updated : c)) : [updated, ...list];
    });
    setActiveId(convId);
    chat.mutate({ convId, botId: botMsg.id, history });
  }

  function newConversation() {
    setActiveId(null);
    setSidebarOpen(false);
    textareaRef.current?.focus();
  }

  function deleteConversation(id: string) {
    persist((list) => list.filter((c) => c.id !== id));
    if (activeId === id) setActiveId(null);
  }

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Sidebar: histórico de conversas */}
      <aside
        className={`${sidebarOpen ? "fixed inset-y-0 left-0 z-30 flex" : "hidden"} w-72 shrink-0 flex-col border-r border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 md:static md:flex`}
      >
        <div className="flex items-center gap-2 px-4 py-4">
          <div className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-indigo-500 to-fuchsia-500 text-lg text-white">✦</div>
          <div>
            <div className="text-sm font-bold leading-tight">Copiloto Aurora</div>
            <div className="text-[11px] text-slate-500">Assistente corporativo com IA</div>
          </div>
        </div>
        <div className="px-3">
          <button
            onClick={newConversation}
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-left text-sm font-medium hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
          >
            ＋ Nova conversa
          </button>
        </div>
        <div className="mt-4 px-4 text-[11px] font-semibold uppercase tracking-wide text-slate-400">Histórico</div>
        <nav className="mt-1 flex-1 overflow-y-auto px-2 pb-2">
          {conversations.length === 0 && <p className="px-2 py-2 text-xs text-slate-400">Suas conversas aparecem aqui.</p>}
          {conversations.map((c) => (
            <div
              key={c.id}
              className={`group flex items-center rounded-lg ${c.id === activeId ? "bg-indigo-50 dark:bg-indigo-950/60" : "hover:bg-slate-100 dark:hover:bg-slate-800"}`}
            >
              <button
                onClick={() => {
                  setActiveId(c.id);
                  setSidebarOpen(false);
                }}
                className="flex-1 truncate px-3 py-2 text-left text-sm"
                title={c.title}
              >
                {c.title}
              </button>
              <button
                onClick={() => deleteConversation(c.id)}
                className="px-2 text-xs text-slate-400 opacity-0 hover:text-rose-500 group-hover:opacity-100"
                aria-label="Excluir conversa"
              >
                ✕
              </button>
            </div>
          ))}
        </nav>
        <div className="border-t border-slate-200 p-3 dark:border-slate-800">
          <button
            onClick={() => openDoc(null)}
            className="w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            📚 Base de conhecimento
          </button>
        </div>
      </aside>
      {sidebarOpen && <div className="fixed inset-0 z-20 bg-black/30 md:hidden" onClick={() => setSidebarOpen(false)} />}

      {/* Área principal */}
      <main className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-slate-200 bg-white/70 px-4 py-3 backdrop-blur dark:border-slate-800 dark:bg-slate-900/70">
          <div className="flex items-center gap-2">
            <button onClick={() => setSidebarOpen(true)} className="rounded-md px-2 py-1 md:hidden" aria-label="Abrir menu">
              ☰
            </button>
            <h1 className="truncate text-sm font-semibold">{active?.title ?? "Nova conversa"}</h1>
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span className="hidden rounded-full bg-emerald-100 px-2 py-0.5 font-medium text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 sm:inline">
              ● Claude Opus 5.5
            </span>
            <button
              onClick={() => (panelOpen ? setPanelOpen(false) : openDoc(null))}
              className="rounded-md border border-slate-200 px-2 py-1 hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
            >
              📚 Documentos
            </button>
          </div>
        </header>

        <div ref={scrollRef} className="flex-1 overflow-y-auto">
          <div className="mx-auto w-full max-w-3xl px-4 py-6">
            {messages.length === 0 && (
              <div className="mt-6 text-center sm:mt-14">
                <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-indigo-500 to-fuchsia-500 text-2xl text-white shadow-lg">
                  ✦
                </div>
                <h2 className="text-2xl font-bold">Olá! Como posso ajudar hoje?</h2>
                <p className="mx-auto mt-2 max-w-lg text-sm text-slate-500">
                  Pergunte em linguagem natural sobre políticas, benefícios, TI, reembolsos e processos da Aurora Tech. Eu busco nos
                  documentos internos e cito as fontes.
                </p>
                <div className="mt-8 grid gap-3 text-left sm:grid-cols-2">
                  {EXAMPLES.map((ex) => (
                    <button
                      key={ex.q}
                      onClick={() => send(ex.q)}
                      className="rounded-xl border border-slate-200 bg-white p-4 text-sm shadow-sm transition hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow dark:border-slate-800 dark:bg-slate-900"
                    >
                      <div className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-indigo-500">{ex.area}</div>
                      {ex.q}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-6">
              {messages.map((m) =>
                m.role === "user" ? (
                  <div key={m.id} className="flex justify-end">
                    <div className="max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-br-md bg-indigo-600 px-4 py-2.5 text-sm text-white">
                      {m.content}
                    </div>
                  </div>
                ) : (
                  <div key={m.id} className="flex gap-3">
                    <div className="mt-1 grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-gradient-to-br from-indigo-500 to-fuchsia-500 text-sm text-white">
                      ✦
                    </div>
                    <div className="min-w-0 flex-1">
                      {m.agent && (
                        <div className="mb-2 flex flex-wrap items-center gap-2 text-xs">
                          <span className="rounded-full bg-white px-2 py-0.5 font-medium ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-700">
                            {m.agent.emoji} {m.agent.name}
                          </span>
                          <span className="text-slate-400">roteado: {m.agent.reason}</span>
                        </div>
                      )}

                      {!!m.steps?.length && (
                        <details className="mb-2 text-xs text-slate-500" open={m.pending}>
                          <summary className="cursor-pointer select-none">🔎 {m.steps.length} consulta(s) à base de conhecimento</summary>
                          <ul className="mt-1 space-y-0.5 border-l-2 border-slate-200 pl-3 dark:border-slate-700">
                            {m.steps.map((s, i) => (
                              <li key={i}>{describeStep(s)}</li>
                            ))}
                          </ul>
                        </details>
                      )}

                      {m.content ? (
                        <div className="rounded-2xl rounded-tl-md bg-white px-4 py-3 text-sm shadow-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
                          <Markdown text={m.content} onCite={openDoc} />
                          {m.pending && <span className="ml-0.5 inline-block h-4 w-1.5 animate-pulse bg-indigo-500 align-middle" />}
                        </div>
                      ) : (
                        m.pending && (
                          <div className="flex items-center gap-1.5 py-2 text-sm text-slate-400">
                            <span className="h-2 w-2 animate-bounce rounded-full bg-indigo-400 [animation-delay:-0.3s]" />
                            <span className="h-2 w-2 animate-bounce rounded-full bg-indigo-400 [animation-delay:-0.15s]" />
                            <span className="h-2 w-2 animate-bounce rounded-full bg-indigo-400" />
                            <span className="ml-2">{m.agent ? "Consultando a base…" : "Entendendo a pergunta…"}</span>
                          </div>
                        )
                      )}

                      {m.error && (
                        <div className="mt-2 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700 dark:bg-rose-950 dark:text-rose-300">
                          ⚠️ {m.error}
                        </div>
                      )}

                      {!!m.sources?.length && (
                        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                          <span className="text-slate-400">Fontes:</span>
                          {m.sources.map((s) => (
                            <button
                              key={s.id}
                              onClick={() => openDoc(s.id)}
                              className="rounded-full border border-slate-200 bg-white px-2.5 py-1 hover:border-indigo-300 hover:text-indigo-600 dark:border-slate-700 dark:bg-slate-900"
                            >
                              📄 {s.title}
                            </button>
                          ))}
                        </div>
                      )}

                      {!m.pending && m.content && (
                        <div className="mt-2 flex items-center gap-1 text-xs text-slate-400">
                          <button
                            onClick={() => updateMessage(active!.id, m.id, (x) => ({ ...x, feedback: "up" }))}
                            className={`rounded px-1.5 py-0.5 hover:bg-slate-100 dark:hover:bg-slate-800 ${m.feedback === "up" ? "text-emerald-600" : ""}`}
                            aria-label="Resposta útil"
                          >
                            👍
                          </button>
                          <button
                            onClick={() => updateMessage(active!.id, m.id, (x) => ({ ...x, feedback: "down" }))}
                            className={`rounded px-1.5 py-0.5 hover:bg-slate-100 dark:hover:bg-slate-800 ${m.feedback === "down" ? "text-rose-600" : ""}`}
                            aria-label="Resposta não útil"
                          >
                            👎
                          </button>
                          <button
                            onClick={() => navigator.clipboard?.writeText(m.content)}
                            className="rounded px-1.5 py-0.5 hover:bg-slate-100 dark:hover:bg-slate-800"
                          >
                            Copiar
                          </button>
                        </div>
                      )}

                      {!!m.suggestions?.length && m.id === messages[messages.length - 1]?.id && (
                        <div className="mt-3 flex flex-wrap gap-2">
                          {m.suggestions.map((s) => (
                            <button
                              key={s}
                              onClick={() => send(s)}
                              disabled={busy}
                              className="rounded-full bg-indigo-50 px-3 py-1.5 text-xs text-indigo-700 hover:bg-indigo-100 disabled:opacity-50 dark:bg-indigo-950 dark:text-indigo-300"
                            >
                              ↳ {s}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                ),
              )}
            </div>
          </div>
        </div>

        {/* Entrada */}
        <div className="border-t border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900">
          <form
            onSubmit={form.handleSubmit((values) => send(values.question))}
            className="mx-auto flex w-full max-w-3xl items-end gap-2"
            noValidate
          >
            <textarea
              {...questionField}
              ref={(el) => {
                questionField.ref(el);
                textareaRef.current = el;
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  form.handleSubmit((values) => send(values.question))();
                }
              }}
              rows={1}
              maxLength={QUESTION_MAX}
              aria-invalid={Boolean(questionError)}
              aria-describedby={questionError ? "question-error" : undefined}
              placeholder="Pergunte algo sobre a Aurora Tech…"
              className={`max-h-40 min-h-[44px] flex-1 resize-none rounded-xl border bg-slate-50 px-4 py-2.5 text-sm outline-none focus:border-indigo-400 dark:bg-slate-950 ${questionError ? "border-rose-400" : "border-slate-200 dark:border-slate-700"}`}
            />
            <button
              type="submit"
              disabled={busy}
              className="h-[44px] rounded-xl bg-indigo-600 px-4 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-40"
            >
              {busy ? "…" : "Enviar"}
            </button>
          </form>
          {questionError && (
            <p id="question-error" role="alert" className="mx-auto mt-1.5 max-w-3xl text-xs text-rose-600">
              {questionError}
            </p>
          )}
          <p className="mx-auto mt-2 max-w-3xl text-center text-[11px] text-slate-400">
            Respostas geradas por IA a partir de documentos internos fictícios. Confira sempre as fontes citadas. Não compartilhe dados pessoais sensíveis.
          </p>
        </div>
      </main>

      {panelOpen && (
        <div className="fixed inset-0 z-40 md:static md:z-auto">
          <DocPanel docId={panelDoc} onOpenDoc={setPanelDoc} onClose={() => setPanelOpen(false)} />
        </div>
      )}
    </div>
  );
}
