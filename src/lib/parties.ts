import type { Member, PartyGroup } from '../types';

export const PARTY_COLORS: Record<Exclude<PartyGroup, 'O'>, string> = {
  D: '#1f4fa8', // Democratic — blue
  R: '#c8312b', // Republican — red
  I: '#ffffff', // Independent — white
};

// Distinct, muted hues for historical / minor parties (Whig, Federalist, …).
const OTHER_PALETTE = [
  '#d09a2c', '#3f8f5f', '#7a4fa3', '#2a8c96', '#b5537f',
  '#7f8a2e', '#a8623a', '#5f7393', '#4f9e82', '#9070b0',
];
const FIXED_OTHER: Record<string, string> = {
  Whig: '#d09a2c',
  Federalist: '#7a4fa3',
  Jackson: '#4a78c2', // proto-Democratic
  Adams: '#b8713f',
  'Anti Jacksonian': '#b8713f',
  'Anti-Jacksonian': '#b8713f',
  'Pro-Administration': '#7a4fa3',
  'Anti-Administration': '#3f8f5f',
  Unknown: '#9a948a',
};

export function partyColor(party: string, group: PartyGroup): string {
  if (group !== 'O') return PARTY_COLORS[group];
  if (FIXED_OTHER[party]) return FIXED_OTHER[party];
  let h = 0;
  for (const ch of party) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return OTHER_PALETTE[h % OTHER_PALETTE.length];
}

export const memberColor = (m: Member) => partyColor(m.party, m.group);

export function partyShort(m: Member): string {
  if (m.group === 'D') return 'D';
  if (m.group === 'R') return 'R';
  if (m.group === 'I') return 'I';
  return m.party.split(/\s+/).map((w) => w[0]).join('').toUpperCase();
}

export function partyLabel(party: string): string {
  if (party === 'Democrat') return 'Democratic';
  return party;
}

/**
 * Seat-order rank: left → right across the chamber.
 * Democrats, Dem-caucusing independents, minor parties, other independents,
 * GOP-caucusing independents, Republicans.
 */
export function sideRank(m: Member, otherOrder: Map<string, number>): number {
  if (m.group === 'D') return 0;
  if (m.group === 'I' && m.caucus === 'Democrat') return 1;
  if (m.group === 'O') return 2 + (otherOrder.get(m.party) ?? 0) / 100;
  if (m.group === 'I' && m.caucus === 'Republican') return 4;
  if (m.group === 'I') return 3;
  return 5; // R
}
