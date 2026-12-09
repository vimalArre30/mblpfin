import type { Transcriber } from "./types";
import { whisper } from "./whisper";
import { sarvam } from "./sarvam";

export type { Transcription, Transcriber } from "./types";

export function getTranscriber(name = process.env.TRANSCRIBER): Transcriber {
  return name === "sarvam" ? sarvam : whisper;
}

export const transcribe: Transcriber = (buffer) => getTranscriber()(buffer);
