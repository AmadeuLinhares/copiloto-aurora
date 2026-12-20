export type ToolStep = { tool: string; input: Record<string, unknown>; resultCount?: number };
export type Source = { id: string; title: string; area: string };

export type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  agent?: { id: string; name: string; emoji: string; reason: string };
  steps?: ToolStep[];
  sources?: Source[];
  suggestions?: string[];
  error?: string;
  pending?: boolean;
  feedback?: "up" | "down";
};

export type Conversation = {
  id: string;
  title: string;
  updatedAt: number;
  messages: ChatMessage[];
};

export type DocMeta = { id: string; title: string; area: string; owner: string; updated: string; tags: string[] };
