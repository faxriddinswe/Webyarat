export type GeminiErrorCode = "quota" | "auth" | "unavailable" | "empty" | "bad-request";

export class GeminiError extends Error {
  constructor(
    public readonly code: GeminiErrorCode,
    public readonly status: number,
  ) {
    super(`gemini:${code}`);
  }
}

export interface GeminiRequest {
  apiKey: string;
  model: string;
  system: string;
  prompt: string;
  signal?: AbortSignal;
  fetchImpl?: typeof fetch;
}

const ENDPOINT = "https://generativelanguage.googleapis.com/v1beta/models";

/** Calls Gemini generateContent in JSON mode; returns the raw JSON text. Works in browser and server. */
export async function geminiGenerate(req: GeminiRequest): Promise<string> {
  const f = req.fetchImpl ?? fetch;
  let res: Response;
  try {
    res = await f(`${ENDPOINT}/${encodeURIComponent(req.model)}:generateContent`, {
      method: "POST",
      signal: req.signal,
      headers: { "content-type": "application/json", "x-goog-api-key": req.apiKey },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: req.system }] },
        contents: [{ role: "user", parts: [{ text: req.prompt }] }],
        generationConfig: { responseMimeType: "application/json", temperature: 0.2 },
      }),
    });
  } catch {
    throw new GeminiError("unavailable", 0);
  }
  if (res.status === 429) throw new GeminiError("quota", 429);
  if (res.status === 401 || res.status === 403) throw new GeminiError("auth", res.status);
  if (res.status === 400) throw new GeminiError("bad-request", 400);
  if (!res.ok) throw new GeminiError("unavailable", res.status);
  const data = (await res.json()) as {
    candidates?: { content?: { parts?: { text?: string }[] } }[];
  };
  const text = data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? "";
  if (!text.trim()) throw new GeminiError("empty", 200);
  return text;
}
