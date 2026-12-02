import type { Chamber, Seat } from '../types';
import { districtLabel, stateName } from '../lib/format';
import { memberColor, partyLabel } from '../lib/parties';
import { Photo } from './Photo';

interface Props {
  seat: Seat;
  chamber: Chamber;
  x: number;
  y: number;
}

/** Hover card that follows the cursor: state first, then who holds the seat. */
export function Tooltip({ seat, chamber, x, y }: Props) {
  const m = seat.member;
  const flipX = x > window.innerWidth - 300;
  const style: React.CSSProperties = {
    left: flipX ? x - 16 : x + 16,
    top: y + 16,
    transform: flipX ? 'translateX(-100%)' : undefined,
  };
  return (
    <div className="tooltip" style={style} role="tooltip">
      <div className="tooltip-state">{stateName(seat.state)}</div>
      {m ? (
        <div className="tooltip-body">
          <Photo member={m} size="sm" />
          <div>
            <div className="tooltip-name">{m.name}</div>
            <div className="tooltip-meta">
              <span className="dot" style={{ background: memberColor(m) }} />
              {partyLabel(m.party)}
              {m.caucus ? ` (caucuses ${m.caucus === 'Democrat' ? 'D' : 'R'})` : ''}
            </div>
            <div className="tooltip-meta">
              {chamber === 'house'
                ? districtLabel(m.state, m.district).split(' · ')[1]
                : `${m.stateRank ? m.stateRank[0].toUpperCase() + m.stateRank.slice(1) + ' senator' : 'Senator'}`}
            </div>
            <div className="tooltip-hint">Click for details</div>
          </div>
        </div>
      ) : (
        <div className="tooltip-meta">Vacant seat</div>
      )}
    </div>
  );
}
