import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { listen, MAX_MS, NO_SPEECH_MS, PAUSE_MS, type Recognition } from "./listen";

function setup() {
  const rec: Recognition = { start: vi.fn(), abort: vi.fn(), onresult: null, onerror: null, onend: null };
  const on = { text: vi.fn(), done: vi.fn(), error: vi.fn() };
  const session = listen(rec, on);
  const say = (t: string, isFinal = false) =>
    rec.onresult!({ results: [Object.assign([{ transcript: t }], { isFinal })] });
  return { rec, on, say, session };
}

describe("listen", () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });

  it("ends after a pause when the browser never does", () => {
    const { rec, on, say } = setup();
    say("expense of 320");
    vi.advanceTimersByTime(PAUSE_MS);
    expect(on.done).toHaveBeenCalledWith("expense of 320");
    expect(rec.abort).toHaveBeenCalled();
  });
  it("is not kept open by the same words repeating", () => {
    const { on, say } = setup();
    say("chai 20");
    for (let i = 0; i < 4; i++) { vi.advanceTimersByTime(PAUSE_MS / 4); say("chai 20"); }
    expect(on.done).toHaveBeenCalledTimes(1);
  });
  it("ends at once on a final result, only once", () => {
    const { rec, on, say } = setup();
    say("chai 20", true);
    rec.onend!();
    vi.advanceTimersByTime(MAX_MS);
    expect(on.done).toHaveBeenCalledTimes(1);
  });
  it("gives up when nothing is heard", () => {
    const { on } = setup();
    vi.advanceTimersByTime(NO_SPEECH_MS);
    expect(on.done).toHaveBeenCalledWith("");
  });
  it("uses what was heard when the mic is tapped again", () => {
    const { on, say, session } = setup();
    say("auto 90");
    session.stop();
    expect(on.done).toHaveBeenCalledWith("auto 90");
  });
  it("drops everything when cancelled", () => {
    const { on, say, session } = setup();
    say("auto 90");
    session.cancel();
    vi.advanceTimersByTime(MAX_MS);
    expect(on.done).not.toHaveBeenCalled();
  });
  it("reports an error only when nothing was heard", () => {
    const { rec, on } = setup();
    rec.onerror!({ error: "not-allowed" });
    expect(on.error).toHaveBeenCalledWith("not-allowed");
  });
});
