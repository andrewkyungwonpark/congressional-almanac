import type { Chamber, Committee, Member, MemberCommittee } from '../types';

export type CommitteeIndex = Map<string, Committee>;

export const indexCommittees = (list: Committee[] | undefined): CommitteeIndex =>
  new Map((list ?? []).map((c) => [c.id, c]));

/** Committees that can appear in a chamber's view (its own plus joint ones). */
export const committeesForChamber = (list: Committee[], chamber: Chamber) =>
  list.filter((c) => c.chamber === chamber || c.chamber === 'joint');

export interface CommitteeGroup {
  committee: Committee;
  assignment?: MemberCommittee; // undefined if the member sits only on its subcommittees
  subcommittees: { committee: Committee; assignment: MemberCommittee }[];
}

const TITLE_WEIGHT: Record<string, number> = { Chair: 0, 'Ranking Member': 1, 'Co-Chair': 2, 'Vice Chair': 3 };

/** Groups a member's assignments under their parent committees, leadership posts first. */
export function groupAssignments(m: Member, index: CommitteeIndex): CommitteeGroup[] {
  const groups = new Map<string, CommitteeGroup>();
  const ensure = (c: Committee) => {
    let g = groups.get(c.id);
    if (!g) { g = { committee: c, subcommittees: [] }; groups.set(c.id, g); }
    return g;
  };
  for (const a of m.committees ?? []) {
    const c = index.get(a.id);
    if (!c) continue;
    if (c.parent) {
      const parent = index.get(c.parent);
      if (parent) ensure(parent).subcommittees.push({ committee: c, assignment: a });
    } else {
      ensure(c).assignment = a;
    }
  }
  const weight = (g: CommitteeGroup) => TITLE_WEIGHT[g.assignment?.title ?? ''] ?? 9;
  return [...groups.values()].sort((a, b) => weight(a) - weight(b));
}

/** Members on a committee: majority then minority, each by seniority rank. */
export function roster<T extends { member: Member | null }>(seats: T[], committeeId: string) {
  const rows: { seat: T; assignment: MemberCommittee }[] = [];
  for (const seat of seats) {
    const a = seat.member?.committees?.find((x) => x.id === committeeId);
    if (a) rows.push({ seat, assignment: a });
  }
  const sideW = (a: MemberCommittee) => (a.side === 'minority' ? 1 : 0);
  return rows.sort(
    (x, y) => sideW(x.assignment) - sideW(y.assignment) || (x.assignment.rank ?? 99) - (y.assignment.rank ?? 99),
  );
}
