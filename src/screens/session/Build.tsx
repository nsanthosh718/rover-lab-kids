import { useEffect, useRef, useState } from 'react';
import type { Cmd, PuzzleLevel } from '../../types';
import { findCell, run, shortestSolution, startState, type RoverState } from '../../engine/puzzle';
import { fill } from '../../engine/story';
import { sfx } from '../../lib/sound';

const CMD_LABEL: Record<Cmd, string> = { F: '⬆ Forward', L: '↺ Left', R: '↻ Right' };
const CMD_ICON: Record<Cmd, string> = { F: '⬆', L: '↺', R: '↻' };
const ROT: Record<string, number> = { N: 0, E: 90, S: 180, W: 270 };

interface Props {
  level: PuzzleLevel;
  roverName: string;
  color: string;
  onDone: (solved: boolean) => void;
}

export function Build({ level, roverName, color, onDone }: Props) {
  const [program, setProgram] = useState<Cmd[]>(level.starter ?? []);
  const [rover, setRover] = useState<RoverState>(startState(level));
  const [running, setRunning] = useState(false);
  const [status, setStatus] = useState<{ kind: 'idle' | 'success' | 'crash' | 'short'; msg: string }>({
    kind: 'idle',
    msg: '',
  });
  const [fails, setFails] = useState(0);
  const [hintSteps, setHintSteps] = useState(0);
  const [activeStep, setActiveStep] = useState<number | null>(null);
  const timer = useRef<number | null>(null);
  const goal = findCell(level, 'G');
  const solution = useRef(shortestSolution(level) ?? []);

  useEffect(() => () => {
    if (timer.current) window.clearTimeout(timer.current);
  }, []);

  function add(c: Cmd) {
    if (running || program.length >= level.maxCommands) return;
    sfx.tap();
    reset();
    setProgram([...program, c]);
  }
  function removeAt(i: number) {
    if (running) return;
    sfx.tap();
    reset();
    setProgram(program.filter((_, j) => j !== i));
  }
  function reset() {
    setRover(startState(level));
    setStatus({ kind: 'idle', msg: '' });
    setActiveStep(null);
  }

  function go() {
    if (running || program.length === 0) return;
    const outcome = run(level, program);
    setRunning(true);
    setRover(startState(level));
    let i = 0;
    const tick = () => {
      if (i < outcome.trail.length - 1) {
        i++;
        setRover(outcome.trail[i]);
        setActiveStep(i - 1);
        sfx.step();
        timer.current = window.setTimeout(tick, 420);
        return;
      }
      setRunning(false);
      if (outcome.kind === 'success') {
        sfx.success();
        setActiveStep(null);
        setStatus({ kind: 'success', msg: 'Beacon reached! Build complete.' });
      } else {
        sfx.crash();
        setFails((f) => f + 1);
        if (outcome.kind === 'crash') {
          setActiveStep(outcome.at);
          setStatus({
            kind: 'crash',
            msg: outcome.offMap
              ? `Whoa! Step ${outcome.at + 1} drives off the map. Fix that step and try again.`
              : `Bonk! Step ${outcome.at + 1} hits a rock. Which step should change?`,
          });
        } else {
          setActiveStep(null);
          setStatus({ kind: 'short', msg: 'The program ended before reaching the beacon. Add more steps!' });
        }
      }
    };
    timer.current = window.setTimeout(tick, 300);
  }

  const rows = level.grid.length;
  const cols = level.grid[0].length;
  const cell = Math.min(84, Math.floor(560 / cols));

  return (
    <div className="build">
      <div className="build-head">
        <h2>Build Challenge: {level.title}</h2>
        <p>{fill(level.goal, roverName)}</p>
      </div>
      <div className="build-main">
        <div className="grid" style={{ gridTemplateColumns: `repeat(${cols}, ${cell}px)`, gridTemplateRows: `repeat(${rows}, ${cell}px)` }}>
          {level.grid.flatMap((row, r) =>
            [...row].map((ch, c) => (
              <div key={`${r}-${c}`} className={`cell ${ch === '#' ? 'rock' : ''}`}>
                {ch === '#' && <span>🪨</span>}
                {r === goal.r && c === goal.c && <span className="beacon-cell">📡</span>}
              </div>
            )),
          )}
          <div
            className="grid-rover"
            style={{
              width: cell,
              height: cell,
              transform: `translate(${rover.c * cell}px, ${rover.r * cell}px)`,
            }}
          >
            <div className="grid-rover-inner" style={{ transform: `rotate(${ROT[rover.dir]}deg)`, background: color }}>
              <span>▲</span>
            </div>
          </div>
        </div>

        <div className="program-panel">
          <div className="fuel">
            Commands: {program.length} / {level.maxCommands}
          </div>
          <div className="program" aria-label="Your program. Tap a step to remove it.">
            {program.length === 0 && <span className="placeholder">Tap the buttons below to add steps</span>}
            {program.map((c, i) => (
              <button
                key={i}
                className={`chip ${activeStep === i ? (status.kind === 'crash' ? 'bad' : 'active') : ''}`}
                onClick={() => removeAt(i)}
                aria-label={`Step ${i + 1}: ${CMD_LABEL[c]}. Tap to remove.`}
              >
                <small>{i + 1}</small>
                {CMD_ICON[c]}
              </button>
            ))}
          </div>
          <div className="cmd-buttons">
            {(['F', 'L', 'R'] as Cmd[]).map((c) => (
              <button key={c} className="btn cmd" onClick={() => add(c)} disabled={running}>
                {CMD_LABEL[c]}
              </button>
            ))}
          </div>
          <div className="run-row">
            <button className="btn ghost" onClick={() => { reset(); setProgram([]); }} disabled={running}>
              Clear
            </button>
            <button className="btn primary big" onClick={go} disabled={running || program.length === 0}>
              ▶ Run
            </button>
          </div>
          <p className="hint-text">Tip: {roverName || 'the rover'} turns in place. Left and right are from the rover's point of view!</p>
        </div>
      </div>

      {status.msg && <div className={`build-status ${status.kind}`}>{status.msg}</div>}

      {status.kind === 'success' ? (
        <button className="btn primary big center" onClick={() => onDone(true)}>
          Continue
        </button>
      ) : (
        fails >= 3 && (
          <div className="help-row">
            {hintSteps < solution.current.length && (
              <button className="btn ghost" onClick={() => setHintSteps((h) => Math.min(solution.current.length, h + 3))}>
                💡 Show a hint
              </button>
            )}
            {hintSteps > 0 && (
              <div className="hint-path">
                One way starts: {solution.current.slice(0, hintSteps).map((c) => CMD_ICON[c]).join(' ')}
                {hintSteps < solution.current.length ? ' …' : ''}
              </div>
            )}
            {fails >= 5 && (
              <button className="btn ghost" onClick={() => onDone(false)}>
                Save this one for next time
              </button>
            )}
          </div>
        )
      )}
    </div>
  );
}
