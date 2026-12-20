"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { DocFilterSchema, type DocFilterValues } from "@/lib/schemas";
import { fetchDocument, fetchDocuments, queryKeys, streamSummary } from "./api";
import { Markdown } from "./Markdown";

export const AREA_COLORS: Record<string, string> = {
  RH: "bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300",
  TI: "bg-sky-100 text-sky-700 dark:bg-sky-950 dark:text-sky-300",
  Financeiro: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300",
  Operações: "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300",
  Jurídico: "bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300",
  Geral: "bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
};

export function AreaBadge({ area }: { area: string }) {
  return (
    <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${AREA_COLORS[area] ?? AREA_COLORS.Geral}`}>{area}</span>
  );
}

// Painel lateral: catálogo da base de conhecimento ou um documento aberto (com resumo por IA).
export function DocPanel({
  docId,
  onOpenDoc,
  onClose,
}: {
  docId: string | null;
  onOpenDoc: (id: string | null) => void;
  onClose: () => void;
}) {
  // Catálogo em cache pelo React Query: abrir e fechar o painel não refaz a requisição.
  const { data: catalog = [], isLoading, isError, refetch } = useQuery({ queryKey: queryKeys.documents, queryFn: fetchDocuments });
  // Filtro com React Hook Form; useWatch devolve o valor atual a cada digitação.
  const filterForm = useForm<DocFilterValues>({ resolver: zodResolver(DocFilterSchema), defaultValues: { filter: "" } });
  const filter = useWatch({ control: filterForm.control, name: "filter" }) ?? "";

  const areas = [...new Set(catalog.map((d) => d.area))];
  const filtered = catalog.filter((d) =>
    `${d.title} ${d.area} ${d.tags.join(" ")}`.toLowerCase().includes(filter.toLowerCase()),
  );

  return (
    <aside className="flex h-full w-full flex-col border-l border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950 md:w-[440px]">
      <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 dark:border-slate-800">
        <div className="flex items-center gap-2">
          {docId && (
            <button onClick={() => onOpenDoc(null)} className="rounded-md px-2 py-1 text-sm text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800">
              ← Base
            </button>
          )}
          <h2 className="text-sm font-semibold">{docId ? "Documento" : "Base de conhecimento"}</h2>
        </div>
        <button onClick={onClose} aria-label="Fechar painel" className="rounded-md px-2 py-1 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800">
          ✕
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-4">
        {!docId && (
          <>
            <p className="mb-3 text-xs text-slate-500">
              {isLoading ? "Carregando documentos…" : `${catalog.length} documentos internos indexados. O Copiloto busca nesses arquivos para responder.`}
            </p>
            {isError && (
              <p className="mb-3 text-xs text-rose-600">
                Não foi possível carregar a base.{" "}
                <button onClick={() => refetch()} className="underline">
                  Tentar de novo
                </button>
              </p>
            )}
            <form onSubmit={(e) => e.preventDefault()}>
              <input
                {...filterForm.register("filter")}
                maxLength={100}
                placeholder="Filtrar documentos…"
                aria-label="Filtrar documentos"
                className="mb-4 w-full rounded-lg border border-slate-200 bg-transparent px-3 py-2 text-sm outline-none focus:border-indigo-400 dark:border-slate-700"
              />
            </form>
            {areas.map((area) => {
              const docs = filtered.filter((d) => d.area === area);
              if (!docs.length) return null;
              return (
                <div key={area} className="mb-4">
                  <div className="mb-2">
                    <AreaBadge area={area} />
                  </div>
                  <ul className="space-y-1">
                    {docs.map((d) => (
                      <li key={d.id}>
                        <button
                          onClick={() => onOpenDoc(d.id)}
                          className="w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-900"
                        >
                          <div className="font-medium">{d.title}</div>
                          <div className="text-xs text-slate-500">
                            {d.id} · atualizado em {d.updated}
                          </div>
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </>
        )}

        {docId && <DocViewer key={docId} docId={docId} />}
      </div>
    </aside>
  );
}

// Visualizador de um documento; recebe `key={docId}`, então o estado reinicia a cada documento.
function DocViewer({ docId }: { docId: string }) {
  // Documento em cache: reabrir uma fonte já vista é instantâneo.
  const { data: doc, isLoading, error } = useQuery({ queryKey: queryKeys.document(docId), queryFn: () => fetchDocument(docId) });
  const [summary, setSummary] = useState("");

  // Resumo com IA: useMutation controla o estado "resumindo"; o texto chega em streaming.
  const summarize = useMutation({
    mutationFn: () => {
      setSummary("");
      return streamSummary(docId, (chunk) => setSummary((s) => s + chunk));
    },
    onError: () => setSummary("> ⚠️ Não foi possível gerar o resumo."),
  });
  const summarizing = summarize.isPending;

  if (isLoading) return <p className="text-sm text-slate-500">Carregando…</p>;
  if (error || !doc) return <p className="text-sm text-slate-500">{error?.message ?? "Documento não encontrado."}</p>;

  return (
          <div>
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <AreaBadge area={doc.area} />
              <span className="text-xs text-slate-500">
                {doc.owner} · atualizado em {doc.updated}
              </span>
            </div>
            <h3 className="mb-3 text-lg font-semibold">{doc.title}</h3>
            <button
              onClick={() => summarize.mutate()}
              disabled={summarizing}
              className="mb-4 inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {summarizing ? "Resumindo…" : "✨ Resumir com IA"}
            </button>
            {summary && (
              <div className="mb-5 rounded-xl border border-indigo-200 bg-indigo-50/60 p-4 text-sm dark:border-indigo-900 dark:bg-indigo-950/40">
                <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-indigo-600 dark:text-indigo-400">Resumo gerado por IA</div>
                <Markdown text={summary} />
              </div>
            )}
            <div className="text-sm">
              <Markdown text={doc.content} />
            </div>
          </div>
  );
}
