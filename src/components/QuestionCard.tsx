import { useState } from 'react';
import type { Item } from '../types';
import { passageFor } from '../content';
import { fill } from '../engine/story';
import { sfx } from '../lib/sound';

const PRAISE = ['Nice reasoning!', 'Systems green!', 'Sharp thinking!', 'Signal locked!', 'Great work, Engineer!'];
const LETTERS = ['A', 'B', 'C', 'D', 'E'];

interface Props {
  item: Item;
  order: number[];
  roverName: string;
  onDone: (chosen: number, correct: boolean) => void;
  nextLabel?: string;
}

export function QuestionCard({ item, order, roverName, onDone, nextLabel = 'Next' }: Props) {
  const [chosen, setChosen] = useState<number | null>(null);
  const [praise] = useState(() => PRAISE[Math.floor(Math.random() * PRAISE.length)]);
  const passage = passageFor(item);
  const answered = chosen !== null;
  const correct = chosen === item.answer;
  const t = (s: string) => fill(s, roverName);

  function pick(canonical: number) {
    if (answered) return;
    setChosen(canonical);
    if (canonical === item.answer) sfx.correct();
    else sfx.miss();
  }

  return (
    <div className="qcard">
      {passage && (
        <div className="passage" tabIndex={0}>
          {passage}
        </div>
      )}
      {item.format === 'compare' ? (
        <>
          <p className="prompt small">{t(item.prompt)}</p>
          <div className="columns">
            <div className="col">
              <small>Column A</small>
              <div>{item.columnA}</div>
            </div>
            <div className="col">
              <small>Column B</small>
              <div>{item.columnB}</div>
            </div>
          </div>
        </>
      ) : (
        <p className={`prompt ${item.format === 'analogy' ? 'analogy' : ''}`}>{t(item.prompt)}</p>
      )}
      <div className={`choices ${item.format === 'compare' ? 'two-col' : ''}`}>
        {order.map((canonical, slot) => {
          let cls = 'choice';
          if (answered && canonical === item.answer) cls += ' right';
          else if (answered && canonical === chosen) cls += ' wrong';
          else if (answered) cls += ' dim';
          return (
            <button key={canonical} className={cls} onClick={() => pick(canonical)} disabled={answered && canonical !== chosen && canonical !== item.answer}>
              <span className="letter">{LETTERS[slot]}</span>
              <span>{t(item.choices[canonical])}</span>
            </button>
          );
        })}
      </div>
      {answered && (
        <div className={`feedback ${correct ? 'good' : 'miss'}`}>
          <strong>{correct ? praise : 'Not quite, and that is how we learn.'}</strong>
          {!correct && <p>{t(item.why)}</p>}
          <button className="btn primary" onClick={() => onDone(chosen!, correct)}>
            {nextLabel}
          </button>
        </div>
      )}
    </div>
  );
}
