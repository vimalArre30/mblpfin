/**
 * One spoken sentence from the browser's speech recognition, with our own end of
 * speech: iOS Safari often never marks a result final or fires `end`, which left
 * the mic listening for ever.
 */
export type Recognition = {
  start(): void;
  abort(): void;
  onresult: ((e: any) => void) | null;
  onerror: ((e: any) => void) | null;
  onend: (() => void) | null;
};

export const PAUSE_MS = 2000; // quiet after the last new word
export const NO_SPEECH_MS = 8000; // nothing heard at all
export const MAX_MS = 30000;

export function listen(
  rec: Recognition,
  on: { text(t: string): void; done(t: string): void; error(code: string): void },
) {
  let text = "";
  let over = false;
  let quiet: ReturnType<typeof setTimeout>;

  const close = () => {
    over = true;
    clearTimeout(quiet);
    clearTimeout(cap);
    try { rec.abort(); } catch {} // abort, not stop: it frees the mic at once
  };
  const finish = () => {
    if (over) return;
    close();
    on.done(text);
  };
  const wait = (ms: number) => {
    clearTimeout(quiet);
    quiet = setTimeout(finish, ms);
  };
  const cap = setTimeout(finish, MAX_MS);

  rec.onresult = (e) => {
    if (over) return;
    let t = "";
    for (let i = 0; i < e.results.length; i++) t += e.results[i][0].transcript;
    // repeats of the same words must not keep the mic open
    if (t && t !== text) {
      text = t;
      on.text(t);
      wait(PAUSE_MS);
    }
    if (e.results[e.results.length - 1].isFinal) finish();
  };
  rec.onerror = (e) => {
    if (over) return;
    if (!text) on.error(e?.error || "");
    finish();
  };
  rec.onend = finish;

  try {
    rec.start();
  } catch (err) {
    close();
    throw err;
  }
  wait(NO_SPEECH_MS);

  return {
    /** the user tapped the mic: use what has been heard */
    stop: finish,
    /** the form went away: drop it */
    cancel: () => { if (!over) close(); },
  };
}
