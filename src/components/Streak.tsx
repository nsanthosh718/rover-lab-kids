export function StreakFlame({ count, frozen = 0 }: { count: number; frozen?: number }) {
  return (
    <div className="streak" aria-label={`${count} day streak`}>
      <span className={`flame ${count > 0 ? 'lit' : ''}`}>🔥</span>
      <span className="streak-num">{count}</span>
      <span className="streak-label">day{count === 1 ? '' : 's'}</span>
      {frozen > 0 && <span className="frozen" title="Covered by freeze tokens">❄️</span>}
    </div>
  );
}

export function Freezes({ n }: { n: number }) {
  return (
    <div className="freezes" aria-label={`${n} freeze tokens`}>
      {[0, 1].map((i) => (
        <span key={i} className={i < n ? 'on' : 'off'}>❄️</span>
      ))}
    </div>
  );
}

export function Stars({ effort, clarity }: { effort: boolean; clarity: boolean }) {
  return (
    <div className="stars">
      <div className={`star ${effort ? 'on' : ''}`}>
        <span>★</span>
        <small>Effort</small>
      </div>
      <div className={`star ${clarity ? 'on' : ''}`}>
        <span>★</span>
        <small>Clarity</small>
      </div>
    </div>
  );
}
