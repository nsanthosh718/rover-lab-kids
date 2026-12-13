import { useMemo, useRef, useState } from 'react';
import type { Attempt, Explanation, PartId, Profile, SessionRecord, Subject } from '../../types';
import { SUBJECTS } from '../../types';
import { allItems, levels as puzzleLevels, story } from '../../content';
import { adjustLevel, planDrill, updateStat, type DrillBlock } from '../../engine/drill';
import { seeded } from '../../engine/random';
import { completeDay } from '../../engine/streak';
import { dayKey } from '../../engine/dates';
import { nextSessionPart, partInfo } from '../../engine/rewards';
import {
  advanceBeat,
  fill,
  makeChoice,
  markChecksDone,
  needsChecks,
  needsChoice,
  peekBeat,
  sessionIndexInChapter,
} from '../../engine/story';
import { Rover } from '../../components/Rover';
import { QuestionCard } from '../../components/QuestionCard';
import { StreakFlame } from '../../components/Streak';
import { Build } from './Build';
import { Explain, pickExplainTargets, type ExplainTarget } from './Explain';
import { sfx } from '../../lib/sound';
import type { Item } from '../../types';

type Phase = 'briefing' | 'drill' | 'build' | 'explain' | 'reward' | 'cliffhanger' | 'checks' | 'choice' | 'done';

const SUBJECT_NAME: Record<Subject | 'mixed', string> = {
  math: 'Math Reasoning',
  verbal: 'Word Power',
  reading: 'Reading Scan',
  mixed: 'Quick Systems Check',
};

const GENERIC_DINNER = [
  'What was the hardest question today, and how did you think it through?',
  'Explain one thing you learned today as if I were five years old.',
  'If you could add any part to your rover, what would it do?',
];

// Hard cap is 30 minutes: these checkpoints keep the session finishing decisively.
const SKIP_BUILD_AFTER_MIN = 22;
const SKIP_EXPLAIN_AFTER_MIN = 26;

interface Props {
  profile: Profile;
  mode: 'full' | 'short';
  customItems: Item[];
  onCommit: (p: Profile, s: SessionRecord, attempts: Attempt[]) => Promise<void>;
  onExit: () => void;
}

interface Answered extends ExplainTarget {
  subject: Subject;
}

