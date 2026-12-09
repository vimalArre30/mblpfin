import type { Transcriber } from "./types";

const PROMPT = "Indian personal finance: rupees, UPI, Zomato, Swiggy, HDFC, SBI, auto, petrol, EMI";

async function once(buffer: Buffer, key: string) {
  const form = new FormData();
  form.append("file", new Blob([new Uint8Array(buffer)], { type: "audio/ogg" }), "voice.ogg");
  form.append("model", "whisper-large-v3");
  form.append("response_format", "verbose_json"); // includes language + duration
  form.append("prompt", PROMPT);
  const res = await fetch("https://api.groq.com/openai/v1/audio/transcriptions", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}` },
    body: form,
    signal: AbortSignal.timeout(25_000),
  });
  if (!res.ok) throw Object.assign(new Error(`Whisper ${res.status}`), { status: res.status });
  return (await res.json()) as { text: string; language?: string; duration?: number };
}

export const whisper: Transcriber = async (buffer) => {
  const key = process.env.GROQ_API_KEY;
  if (!key) throw new Error("GROQ_API_KEY not set");
  let json;
  try {
    json = await once(buffer, key);
  } catch (e) {
    const status = (e as { status?: number }).status;
    // one retry on 5xx or timeout
    if (status === undefined || status >= 500) json = await once(buffer, key);
    else throw e;
  }
  return { text: json.text ?? "", language: json.language, seconds: Math.round(json.duration ?? 0) };
};
