import type { UIMessage } from "ai";

export type RetrievedHit = {
  id: string;
  title: string;
  category: "spec" | "faq" | "incident";
  snippet: string;
  score: number;
};

export type DemoMetadata =
  | { mode: "rag"; retrieved: RetrievedHit[] }
  | { mode: "agentic" };

export type DemoUIMessage = UIMessage<DemoMetadata>;