export function Session({ profile, mode, customItems, onCommit, onExit }: Props) {
  const today = dayKey();
  const short = mode === 'short';
  const startedAt = useRef(new Date());
  const sessionId = useRef(`s-${startedAt.current.getTime()}`);
  const name = profile.rover.name;
  const f = (s: string) => fill(s, name);

  const plan = useMemo(() => {
    const rng = seeded(startedAt.current.getTime());
    const blocks = planDrill(allItems(customItems), profile.itemStats, profile.levels, mode, today, rng);
    const beatA = peekBeat(story, profile.story);
    const posInChapter = beatA ? sessionIndexInChapter(beatA.index) : 0;
    const mission = beatA
      ? beatA.chapter.missions[posInChapter]
      : 'Keep {rover} in top shape while Mission Control decodes the next transmission.';
    const dinner = beatA ? beatA.chapter.dinner[posInChapter] : GENERIC_DINNER[profile.sessionsCompleted % GENERIC_DINNER.length];
    const level = puzzleLevels[profile.puzzleLevel % puzzleLevels.length];
    return { blocks, beatA, mission, dinner, level };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const [phase, setPhase] = useState<Phase>('briefing');
  const [storyP, setStoryP] = useState(profile.story);
  const [beatsRead, setBeatsRead] = useState<string[]>([]);
  const [answered, setAnswered] = useState<Answered[]>([]);
  const [subjectLevels, setSubjectLevels] = useState(profile.levels);
  const [puzzleSolved, setPuzzleSolved] = useState<boolean | null>(null);
  const [committed, setCommitted] = useState<{ profile: Profile; session: SessionRecord } | null>(null);
  const [reward, setReward] = useState<{ part: PartId | null; freezesUsed: number; streak: number } | null>(null);
  const [checkAttempts, setCheckAttempts] = useState<Attempt[]>([]);
  const [newPatch, setNewPatch] = useState<PartId | null>(null);

  const minutes = () => (Date.now() - startedAt.current.getTime()) / 60000;

  function readBeat(chapterId: string, index: number): string[] {
    const reads = [...beatsRead, `${chapterId}#${index}`];
    setBeatsRead(reads);
    setStoryP((p) => advanceBeat(p));
    return reads;
  }

  function afterDrill(levelsNow: Record<Subject, number>, ans: Answered[]) {
    setSubjectLevels(levelsNow);
    setAnswered(ans);
    if (minutes() > SKIP_BUILD_AFTER_MIN) afterBuild(null, ans, levelsNow);
    else setPhase('build');
  }

  function afterBuild(solved: boolean | null, ans = answered, lv = subjectLevels) {
    setPuzzleSolved(solved);
    if (minutes() > SKIP_EXPLAIN_AFTER_MIN || ans.length === 0) void startReward(solved, [], ans, lv);
    else setPhase('explain');
  }

  async function startReward(solved: boolean | null, exps: Explanation[], answered: Answered[], subjectLevels: Record<Subject, number>) {
    const part = nextSessionPart(profile.rover.parts);
    const streakUpd = completeDay(profile.streak, today);
    const itemStats = { ...profile.itemStats };
    for (const a of answered) itemStats[a.item.id] = updateStat(itemStats[a.item.id], a.correct, today);
    const results = Object.fromEntries(
      SUBJECTS.map((s) => {
        const of = answered.filter((a) => a.subject === s);
        return [s, { correct: of.filter((a) => a.correct).length, total: of.length }];
      }),
    ) as SessionRecord['results'];
    const p: Profile = {
      ...profile,
      itemStats,
      levels: subjectLevels,
      streak: streakUpd.streak,
      rover: { ...profile.rover, parts: part ? [...profile.rover.parts, part.id] : profile.rover.parts },
      puzzleLevel: solved ? profile.puzzleLevel + 1 : profile.puzzleLevel,
      sessionsCompleted: profile.sessionsCompleted + 1,
      story: storyP,
    };
    const end = new Date();
    const s: SessionRecord = {
      id: sessionId.current,
      day: today,
      mode,
      startedAt: startedAt.current.toISOString(),
      endedAt: end.toISOString(),
      minutes: Math.max(1, Math.round((end.getTime() - startedAt.current.getTime()) / 60000)),
      results,
      puzzleId: solved === null ? null : plan.level.id,
      puzzleSolved: !!solved,
      explanations: exps,
      partEarned: part?.id ?? null,
      beatsRead,
      dinnerPrompt: plan.dinner,
    };
    const attempts: Attempt[] = answered.map((a) => ({
      itemId: a.item.id,
      subject: a.subject,
      skill: a.item.skill,
      correct: a.correct,
      chosen: a.chosen,
      at: end.toISOString(),
      day: today,
      sessionId: sessionId.current,
      source: 'drill',
    }));
    await onCommit(p, s, attempts);
    setCommitted({ profile: p, session: s });
    setReward({ part: part?.id ?? null, freezesUsed: streakUpd.freezesUsed, streak: streakUpd.streak.count });
    sfx.part();
    setPhase('reward');
  }

  function afterStory(p = storyP, reads = beatsRead) {
    if (needsChecks(story, p)) setPhase('checks');
    else if (needsChoice(story, p)) setPhase('choice');
    else void finish(p, checkAttempts, newPatch, reads);
  }

  async function finish(p: typeof storyP, extra: Attempt[], patch: PartId | null, reads = beatsRead) {
    if (!committed) return;
    const parts = patch && !committed.profile.rover.parts.includes(patch) ? [...committed.profile.rover.parts, patch] : committed.profile.rover.parts;
    const prof: Profile = { ...committed.profile, story: p, rover: { ...committed.profile.rover, parts } };
    const sess: SessionRecord = { ...committed.session, beatsRead: reads };
    await onCommit(prof, sess, extra);
    setCommitted({ profile: prof, session: sess });
    setPhase('done');
  }

  const roverParts = committed?.profile.rover.parts ?? profile.rover.parts;

  return (
    <div className="session">
      <header className="session-bar">
        <PhaseTrack phase={phase} short={short} />
        {phase === 'briefing' && (
          <button className="btn ghost small" onClick={onExit}>
            Not now
          </button>
        )}
      </header>

      {phase === 'briefing' && (
        <section className="panel briefing">
          <Rover color={profile.rover.color} parts={profile.rover.parts} size={260} />
          {plan.beatA ? (
            <div className="story-beat">
              <div className="chapter-tag">
                Mission Log · Chapter {plan.beatA.chapter.number}: {plan.beatA.chapter.title}
              </div>
              <p>{f(plan.beatA.chapter.beats[plan.beatA.index])}</p>
            </div>
          ) : (
            <div className="story-beat">
              <div className="chapter-tag">Mission Log</div>
              <p>Mission Control is decoding the next transmission from the disk. New chapters are on their way!</p>
            </div>
          )}
          <div className="quest">
            <span className="quest-label">Today's mission</span>
            <p>{f(plan.mission)}</p>
            <small>
              {short ? '1 quick systems check · 1 build · 1 explain-back (about 10 min)' : '3 systems checks · 1 build · explain-back (about 20 min)'}
            </small>
          </div>
          <button
            className="btn primary big"
            onClick={() => {
              sfx.tap();
              if (plan.beatA) readBeat(plan.beatA.chapterId, plan.beatA.index);
              setPhase('drill');
            }}
          >
            Launch mission 🚀
          </button>
        </section>
      )}

      {phase === 'drill' && (
        <Drill blocks={plan.blocks} roverName={name} levels={profile.levels} color={profile.rover.color} parts={profile.rover.parts} onDone={afterDrill} />
      )}

      {phase === 'build' && (
        <section className="panel">
          <Build level={plan.level} roverName={name} color={profile.rover.color} onDone={(s) => afterBuild(s)} />
        </section>
      )}

      {phase === 'explain' && (
        <section className="panel">
          <Explain
            targets={pickExplainTargets(answered, short)}
            roverName={name}
            short={short}
            onDone={(exps) => void startReward(puzzleSolved, exps, answered, subjectLevels)}
          />
        </section>
      )}

      {phase === 'reward' && reward && (
        <section className="panel reward">
          <h2>{reward.part ? 'Upgrade unlocked!' : 'Rover systems at 100%!'}</h2>
          <Rover color={profile.rover.color} parts={roverParts} highlight={reward.part} mood="happy" size={340} />
          {reward.part ? (
            <p className="part-name">
              <strong>{partInfo(reward.part).name}</strong>: {partInfo(reward.part).blurb}
            </p>
          ) : (
            <p className="part-name">Every part is installed. New parts arrive with the next chapters.</p>
          )}
          <div className="reward-streak">
            <StreakFlame count={reward.streak} />
            {reward.freezesUsed > 0 && <p className="freeze-note">❄️ A freeze token kept your streak safe!</p>}
          </div>
          <button
            className="btn primary big"
            onClick={() => {
              const b = peekBeat(story, storyP);
              if (b) setPhase('cliffhanger');
              else afterStory();
            }}
          >
            {peekBeat(story, storyP) ? "Read tonight's mission log" : 'Continue'}
          </button>
        </section>
      )}

      {phase === 'cliffhanger' && (() => {
        const b = peekBeat(story, storyP)!;
        return (
          <section className="panel cliffhanger">
            <div className="chapter-tag">
              Chapter {b.chapter.number}: {b.chapter.title}
            </div>
            <p className="story-text">{f(b.chapter.beats[b.index])}</p>
            <button
              className="btn primary big"
              onClick={() => {
                const next = advanceBeat(storyP);
                const reads = readBeat(b.chapterId, b.index);
                afterStory(next, reads);
              }}
            >
              {b.isLast ? 'Mission checks →' : 'To be continued…'}
            </button>
          </section>
        );
      })()}

      {phase === 'checks' && (
        <MissionChecks
          chapterId={storyP.chapterId}
          roverName={name}
          sessionId={sessionId.current}
          onDone={(atts) => {
            const p = markChecksDone(story, storyP);
            const patch = story.chapters[storyP.chapterId].patch ?? null;
            setStoryP(p);
            setCheckAttempts(atts);
            setNewPatch(patch);
            if (patch) sfx.part();
            if (needsChoice(story, p)) setPhase('choice');
            else void finish(p, atts, patch);
          }}
        />
      )}

      {phase === 'choice' && (() => {
        const ch = story.chapters[storyP.chapterId];
        if (!ch?.choice) return null;
        return (
          <section className="panel choice-point">
            {newPatch && (
              <div className="patch-earned">
                🏅 Mission checks complete! You earned the <strong>{partInfo(newPatch).name}</strong>.
              </div>
            )}
            <h2>{f(ch.choice!.prompt)}</h2>
            <p className="muted">Your choice changes the next chapter.</p>
            <div className="choice-cards">
              {ch.choice!.options.map((o) => (
                <button
                  key={o.id}
                  className="choice-card"
                  onClick={() => {
                    sfx.success();
                    // Don't switch storyP here: this screen must keep rendering the chapter being chosen from.
                    void finish(makeChoice(story, storyP, o.id), checkAttempts, newPatch);
                  }}
                >
                  <span className="choice-icon">{o.id === 'canyon' ? '🏜️' : '🕳️'}</span>
                  <strong>{o.label}</strong>
                  <small>{o.blurb}</small>
                </button>
              ))}
            </div>
          </section>
        );
      })()}

      {phase === 'done' && committed && (
        <Done profile={committed.profile} session={committed.session} newPatch={newPatch} onExit={onExit} />
      )}
    </div>
  );
}

function PhaseTrack({ phase, short }: { phase: Phase; short: boolean }) {
  const steps: [string, Phase[]][] = [
    ['Briefing', ['briefing']],
    ['Systems', ['drill']],
    ['Build', ['build']],
    ['Explain', ['explain']],
    ['Upgrade', ['reward', 'cliffhanger', 'checks', 'choice', 'done']],
  ];
  const at = steps.findIndex(([, ps]) => ps.includes(phase));
  return (
    <ol className="phase-track">
      {steps.map(([label], i) => (
        <li key={label} className={i < at ? 'done' : i === at ? 'now' : ''}>
          {label}
        </li>
      ))}
      {short && <li className="short-tag">Short mission</li>}
    </ol>
  );
}

function Drill({
  blocks,
  roverName,
  levels,
  color,
  parts,
  onDone,
}: {
  blocks: DrillBlock[];
  roverName: string;
  levels: Record<Subject, number>;
  color: string;
  parts: PartId[];
  onDone: (levels: Record<Subject, number>, answered: Answered[]) => void;
}) {
  const [b, setB] = useState(0);
  const [i, setI] = useState(0);
  const [answered, setAnswered] = useState<Answered[]>([]);
  const [lv, setLv] = useState(levels);
  const [between, setBetween] = useState(false);
  const block = blocks[b];
  const planned = block?.items[i];
  const charge = Math.round(((b + (between ? 1 : 0)) / blocks.length) * 100);

  function answer(chosen: number, correct: boolean) {
    const a: Answered = { item: planned.item, chosen, correct, subject: planned.item.subject };
    const all = [...answered, a];
    setAnswered(all);
    if (i + 1 < block.items.length) {
      setI(i + 1);
      return;
    }
    // block finished: nudge target levels per subject in this block
    let next = { ...lv };
    for (const s of SUBJECTS) {
      const inBlock = all.slice(all.length - block.items.length).filter((x) => x.subject === s);
      if (inBlock.length) next = { ...next, [s]: adjustLevel(next[s], inBlock.filter((x) => x.correct).length, inBlock.length) };
    }
    setLv(next);
    if (b + 1 >= blocks.length) onDone(next, all);
    else setBetween(true);
  }

  if (between) {
    return (
      <section className="panel between">
        <h2>Block complete!</h2>
        <Rover color={color} parts={parts} mood="happy" size={240} />
        <Battery pct={charge} />
        <p>Battery charging… {charge < 100 ? 'one more check to go!' : ''}</p>
        <button
          className="btn primary big"
          onClick={() => {
            setBetween(false);
            setB(b + 1);
            setI(0);
          }}
        >
          Next: {SUBJECT_NAME[blocks[b + 1].subject]}
        </button>
      </section>
    );
  }

  return (
    <section className="panel drill">
      <div className="drill-head">
        <div>
          <span className="block-name">{SUBJECT_NAME[block.subject]}</span>
          <span className="block-count">
            {blocks.length > 1 ? `Check ${b + 1} of ${blocks.length}` : ''}
          </span>
        </div>
        <div className="dots">
          {block.items.map((_, k) => (
            <span key={k} className={k < i ? 'dot done' : k === i ? 'dot now' : 'dot'} />
          ))}
        </div>
        <Battery pct={charge} small />
      </div>
      <QuestionCard key={`${b}-${i}`} item={planned.item} order={planned.order} roverName={roverName} onDone={answer} />
    </section>
  );
}

function Battery({ pct, small }: { pct: number; small?: boolean }) {
  return (
    <div className={`battery ${small ? 'small' : ''}`} aria-label={`Battery ${pct}%`}>
      <div className="battery-fill" style={{ width: `${pct}%` }} />
      <span>⚡</span>
    </div>
  );
}

function MissionChecks({
  chapterId,
  roverName,
  sessionId,
  onDone,
}: {
  chapterId: string;
  roverName: string;
  sessionId: string;
  onDone: (a: Attempt[]) => void;
}) {
  const ch = story.chapters[chapterId];
  const [i, setI] = useState(0);
  const [atts, setAtts] = useState<Attempt[]>([]);
  const orders = useMemo(() => {
    const rng = seeded(Date.now());
    return ch.checks.map((c) => {
      const idx = c.choices.map((_, k) => k);
      for (let k = idx.length - 1; k > 0; k--) {
        const j = Math.floor(rng() * (k + 1));
        [idx[k], idx[j]] = [idx[j], idx[k]];
      }
      return idx;
    });
  }, [ch]);
  const item = ch.checks[i];
  return (
    <section className="panel checks">
      <div className="drill-head">
        <div>
          <span className="block-name">Mission Check</span>
          <span className="block-count">
            Chapter {ch.number} · {i + 1} of {ch.checks.length}
          </span>
        </div>
      </div>
      <QuestionCard
        key={item.id}
        item={item}
        order={orders[i]}
        roverName={roverName}
        nextLabel={i + 1 < ch.checks.length ? 'Next check' : 'Finish'}
        onDone={(chosen, correct) => {
          const now = new Date();
          const all = [
            ...atts,
            {
              itemId: item.id,
              subject: 'reading' as const,
              skill: item.skill,
              correct,
              chosen,
              at: now.toISOString(),
              day: dayKey(now),
              sessionId,
              source: 'mission-check' as const,
            },
          ];
          setAtts(all);
          if (i + 1 < ch.checks.length) setI(i + 1);
          else onDone(all);
        }}
      />
    </section>
  );
}

function Done({
  profile,
  session,
  newPatch,
  onExit,
}: {
  profile: Profile;
  session: SessionRecord;
  newPatch: PartId | null;
  onExit: () => void;
}) {
  const [parentCard, setParentCard] = useState(false);
  const exp = session.explanations[0];
  const f = (s: string) => fill(s, profile.rover.name);
  return (
    <section className="panel done">
      <h2>See you tomorrow, Engineer!</h2>
      <Rover color={profile.rover.color} parts={profile.rover.parts} highlight={newPatch} size={300} />
      <p className="muted">{f('{rover} is parked and recharging. The next mission unlocks tomorrow.')}</p>
      {newPatch && (
        <p className="patch-earned">🏅 You earned the {partInfo(newPatch).name}!</p>
      )}
      <StreakFlame count={profile.streak.count} />
      {!parentCard ? (
        <button className="btn ghost" onClick={() => setParentCard(true)}>
          👪 Show the card for a grown-up
        </button>
      ) : (
        <div className="parent-card">
          <h3>Parent check-in (2 min)</h3>
          {exp ? (
            <p>
              <strong>Today's explain-back:</strong> "{exp.text || '(said "not sure yet")'}"
              <br />
              <small>Question: {exp.prompt}</small>
            </p>
          ) : (
            <p>No explain-back today (short on time).</p>
          )}
          <p>
            <strong>Ask at dinner:</strong> {f(session.dinnerPrompt)}
          </p>
        </div>
      )}
      <button className="btn primary big" onClick={onExit}>
        Back to the hangar
      </button>
    </section>
  );
}
