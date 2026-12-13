import { useState } from 'react';
import { Rover } from '../components/Rover';
import { ROVER_COLORS } from '../engine/rewards';

interface Props {
  initialName?: string;
  initialColor?: string;
  title: string;
  cta: string;
  onSave: (name: string, color: string) => void;
  onCancel?: () => void;
}

export function RoverForm({ initialName = '', initialColor = ROVER_COLORS[0], title, cta, onSave, onCancel }: Props) {
  const [name, setName] = useState(initialName);
  const [color, setColor] = useState(initialColor);
  const clean = name.trim().slice(0, 20);
  return (
    <div className="setup">
      <h1>{title}</h1>
      <Rover color={color} parts={[]} size={320} />
      <label className="field">
        <span>Name your rover</span>
        <input value={name} maxLength={20} onChange={(e) => setName(e.target.value)} placeholder="e.g. Brickbot, Dusty, Comet" />
      </label>
      <div className="field">
        <span>Pick a color</span>
        <div className="swatches">
          {ROVER_COLORS.map((c) => (
            <button
              key={c}
              className={`swatch ${c === color ? 'on' : ''}`}
              style={{ background: c }}
              onClick={() => setColor(c)}
              aria-label={`Color ${c}`}
            />
          ))}
        </div>
      </div>
      <div className="row">
        {onCancel && (
          <button className="btn ghost" onClick={onCancel}>
            Cancel
          </button>
        )}
        <button className="btn primary big" disabled={!clean} onClick={() => onSave(clean, color)}>
          {cta}
        </button>
      </div>
    </div>
  );
}

export function Welcome({ onSave }: { onSave: (name: string, color: string) => void }) {
  return (
    <div className="welcome">
      <p className="welcome-intro">
        Welcome to <strong>Rover Lab</strong>, Engineer. Mars Base Kepler needs a rover, and you're the one to build it.
        Every mission you finish earns a new part.
      </p>
      <RoverForm title="Build your rover" cta="Roll it out!" onSave={onSave} />
    </div>
  );
}
