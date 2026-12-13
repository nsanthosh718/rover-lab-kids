import type { Profile } from '../types';
import { Rover } from '../components/Rover';
import { Freezes, StreakFlame } from '../components/Streak';
import { viewStreak } from '../engine/streak';
import { dayKey, weekday } from '../engine/dates';
import { peekBeat } from '../engine/story';
import { story } from '../content';

interface Props {
  profile: Profile;
  onStart: (mode: 'full' | 'short') => void;
  onGarage: () => void;
  onParent: () => void;
  onToggleMute: () => void;
}

export function Home({ profile, onStart, onGarage, onParent, onToggleMute }: Props) {
  const today = dayKey();
  const sv = viewStreak(profile.streak, today);
  const shortDay = profile.settings.shortModeDays.includes(weekday(today));
  const beat = peekBeat(story, profile.story);

  return (
    <div className="home">
      <header className="home-bar">
        <div className="rover-title">
          <small>Rover Lab</small>
          <h1>{profile.rover.name}</h1>
        </div>
        <div className="home-stats">
          <StreakFlame count={sv.count} frozen={sv.frozenDays} />
          <Freezes n={sv.freezesLeft} />
        </div>
        <div className="corner">
          <button className="icon-btn" onClick={onToggleMute} aria-label={profile.settings.muted ? 'Sound off' : 'Sound on'}>
            {profile.settings.muted ? '🔇' : '🔊'}
          </button>
          <button className="icon-btn" onClick={onParent} aria-label="Parent area">
            🔒
          </button>
        </div>
      </header>

      <main className="hangar">
        <div className="hangar-floor">
          <Rover color={profile.rover.color} parts={profile.rover.parts} size={440} />
        </div>

        {sv.doneToday ? (
          <div className="mission-card done-today">
            <h2>Mission complete! ✅</h2>
            <p>
              {profile.rover.name} is recharging in the hangar. The next mission unlocks tomorrow, so come back to find
              out what happens next!
            </p>
          </div>
        ) : (
          <div className="mission-card">
            <span className="quest-label">{beat ? `Chapter ${beat.chapter.number}: ${beat.chapter.title}` : 'Incoming transmission'}</span>
            <h2>{sv.count > 0 ? 'Ready for today’s mission?' : 'Your rover is waiting!'}</h2>
            {sv.frozenDays > 0 && (
              <p className="freeze-note">❄️ Freeze tokens are protecting your streak. Do a mission today to keep it going!</p>
            )}
            <div className="start-buttons">
              <button className="btn primary huge" onClick={() => onStart(shortDay ? 'short' : 'full')}>
                {shortDay ? 'Start short mission · 10 min' : 'Start mission 🚀'}
              </button>
              {!shortDay && (
                <button className="btn ghost" onClick={() => onStart('short')}>
                  Busy day? Short mission · 10 min
                </button>
              )}
            </div>
          </div>
        )}
        <button className="btn ghost garage-btn" onClick={onGarage}>
          🔧 Garage
        </button>
      </main>
    </div>
  );
}
