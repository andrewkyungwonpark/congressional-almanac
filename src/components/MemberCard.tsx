import { useEffect } from 'react';
import type { Chamber, Member } from '../types';
import { ageOn, districtLabel, formatDate, stateName, year } from '../lib/format';
import { memberColor, partyLabel } from '../lib/parties';
import { Photo } from './Photo';
import { CommitteeList } from './CommitteeList';
import type { CommitteeIndex } from '../lib/committees';

interface Props {
  member: Member;
  chamber: Chamber;
  snapshot: string;
  isCurrent: boolean;
  onClose: () => void;
  committees: CommitteeIndex | null; // present for the current Congress
  onPickCommittee: (id: string) => void;
}

export function MemberCard({ member: m, chamber, snapshot, isCurrent, onClose, committees, onPickCommittee }: Props) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const seat =
    chamber === 'house'
      ? districtLabel(m.state, m.district)
      : `${stateName(m.state)} · ${m.stateRank ? `${cap(m.stateRank)} senator` : 'Senator'}${m.senateClass ? ` · Class ${['I', 'II', 'III'][m.senateClass - 1]}` : ''}`;

  const links: [string, string][] = [];
  if (m.url) links.push(['Official site', m.url]);
  if (m.contactForm) links.push(['Contact', m.contactForm]);
  links.push(['Biography', `https://bioguide.congress.gov/search/bio/${m.id}`]);
  if (m.wikipedia) links.push(['Wikipedia', `https://en.wikipedia.org/wiki/${encodeURIComponent(m.wikipedia.replace(/ /g, '_'))}`]);
  if (m.ballotpedia) links.push(['Ballotpedia', `https://ballotpedia.org/${encodeURIComponent(m.ballotpedia.replace(/ /g, '_'))}`]);
  if (m.govtrack) links.push(['GovTrack', `https://www.govtrack.us/congress/members/${m.govtrack}`]);
  if (isCurrent && m.social?.twitter) links.push(['X / Twitter', `https://x.com/${m.social.twitter}`]);
  if (isCurrent && m.social?.facebook) links.push(['Facebook', `https://facebook.com/${m.social.facebook}`]);
  if (isCurrent && m.social?.instagram) links.push(['Instagram', `https://instagram.com/${m.social.instagram}`]);
  if (isCurrent && m.social?.youtube) links.push(['YouTube', `https://youtube.com/${m.social.youtube.startsWith('UC') ? 'channel/' : ''}${m.social.youtube}`]);

  const rows: [string, React.ReactNode][] = [
    ['Party', <>{partyLabel(m.party)}{m.caucus && <> · caucuses with {partyLabel(m.caucus)}s</>}</>],
    ['Current term', `${formatDate(m.termStart)} – ${formatDate(m.termEnd)}`],
    ['First took office', String(year(m.firstServed))],
    ['Terms served', [m.houseTerms && `${m.houseTerms} House`, m.senateTerms && `${m.senateTerms} Senate`].filter(Boolean).join(', ')],
  ];
  if (m.birthday) {
    rows.push(['Born', isCurrent ? `${formatDate(m.birthday)} (age ${ageOn(m.birthday, snapshot)})` : formatDate(m.birthday)]);
  }
  if (isCurrent && m.office) rows.push(['Office', m.office]);
  if (isCurrent && m.phone) rows.push(['Phone', <a href={`tel:${m.phone}`}>{m.phone}</a>]);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <article
        className="card"
        role="dialog"
        aria-modal="true"
        aria-label={m.name}
        onClick={(e) => e.stopPropagation()}
        style={{ '--party': memberColor(m) } as React.CSSProperties}
      >
        <button className="card-close" onClick={onClose} aria-label="Close">×</button>
        <header className="card-head">
          <Photo member={m} size="lg" />
          <div>
            <div className="card-state">{seat}</div>
            <h2>{m.name}</h2>
            <span className={`party-pill ${m.group === 'I' ? 'ind' : ''}`}>
              {partyLabel(m.party)}
            </span>
            {m.leadership?.map((t) => (
              <div key={t} className="card-role">{t}</div>
            ))}
            {committees && <CommitteeList member={m} index={committees} onPick={onPickCommittee} />}
          </div>
        </header>
        <dl className="card-facts">
          {rows.map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
        <nav className="card-links">
          {links.map(([label, href]) => (
            <a key={label} href={href} target="_blank" rel="noreferrer">{label} ↗</a>
          ))}
        </nav>
      </article>
    </div>
  );
}

const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
