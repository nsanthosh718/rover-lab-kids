import { useCallback, useEffect, useState } from 'react';
import type { Attempt, Item, Profile, SessionRecord } from './types';
import { commitSession, getCustomItems, loadProfile, saveProfile } from './storage/db';
import { setMuted } from './lib/sound';
import { Home } from './screens/Home';
import { Welcome } from './screens/Setup';
import { Garage } from './screens/Garage';
import { Parent } from './screens/Parent';
import { Session } from './screens/session/Session';

type Screen = { name: 'home' } | { name: 'session'; mode: 'full' | 'short' } | { name: 'garage' } | { name: 'parent' };

export default function App() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [custom, setCustom] = useState<Item[]>([]);
  const [screen, setScreen] = useState<Screen>({ name: 'home' });
  const [error, setError] = useState('');

  const reload = useCallback(async () => {
    try {
      const [p, c] = await Promise.all([loadProfile(), getCustomItems()]);
      setProfile(p);
      setCustom(c as Item[]);
      setMuted(p.settings.muted);
    } catch (e) {
      setError(`Storage unavailable: ${(e as Error).message}`);
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  async function update(p: Profile) {
    setProfile(p);
    setMuted(p.settings.muted);
    await saveProfile(p);
  }

  async function commit(p: Profile, s: SessionRecord, attempts: Attempt[]) {
    await commitSession(p, s, attempts);
    setProfile(p);
  }

  if (error) return <div className="fatal">{error}</div>;
  if (!profile) return <div className="loading">Booting rover systems…</div>;

  if (!profile.setupDone)
    return (
      <div className="app">
        <Welcome onSave={(name, color) => void update({ ...profile, setupDone: true, rover: { ...profile.rover, name, color } })} />
      </div>
    );

  return (
    <div className="app">
      {screen.name === 'home' && (
        <Home
          profile={profile}
          onStart={(mode) => setScreen({ name: 'session', mode })}
          onGarage={() => setScreen({ name: 'garage' })}
          onParent={() => setScreen({ name: 'parent' })}
          onToggleMute={() => void update({ ...profile, settings: { ...profile.settings, muted: !profile.settings.muted } })}
        />
      )}
      {screen.name === 'session' && (
        <Session
          profile={profile}
          mode={screen.mode}
          customItems={custom}
          onCommit={commit}
          onExit={() => setScreen({ name: 'home' })}
        />
      )}
      {screen.name === 'garage' && (
        <Garage
          profile={profile}
          onSave={(name, color) => void update({ ...profile, rover: { ...profile.rover, name, color } })}
          onBack={() => setScreen({ name: 'home' })}
        />
      )}
      {screen.name === 'parent' && (
        <Parent
          profile={profile}
          onUpdate={(p) => void update(p)}
          onDataReplaced={() => {
            setScreen({ name: 'home' });
            void reload();
          }}
          onItemsChanged={() => void reload()}
          onBack={() => setScreen({ name: 'home' })}
        />
      )}
    </div>
  );
}
