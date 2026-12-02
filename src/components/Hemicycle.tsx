import { memo, useMemo } from 'react';
import type { Member, Seat } from '../types';
import { hemicycle } from '../lib/hemicycle';
import { memberColor, sideRank } from '../lib/parties';

interface Props {
  seats: Seat[];
  /** Seat keys to emphasise; everything else is dimmed. null = no filter. */
  highlight: Set<string> | null;
  selectedId: string | null;
  onHover: (seat: Seat | null, e?: React.MouseEvent) => void;
  onSelect: (seat: Seat) => void;
  centerLabel: { big: string; small: string };
}

/** Orders seats left → right: D … I … other … R, vacancies at the far right. */
function orderSeats(seats: Seat[]): Seat[] {
  const otherSizes = new Map<string, number>();
  for (const s of seats) if (s.member?.group === 'O') otherSizes.set(s.member.party, (otherSizes.get(s.member.party) ?? 0) + 1);
  const otherOrder = new Map([...otherSizes].sort((a, b) => b[1] - a[1]).map(([p], i) => [p, i]));
  const rank = (m: Member | null) => (m ? sideRank(m, otherOrder) : 9);
  return [...seats].sort((a, b) => {
    const r = rank(a.member) - rank(b.member);
    if (r) return r;
    return a.key.localeCompare(b.key, 'en', { numeric: true });
  });
}

export const Hemicycle = memo(function Hemicycle({
  seats, highlight, selectedId, onHover, onSelect, centerLabel,
}: Props) {
  const ordered = useMemo(() => orderSeats(seats), [seats]);
  const layout = useMemo(() => hemicycle(ordered.length), [ordered.length]);
  const { width, height, dotRadius, points } = layout;

  return (
    <svg
      className="hemicycle"
      viewBox={`-12 -12 ${width + 24} ${height + 24}`}
      role="img"
      aria-label={`Seat map with ${seats.length} seats`}
      onMouseLeave={() => onHover(null)}
    >
      {ordered.map((seat, i) => {
        const p = points[i];
        const m = seat.member;
        const dim = highlight != null && !highlight.has(seat.key);
        const selected = m != null && m.id === selectedId;
        return (
          <circle
            key={i}
            className={`seat${m ? '' : ' vacant'}${dim ? ' dim' : ''}${selected ? ' selected' : ''}${m?.group === 'I' ? ' ind' : ''}`}
            cx={p.x}
            cy={p.y}
            r={dotRadius}
            fill={m ? memberColor(m) : 'transparent'}
            onMouseEnter={(e) => onHover(seat, e)}
            onMouseMove={(e) => onHover(seat, e)}
            onClick={() => onSelect(seat)}
          />
        );
      })}
      <text x={width / 2} y={layout.width / 2 - 40} className="center-big" textAnchor="middle">
        {centerLabel.big}
      </text>
      <text x={width / 2} y={layout.width / 2 - 6} className="center-small" textAnchor="middle">
        {centerLabel.small}
      </text>
    </svg>
  );
});
