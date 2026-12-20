// Esquemas Zod compartilhados entre o front-end (React Hook Form) e as rotas da API.
// Uma única fonte de verdade para as regras de validação.
import { z } from "zod";

export const QUESTION_MAX = 2000;

export const QuestionSchema = z
  .string()
  .trim()
  .min(3, "Escreva uma pergunta com pelo menos 3 caracteres.")
  .max(QUESTION_MAX, `A pergunta pode ter no máximo ${QUESTION_MAX} caracteres.`);

/** Formulário do campo de pergunta (React Hook Form + zodResolver). */
export const ChatFormSchema = z.object({ question: QuestionSchema });
export type ChatFormValues = z.infer<typeof ChatFormSchema>;

/** Corpo de POST /api/chat. Respostas antigas do assistente podem ser longas, por isso o limite maior. */
export const ChatRequestSchema = z.object({
  messages: z
    .array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().min(1).max(8000) }))
    .min(1)
    .max(40)
    .refine((msgs) => msgs[msgs.length - 1].role === "user", "A última mensagem deve ser do usuário")
    .refine((msgs) => QuestionSchema.safeParse(msgs[msgs.length - 1].content).success, "Pergunta inválida"),
});
export type ChatRequest = z.infer<typeof ChatRequestSchema>;

/** Corpo de POST /api/summarize. */
export const SummarizeRequestSchema = z.object({ docId: z.string().min(1).max(100) });

/** Filtro do catálogo de documentos (React Hook Form). */
export const DocFilterSchema = z.object({ filter: z.string().max(100) });
export type DocFilterValues = z.infer<typeof DocFilterSchema>;
