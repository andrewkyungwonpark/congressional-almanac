import { useMemo } from 'react';
import type { Chamber, Committee, Seat } from '../types';
import { committeesForChamber, roster } from '../lib/committees';
import { memberColor } from '../lib/parties';
import { stateName } from '../lib/format';

interface Props {
  committees: Committee[];
  chamber: Chamber;
  seats: Seat[];
  value: string | null;
  onChange: (id: string | null) => void;
  onSelectSeat: (seat: Seat) => void;
}

export function CommitteeFilter({ committees, chamber, seats, value, onChange, onSelectSeat }: Props) {
  const options = useMemo(() => {
    const list = committeesForChamber(committees, chamber);
    const byName = (a: Committee, b: Committee) => a.name.localeCompare(b.name);
    const tops = (ch: Committee['chamber']) => list.filter((c) => !c.parent && c.chamber === ch).sort(byName);
    const subs = (id: string) => list.filter((c) => c.parent === id).sort(byName);
    return { own: tops(chamber), joint: tops('joint'), subs };
  }, [committees, chamber]);

  const rows = useMemo(() => (value ? roster(seats, value) : []), [seats, value]);
  const selected = committees.find((c) => c.id === value);

  const renderGroup = (list: Committee[]) =>
    list.flatMap((c) => [
      <option key={c.id} value={c.id}>{c.name}</option>,
      ...options.subs(c.id).map((s) => (
        <option key={s.id} value={s.id}>{'   — '}{s.name}</option>
      )),
    ]);

  return (
    <>
      <label className="state-filter">
        <span>Highlight a committee</span>
        <select value={value ?? ''} onChange={(e) => onChange(e.target.value || null)}>
          <option value="">All members</option>
          <optgroup label={chamber === 'house' ? 'House committees' : 'Senate committees'}>
            {renderGroup(options.own)}
          </optgroup>
          {options.joint.length > 0 && <optgroup label="Joint committees">{renderGroup(options.joint)}</optgroup>}
        </select>
      </label>

      {selected && (
        <div className="roster">
          <div className="roster-head">
            <strong>{selected.parent ? selected.fullName : selected.name}</strong>
            <span>{rows.length} {chamber === 'house' ? 'representatives' : 'senators'}</span>
            {selected.url && <a href={selected.url} target="_blank" rel="noreferrer">Committee site ↗</a>}
          </div>
          <ul className="state-list">
            {rows.map(({ seat, assignment }, i) => {
              const m = seat.member!;
              const sideBreak = i > 0 && assignment.side !== rows[i - 1].assignment.side;
              return (
                <li key={seat.key} className={sideBreak ? 'side-break' : undefined}>
                  <button onClick={() => onSelectSeat(seat)}>
                    <span className={`swatch${m.group === 'I' ? ' ind' : ''}`} style={{ background: memberColor(m) }} />
                    <span className="roster-name">
                      {m.name}
                      <small>{stateName(m.state)}</small>
                    </span>
                    {assignment.title && <span className="title-tag">{assignment.title}</span>}
                  </button>
                </li>
              );
            })}
            {rows.length === 0 && (
              <li><span className="muted">No members of this chamber sit on it.</span></li>
            )}
          </ul>
        </div>
      )}
    </>
  );
}
