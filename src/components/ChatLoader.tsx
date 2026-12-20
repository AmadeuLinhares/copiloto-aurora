"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import dynamic from "next/dynamic";
import { useState } from "react";

// O chat usa localStorage (histórico), então é renderizado apenas no navegador.
const Chat = dynamic(() => import("./Chat"), {
  ssr: false,
  loading: () => <div className="grid h-dvh place-items-center text-sm text-slate-400">Carregando Copiloto…</div>,
});

export default function ChatLoader() {
  // Um QueryClient por sessão do navegador. A base de conhecimento muda pouco, então o cache dura 5 min.
  const [queryClient] = useState(
    () => new QueryClient({ defaultOptions: { queries: { staleTime: 5 * 60_000, retry: 1, refetchOnWindowFocus: false } } }),
  );
  return (
    <QueryClientProvider client={queryClient}>
      <Chat />
    </QueryClientProvider>
  );
}
