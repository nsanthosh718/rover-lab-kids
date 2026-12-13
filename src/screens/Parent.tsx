import { useEffect, useState } from 'react';
import type { Item, Profile, SessionRecord, Subject } from '../types';
import { SUBJECTS } from '../types';
import { hashPin } from '../storage/profile';
import { exportAll, getCustomItems, importAll, listSessions, setCustomItems, wipeAll, type BackupFile } from '../storage/db';
import { addDays, dayKey } from '../engine/dates';
import { validateItem } from '../content/validate';
import { bank } from '../content';

interface Props {
  profile: Profile;
  onUpdate: (p: Profile) => void;
  onDataReplaced: () => void;
  onItemsChanged: () => void;
  onBack: () => void;
}

export function Parent(props: Props) {
  const [unlocked, setUnlocked] = useState(false);
  if (!unlocked) return <PinGate profile={props.profile} onUpdate={props.onUpdate} onOk={() => setUnlocked(true)} onBack={props.onBack} />;
  return <ParentDashboard {...props} />;
}

function PinGate({ profile, onUpdate, onOk, onBack }: { profile: Profile; onUpdate: (p: Profile) => void; onOk: () => void; onBack: () => void }) {
  const creating = !profile.parentPinHash;
  const [pin, setPin] = useState('');
  const [confirm, setConfirm] = useState('');
  const [err, setErr] = useState('');
  function submit() {
    if (!/^\d{4}$/.test(pin)) return setErr('Use 4 digits.');
    if (creating) {
      if (pin !== confirm) return setErr('The two PINs do not match.');
      onUpdate({ ...profile, parentPinHash: hashPin(pin) });
      onOk();
    } else if (hashPin(pin) === profile.parentPinHash) onOk();
    else {
      setErr('Wrong PIN.');
      setPin('');
    }
  }
  return (
    <div className="pin-gate">
      <h1>Parent area</h1>
      <p className="muted">{creating ? 'Create a 4-digit PIN to keep this area grown-ups only.' : 'Enter your PIN.'}</p>
      <input className="pin" type="password" inputMode="numeric" maxLength={4} value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))} placeholder="PIN" autoFocus />
      {creating && (
        <input className="pin" type="password" inputMode="numeric" maxLength={4} value={confirm} onChange={(e) => setConfirm(e.target.value.replace(/\D/g, ''))} placeholder="Repeat PIN" />
      )}
      {err && <p className="error">{err}</p>}
      <div className="row">
        <button className="btn ghost" onClick={onBack}>
          Back
        </button>
        <button className="btn primary" onClick={submit}>
          {creating ? 'Set PIN' : 'Unlock'}
        </button>
      </div>
    </div>
  );
}

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const SUBJ_LABEL: Record<Subject, string> = { math: 'Math', verbal: 'Verbal', reading: 'Reading' };

