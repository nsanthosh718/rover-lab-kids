import { useState } from 'react';
import type { Profile } from '../types';
import { Rover } from '../components/Rover';
import { ALL_PARTS, PATCHES } from '../engine/rewards';
import { RoverForm } from './Setup';

interface Props {
  profile: Profile;
  onSave: (name: string, color: string) => void;
  onBack: () => void;
}

export function Garage({ profile, onSave, onBack }: Props) {
  const [editing, setEditing] = useState(false);
  if (editing)
    return (
      <RoverForm
        title="Customize"
        cta="Save"
        initialName={profile.rover.name}
        initialColor={profile.rover.color}
        onCancel={() => setEditing(false)}
        onSave={(n, c) => {
          onSave(n, c);
          setEditing(false);
        }}
      />
    );
  return (
    <div className="garage">
      <header className="garage-bar">
        <button className="btn ghost" onClick={onBack}>
          ← Hangar
        </button>
        <h1>Garage</h1>
        <button className="btn ghost" onClick={() => setEditing(true)}>
          🎨 Name & color
        </button>
      </header>
      <Rover color={profile.rover.color} parts={profile.rover.parts} size={380} />
      <div className="parts-grid">
        {ALL_PARTS.map((p) => {
          const owned = profile.rover.parts.includes(p.id);
          return (
            <div key={p.id} className={`part ${owned ? 'owned' : 'locked'}`}>
              <div className="part-mini">
                {owned ? <Rover color={profile.rover.color} parts={[p.id]} mood="still" size={90} /> : <span>?</span>}
              </div>
              <strong>{owned ? p.name : 'Locked'}</strong>
              <small>{owned ? p.blurb : PATCHES.some((x) => x.id === p.id) ? 'Finish a story chapter’s mission checks' : 'Complete a mission'}</small>
            </div>
          );
        })}
      </div>
    </div>
  );
}
