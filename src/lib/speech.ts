// Web Speech API: available in Chrome/Edge and some Safari versions. Typing is always the fallback.
interface Recognition {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
  start(): void;
  stop(): void;
}

function ctor(): (new () => Recognition) | null {
  const w = window as unknown as Record<string, unknown>;
  return ((w.SpeechRecognition ?? w.webkitSpeechRecognition) as new () => Recognition) ?? null;
}

export const speechSupported = () => typeof window !== 'undefined' && !!ctor();

/** Starts listening; calls onText with the full transcript so far. Returns a stop function. */
export function listen(onText: (t: string) => void, onEnd: () => void): () => void {
  const C = ctor();
  if (!C) {
    onEnd();
    return () => {};
  }
  const r = new C();
  r.lang = 'en-US';
  r.interimResults = true;
  r.continuous = true;
  r.onresult = (e) => {
    let text = '';
    for (let i = 0; i < e.results.length; i++) text += e.results[i][0].transcript;
    onText(text.trim());
  };
  r.onend = onEnd;
  r.onerror = onEnd;
  try {
    r.start();
  } catch {
    onEnd();
  }
  return () => r.stop();
}
