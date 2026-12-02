import type { Seat } from '../types';
import { partyColor, partyLabel } from '../lib/parties';

interface Row {
  label: string;
  color: string;
  count: number;
  white?: boolean;
  vacant?: boolean;
}

export function Legend({ seats }: { seats: Seat[] }) {
  const map = new Map<string, Row>();
  let vacant = 0;
  for (const s of seats) {
    const m = s.member;
    if (!m) { vacant++; continue; }
    const row = map.get(m.party) ?? {
      label: partyLabel(m.party), color: partyColor(m.party, m.group), count: 0, white: m.group === 'I',
    };
    row.count++;
    map.set(m.party, row);
  }
  const rows = [...map.values()].sort((a, b) => b.count - a.count);
  if (vacant) rows.push({ label: 'Vacant', color: 'transparent', count: vacant, vacant: true });
  const filled = seats.length - vacant;
  const majority = Math.floor(seats.length / 2) + 1;

  return (
    <div className="legend">
      <div className="bar" aria-hidden>
        {rows.filter((r) => !r.vacant).map((r) => (
          <span key={r.label} style={{ flex: r.count, background: r.color }} title={`${r.label}: ${r.count}`} />
        ))}
        {vacant > 0 && <span className="bar-vacant" style={{ flex: vacant }} />}
        <i className="bar-majority" style={{ left: `${(majority / seats.length) * 100}%` }} />
      </div>
      <ul>
        {rows.map((r) => (
          <li key={r.label}>
            <span className={`swatch${r.white ? ' ind' : ''}${r.vacant ? ' vacant' : ''}`} style={{ background: r.color }} />
            <span className="legend-label">{r.label}</span>
            <strong>{r.count}</strong>
          </li>
        ))}
      </ul>
      <p className="legend-note">
        {filled} of {seats.length} seats filled · {majority} needed for a majority
      </p>
    </div>
  );
}
