/**
 * Offline explain-back feedback (M1). M4 replaces this with AI evaluation through the proxy,
 * keeping this as the fallback when the AI is unavailable or its output fails validation.
 * The child never sees a number: only an effort star, a clarity star and one kind tip.
 */
const REASON_WORDS = /\b(because|since|so|means|if|then|which|that's why|therefore|first|next|after|equals|is the same as|cause)\b/i;
const MIN_EFFORT_WORDS = 8;

export interface ExplainFeedback {
  effortStar: boolean;
  clarityStar: boolean;
  tip: string;
}

function words(text: string): string[] {
  return text.trim().split(/\s+/).filter(Boolean);
}

export function evaluateExplanation(text: string, itemText: string, short = false): ExplainFeedback {
  const w = words(text);
  const effortStar = w.length >= (short ? 5 : MIN_EFFORT_WORDS);
  const hasReason = REASON_WORDS.test(text);
  const itemWords = new Set(
    words(itemText.toLowerCase().replace(/[^a-z0-9/ ]/g, ' ')).filter((x) => x.length > 3 || /\d/.test(x)),
  );
  const mentionsItem = w.some((x) => itemWords.has(x.toLowerCase().replace(/[^a-z0-9/]/g, '')));
  const clarityStar = hasReason && (mentionsItem || /\d/.test(text));

  let tip: string;
  if (w.length === 0) tip = 'Next time, try saying just one sentence about how you started. Every explanation counts!';
  else if (!effortStar)
    tip = 'Good start! Try adding one more step: what did you look at first, and what did that tell you?';
  else if (!hasReason)
    tip = 'Try using the word "because" to connect your answer to your reason. It makes your thinking easy to follow.';
  else if (!mentionsItem && !/\d/.test(text))
    tip = 'Nice reasoning! Next time, point to a specific number or word from the question to back it up.';
  else
    tip = 'Super clear! You explained your steps like a real engineer. Mission Control could follow every move.';
  return { effortStar, clarityStar, tip };
}
