// ─── AI Provider Adapters ────────────────────────────────────────────────────
// Unified interface for all AI providers

export interface AICompletionRequest {
  prompt: string;
  systemPrompt?: string;
  model?: string;
  temperature?: number;
  maxTokens?: number;
}

export interface AICompletionResponse {
  text: string;
  model: string;
  provider: string;
  usage?: { promptTokens?: number; completionTokens?: number };
}

// ─── OpenAI Adapter ──────────────────────────────────────────────────────────

export async function openaiComplete(
  req: AICompletionRequest
): Promise<AICompletionResponse> {
  const OpenAI = (await import("openai")).default;
  const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

  const model = req.model ?? "gpt-4o-mini";
  const messages: { role: "system" | "user"; content: string }[] = [];
  if (req.systemPrompt) messages.push({ role: "system", content: req.systemPrompt });
  messages.push({ role: "user", content: req.prompt });

  const res = await client.chat.completions.create({
    model,
    messages,
    temperature: req.temperature ?? 0.7,
    max_tokens: req.maxTokens ?? 1024,
  });

  return {
    text: res.choices[0]?.message?.content ?? "",
    model,
    provider: "openai",
    usage: {
      promptTokens: res.usage?.prompt_tokens,
      completionTokens: res.usage?.completion_tokens,
    },
  };
}

// ─── HuggingFace Adapter ─────────────────────────────────────────────────────

export type HFTask =
  | "text-generation"
  | "summarization"
  | "text-classification"
  | "translation";

export async function huggingfaceInfer(
  req: AICompletionRequest & { task?: HFTask }
): Promise<AICompletionResponse> {
  const { HfInference } = await import("@huggingface/inference");
  const hf = new HfInference(process.env.HUGGINGFACE_API_KEY);

  const model = req.model ?? "mistralai/Mistral-7B-Instruct-v0.2";
  const task = req.task ?? "text-generation";

  let text = "";

  if (task === "text-generation") {
    const prompt = req.systemPrompt
      ? `${req.systemPrompt}\n\n${req.prompt}`
      : req.prompt;
    const result = await hf.textGeneration({
      model,
      inputs: prompt,
      parameters: {
        max_new_tokens: req.maxTokens ?? 512,
        temperature: req.temperature ?? 0.7,
        return_full_text: false,
      },
    });
    text = result.generated_text;
  } else if (task === "summarization") {
    const result = await hf.summarization({
      model: req.model ?? "facebook/bart-large-cnn",
      inputs: req.prompt,
    });
    text = result.summary_text;
  } else if (task === "text-classification") {
    const result = await hf.textClassification({
      model: req.model ?? "distilbert-base-uncased-finetuned-sst-2-english",
      inputs: req.prompt,
    });
    text = result.map((r) => `${r.label} (${(r.score * 100).toFixed(1)}%)`).join(", ");
  } else if (task === "translation") {
    const result = await hf.translation({
      model: req.model ?? "Helsinki-NLP/opus-mt-en-pt",
      inputs: req.prompt,
    });
    text = Array.isArray(result)
      ? result.map((r) => r.translation_text).join(" ")
      : (result as { translation_text: string }).translation_text;
  }

  return { text, model, provider: "huggingface" };
}

// ─── Unified dispatcher ───────────────────────────────────────────────────────

export async function runAI(
  provider: "openai" | "huggingface",
  req: AICompletionRequest & { task?: HFTask }
): Promise<AICompletionResponse> {
  if (provider === "openai") return openaiComplete(req);
  return huggingfaceInfer(req);
}
