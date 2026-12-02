import type { Member } from '../types';
import { groupAssignments, type CommitteeIndex } from '../lib/committees';

interface Props {
  member: Member;
  index: CommitteeIndex;
  onPick: (committeeId: string) => void;
}

/** Committee assignments shown on the profile card, under the name and party. */
export function CommitteeList({ member, index, onPick }: Props) {
  const groups = groupAssignments(member, index);
  if (groups.length === 0) {
    return <p className="committees-empty">No committee assignments listed.</p>;
  }
  return (
    <section className="committees" aria-label="Committee assignments">
      <h3>Committees</h3>
      <ul>
        {groups.map(({ committee, assignment, subcommittees }) => (
          <li key={committee.id}>
            <div className="committee-line">
              <button onClick={() => onPick(committee.id)} title="Highlight this committee on the chart">
                {committee.chamber === 'joint' && !/^Joint|^Commission/.test(committee.name) ? 'Joint · ' : ''}
                {committee.name}
              </button>
              {assignment?.title && <span className="title-tag">{assignment.title}</span>}
              {!assignment && <span className="committee-note">subcommittee only</span>}
            </div>
            {subcommittees.length > 0 && (
              <details className="subcommittees">
                <summary>
                  {subcommittees.length} subcommittee{subcommittees.length > 1 ? 's' : ''}
                  {subRoles(subcommittees.map((x) => x.assignment.title))}
                </summary>
                <ul>
                  {subcommittees.map(({ committee: sc, assignment: a }) => (
                    <li key={sc.id}>
                      <button onClick={() => onPick(sc.id)}>{sc.name}</button>
                      {a.title && <em>{a.title}</em>}
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

/** "chairs 1", "ranking member on 2", … for the collapsed subcommittee summary. */
function subRoles(titles: (string | undefined)[]): string {
  const counts = new Map<string, number>();
  for (const t of titles) if (t && t !== 'Ex Officio') counts.set(t, (counts.get(t) ?? 0) + 1);
  const parts = [...counts].map(([t, n]) =>
    t === 'Chair' ? `chairs ${n}` : `${t.toLowerCase()} on ${n}`,
  );
  return parts.length ? ` · ${parts.join(', ')}` : '';
}
