// Shared types used by both the data build script and the React app.

export type Chamber = 'house' | 'senate';

/** Broad grouping used for colour + seat ordering. */
export type PartyGroup = 'D' | 'R' | 'I' | 'O';

export interface Social {
  twitter?: string;
  facebook?: string;
  youtube?: string;
  instagram?: string;
}

export interface MemberCommittee {
  id: string; // committee or subcommittee id, e.g. "SSAF" or "SSAF13"
  title?: string; // Chair, Ranking Member, …
  rank?: number; // seniority on the committee within their side
  side?: 'majority' | 'minority';
}

export interface Committee {
  id: string;
  name: string; // short display name, e.g. "Agriculture"
  fullName: string;
  chamber: 'house' | 'senate' | 'joint';
  url?: string;
  parent?: string; // parent committee id for subcommittees
}

export interface Member {
  id: string; // bioguide id
  name: string;
  first: string;
  last: string;
  party: string; // party as recorded at the snapshot date
  group: PartyGroup;
  caucus?: string; // e.g. Independent caucusing with Democrats
  state: string; // 2-letter code
  district?: number; // House only (0 = at-large)
  senateClass?: number; // Senate only
  stateRank?: 'junior' | 'senior';
  termStart: string;
  termEnd: string;
  birthday?: string;
  gender?: 'M' | 'F';
  firstServed: string; // earliest term start in either chamber
  houseTerms: number;
  senateTerms: number;
  leadership?: string[];
  committees?: MemberCommittee[]; // current Congress only
  url?: string;
  phone?: string;
  office?: string;
  contactForm?: string;
  wikipedia?: string;
  ballotpedia?: string;
  govtrack?: number;
  social?: Social;
}

export interface Seat {
  key: string; // e.g. "CA-12" or "WA-S1"
  state: string;
  member: Member | null; // null = vacant at the snapshot date
}

export interface ChamberData {
  seats: Seat[];
  snapshot: string; // date this chamber's seat map reflects
}

export interface CongressFile {
  number: number;
  start: string;
  end: string;
  snapshot: string; // today for the current Congress, else opening day
  house: ChamberData;
  senate: ChamberData;
  committees?: Committee[]; // current Congress only
}

export interface CongressSummary {
  number: number;
  start: string;
  end: string;
  snapshot: string;
  houseSeats: number;
  senateSeats: number;
  majority: { house: string; senate: string };
}
