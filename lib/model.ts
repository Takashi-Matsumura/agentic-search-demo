import { createOpenAICompatible } from "@ai-sdk/openai-compatible";

const baseURL = process.env.LLAMA_BASE_URL ?? "http://localhost:8080/v1";
const modelName = process.env.LLAMA_MODEL ?? "gemma";

const llama = createOpenAICompatible({
  name: "llama",
  baseURL,
  apiKey: process.env.LLAMA_API_KEY ?? "not-needed",
});

export const localModel = llama.chatModel(modelName);
