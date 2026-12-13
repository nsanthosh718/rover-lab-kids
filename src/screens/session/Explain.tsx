import { useEffect, useRef, useState } from 'react';
import type { Explanation, Item } from '../../types';
import { evaluateExplanation } from '../../engine/explain';
import { fill } from '../../engine/story';
import { listen, speechSupported } from '../../lib/speech';
import { sfx } from '../../lib/sound';
import { Stars } from '../../components/Streak';
import { passageFor } from '../../content';

export interface ExplainTarget {
  item: Item;
  chosen: number;
  correct: boolean;
}

interface Props {
  targets: ExplainTarget[];
  roverName: string;
  short: boolean;
  onDone: (exps: Explanation[]) => void;
}

export function Explain({ targets, roverName, short, onDone }: Props) {
  const [idx, setIdx] = useState(0);
  const [done, setDone] = useState<Explanation[]>([]);
  const t = targets[idx];
  if (!t) return null;
  return (
    <ExplainOne
      key={t.item.id}
      target={t}
      step={idx + 1}
      of={targets.length}
      roverName={roverName}
      short={short}
      onNext={(e) => {
        const all = [...done, e];
        if (idx + 1 >= targets.length) onDone(all);
        else {
          setDone(all);
          setIdx(idx + 1);
        }
      }}
    />
  );
}

function ExplainOne({
  target,
  step,
  of,
  roverName,
  short,
  onNext,
}: {
  target: ExplainTarget;
  step: number;
  of: number;
  roverName: string;
  short: boolean;
  onNext: (e: Explanation) => void;
}) {
  const { item, chosen, correct } = target;
  const [text, setText] = useState('');
  const [listening, setListening] = useState(false);
  const [result, setResult] = useState<Explanation | null>(null);
  const stopRef = useRef<() => void>(() => {});
  const base = useRef('');
  const f = (s: string) => fill(s, roverName);

  useEffect(() => () => stopRef.current(), []);

  const question = item.format === 'compare' ? `Column A: ${item.columnA}. Column B: ${item.columnB}.` : f(item.prompt);
  const answerText = f(item.choices[item.answer]);

  function toggleMic() {
    if (listening) {
      stopRef.current();
      setListening(false);
      return;
    }
    base.current = text ? text + ' ' : '';
    setListening(true);
    stopRef.current = listen(
      (heard) => setText(base.current + heard),
      () => setListening(false),
    );
  }

  function submit(finalText: string) {
    stopRef.current();
    setListening(false);
    const itemText = [item.prompt, item.columnA, item.columnB, ...item.choices, passageFor(item) ?? ''].join(' ');
    const fb = evaluateExplanation(finalText, itemText, short);
    sfx.correct();
    setResult({
      itemId: item.id,
      prompt: question,
      wasCorrect: correct,
      text: finalText,
      effortStar: fb.effortStar,
      clarityStar: fb.clarityStar,
      tip: fb.tip,
    });
  }

  return (
    <div className="explain">
      <div className="explain-head">
        <h2>Explain-Back {of > 1 ? `(${step} of ${of})` : ''}</h2>
        <p>
          {correct
            ? 'You got this one! Tell Mission Control how you figured it out.'
            : `This one was tricky. The answer is "${answerText}". Can you explain why it's right?`}
        </p>
      </div>
      <div className="explain-q">
        <p>{question}</p>
        <p className="your-answer">
          {correct ? '✅' : '🔁'} You picked: <strong>{f(item.choices[chosen])}</strong>
          {!correct && (
            <>
              {' '}
              · Answer: <strong>{answerText}</strong>
            </>
          )}
        </p>
      </div>

      {!result ? (
        <>
          <textarea
            className="explain-input"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={correct ? 'First I noticed… then I…' : 'It is right because…'}
            rows={short ? 2 : 4}
          />
          <div className="explain-actions">
            {speechSupported() && (
              <button className={`btn mic ${listening ? 'on' : ''}`} onClick={toggleMic}>
                {listening ? '■ Stop' : '🎤 Say it'}
              </button>
            )}
            <button className="btn ghost" onClick={() => submit('')}>
              I'm not sure yet
            </button>
            <button className="btn primary big" disabled={!text.trim()} onClick={() => submit(text.trim())}>
              Send to Mission Control
            </button>
          </div>
        </>
      ) : (
        <div className="explain-result">
          <Stars effort={result.effortStar} clarity={result.clarityStar} />
          <p className="tip">💬 {result.tip}</p>
          {!correct && (
            <div className="why-box">
              <strong>Mission Control's notes</strong>
              <p>{f(item.why)}</p>
            </div>
          )}
          <button className="btn primary big" onClick={() => onNext(result)}>
            Continue
          </button>
        </div>
      )}
    </div>
  );
}

/** One item answered right (the hardest) and one missed (the hardest); short mode keeps just one. */
export function pickExplainTargets(results: ExplainTarget[], short: boolean): ExplainTarget[] {
  const byDifficulty = (a: ExplainTarget, b: ExplainTarget) => b.item.difficulty - a.item.difficulty;
  const right = results.filter((r) => r.correct).sort(byDifficulty)[0];
  const wrong = results.filter((r) => !r.correct).sort(byDifficulty)[0];
  if (short) return [wrong ?? right].filter(Boolean) as ExplainTarget[];
  return [right, wrong].filter(Boolean) as ExplainTarget[];
}
