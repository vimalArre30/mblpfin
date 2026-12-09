export type Transcription = { text: string; language?: string; seconds: number };
export type Transcriber = (buffer: Buffer) => Promise<Transcription>;
