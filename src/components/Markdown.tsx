"use client";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

// Renderiza Markdown e transforma citações [doc-id] em links clicáveis para o documento.
export function Markdown({ text, onCite }: { text: string; onCite?: (docId: string) => void }) {
  const withCitations = onCite
    ? text.replace(/\[([a-z]+(?:-[a-z0-9]+)+)\](?!\()/g, (_m, id) => `[↗ ${id}](#doc:${id})`)
    : text;

  return (
    <div className="prose-chat">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          a: ({ href, children }) => {
            if (href?.startsWith("#doc:") && onCite) {
              const id = href.slice(5);
              return (
                <button
                  type="button"
                  onClick={() => onCite(id)}
                  className="mx-0.5 inline-flex items-center rounded-md bg-indigo-50 px-1.5 py-0 text-[0.75em] font-medium text-indigo-700 ring-1 ring-indigo-200 hover:bg-indigo-100 dark:bg-indigo-950 dark:text-indigo-300 dark:ring-indigo-800"
                  title="Abrir documento citado"
                >
                  {children}
                </button>
              );
            }
            return (
              <a href={href} target="_blank" rel="noreferrer" className="text-indigo-600 underline dark:text-indigo-400">
                {children}
              </a>
            );
          },
        }}
      >
        {withCitations}
      </ReactMarkdown>
    </div>
  );
}