function ParentDashboard({ profile, onUpdate, onDataReplaced, onItemsChanged, onBack }: Props) {
  const [sessions, setSessions] = useState<SessionRecord[]>([]);
  const [custom, setCustom] = useState<Item[]>([]);
  const [msg, setMsg] = useState('');
  useEffect(() => {
    void listSessions().then(setSessions);
    void getCustomItems().then((c) => setCustom(c as Item[]));
  }, []);

  const today = dayKey();
  const weekAgo = addDays(today, -6);
  const recent = sessions.filter((s) => s.day >= weekAgo);
  const minutes = recent.reduce((a, s) => a + s.minutes, 0);
  const totals = Object.fromEntries(
    SUBJECTS.map((sub) => {
      const c = recent.reduce((a, s) => a + s.results[sub].correct, 0);
      const t = recent.reduce((a, s) => a + s.results[sub].total, 0);
      return [sub, { c, t }];
    }),
  ) as Record<Subject, { c: number; t: number }>;
  const explanations = sessions.flatMap((s) => s.explanations.map((e) => ({ ...e, day: s.day }))).slice(-6).reverse();

  async function doExport() {
    const data = await exportAll();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `rover-lab-backup-${today}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  async function doImport(file: File) {
    try {
      const data = JSON.parse(await file.text()) as BackupFile;
      if (!confirm('Replace ALL current Rover Lab data with this backup?')) return;
      await importAll(data);
      onDataReplaced();
    } catch (e) {
      setMsg(`Import failed: ${(e as Error).message}`);
    }
  }

  async function addItems(file: File) {
    try {
      const raw = JSON.parse(await file.text());
      const list: Item[] = Array.isArray(raw) ? raw : raw.items;
      const taken = new Set([...bank.items.map((i) => i.id), ...custom.map((i) => i.id)]);
      const ok: Item[] = [];
      const problems: string[] = [];
      for (const it of list) {
        const p = validateItem(it, bank.passages);
        if (taken.has(it.id)) p.push(`item ${it.id}: id already used`);
        if (p.length) problems.push(...p);
        else {
          ok.push(it);
          taken.add(it.id);
        }
      }
      const next = [...custom, ...ok];
      await setCustomItems(next);
      setCustom(next);
      setMsg(`Added ${ok.length} item(s).${problems.length ? ` Skipped: ${problems.slice(0, 5).join('; ')}` : ''}`);
      onItemsChanged();
    } catch (e) {
      setMsg(`Could not read items: ${(e as Error).message}`);
    }
  }

  async function reset() {
    if (!confirm('Erase ALL Rover Lab progress on this device? Export a backup first if unsure.')) return;
    if (!confirm('Really erase everything? This cannot be undone.')) return;
    await wipeAll();
    onDataReplaced();
  }

  function toggleDay(d: number) {
    const days = profile.settings.shortModeDays;
    onUpdate({
      ...profile,
      settings: { ...profile.settings, shortModeDays: days.includes(d) ? days.filter((x) => x !== d) : [...days, d].sort() },
    });
  }

  return (
    <div className="parent">
      <header className="garage-bar">
        <button className="btn ghost" onClick={onBack}>
          ← Exit
        </button>
        <h1>Parent area</h1>
        <span />
      </header>

      <section className="pcard">
        <h2>Last 7 days</h2>
        <div className="kpis">
          <div>
            <b>{recent.length}</b>
            <small>sessions</small>
          </div>
          <div>
            <b>{minutes}</b>
            <small>minutes</small>
          </div>
          <div>
            <b>{profile.streak.count}</b>
            <small>streak (best {profile.streak.best})</small>
          </div>
          <div>
            <b>{profile.rover.parts.length}</b>
            <small>rover parts</small>
          </div>
        </div>
        <div className="bars">
          {SUBJECTS.map((s) => {
            const { c, t } = totals[s];
            const pct = t ? Math.round((c / t) * 100) : 0;
            return (
              <div key={s} className="bar-row">
                <span>{SUBJ_LABEL[s]}</span>
                <div className="bar">
                  <div style={{ width: `${pct}%` }} />
                </div>
                <span className="bar-val">{t ? `${c}/${t} (${pct}%)` : 'no data'}</span>
              </div>
            );
          })}
        </div>
        <table className="ptable">
          <thead>
            <tr>
              <th>Day</th>
              <th>Mode</th>
              <th>Min</th>
              <th>Math</th>
              <th>Verbal</th>
              <th>Reading</th>
              <th>Build</th>
            </tr>
          </thead>
          <tbody>
            {recent
              .slice()
              .reverse()
              .map((s) => (
                <tr key={s.id}>
                  <td>{s.day}</td>
                  <td>{s.mode}</td>
                  <td>{s.minutes}</td>
                  {SUBJECTS.map((sub) => (
                    <td key={sub}>{s.results[sub].total ? `${s.results[sub].correct}/${s.results[sub].total}` : '–'}</td>
                  ))}
                  <td>{s.puzzleId ? (s.puzzleSolved ? '✓' : 'tried') : '–'}</td>
                </tr>
              ))}
            {recent.length === 0 && (
              <tr>
                <td colSpan={7} className="muted">
                  No sessions yet this week.
                </td>
              </tr>
            )}
          </tbody>
        </table>
        <p className="muted small">The full dashboard and the AI weekly summary arrive in a later milestone (M6).</p>
      </section>

      <section className="pcard">
        <h2>Recent explain-backs</h2>
        {explanations.length === 0 && <p className="muted">None yet.</p>}
        {explanations.map((e, i) => (
          <div key={i} className="exp-row">
            <small>
              {e.day} · {e.wasCorrect ? 'answered right' : 'missed'} · {e.effortStar ? '★' : '☆'} effort {e.clarityStar ? '★' : '☆'} clarity
            </small>
            <p className="q">{e.prompt}</p>
            <p>“{e.text || 'not sure yet'}”</p>
          </div>
        ))}
      </section>

      <section className="pcard">
        <h2>Settings</h2>
        <div className="field">
          <span>Short-mission days (10 min, still counts for the streak)</span>
          <div className="day-toggles">
            {DAYS.map((d, i) => (
              <button key={d} className={`day ${profile.settings.shortModeDays.includes(i) ? 'on' : ''}`} onClick={() => toggleDay(i)}>
                {d}
              </button>
            ))}
          </div>
        </div>
        <label className="check">
          <input type="checkbox" checked={profile.settings.muted} onChange={(e) => onUpdate({ ...profile, settings: { ...profile.settings, muted: e.target.checked } })} />
          Mute sounds
        </label>
        <button
          className="btn ghost small"
          onClick={() => {
            if (confirm('Clear the parent PIN? You will set a new one next time.')) onUpdate({ ...profile, parentPinHash: null });
          }}
        >
          Change PIN
        </button>
      </section>

      <section className="pcard">
        <h2>Data</h2>
        <p className="muted small">
          Everything is stored only on this device. Export a backup now and then; import it to restore or move to a new device.
        </p>
        <div className="row wrap">
          <button className="btn primary" onClick={() => void doExport()}>
            ⬇ Export backup
          </button>
          <label className="btn ghost">
            ⬆ Import backup
            <input type="file" accept="application/json,.json" hidden onChange={(e) => e.target.files?.[0] && void doImport(e.target.files[0])} />
          </label>
          <label className="btn ghost">
            ➕ Add practice items (JSON)
            <input type="file" accept="application/json,.json" hidden onChange={(e) => e.target.files?.[0] && void addItems(e.target.files[0])} />
          </label>
          <button className="btn danger" onClick={() => void reset()}>
            Erase all data
          </button>
        </div>
        <p className="muted small">Custom items: {custom.length}. Format matches src/content/items.json (see README).</p>
        {msg && <p className="note">{msg}</p>}
      </section>
    </div>
  );
}
