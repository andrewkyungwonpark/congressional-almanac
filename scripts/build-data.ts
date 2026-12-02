/**
 * Builds public/data/*.json from the open @unitedstates/congress-legislators dataset.
 *
 *   npm run data            # downloads the YAML files, then builds
 *   npm run data -- --local # reuse YAML already in ./raw
 *
 * Output:
 *   public/data/index.json        – list of every Congress with summary info
 *   public/data/congress-N.json   – seat-by-seat snapshot of Congress N
 */
import { CORE_SCHEMA, load } from 'js-yaml';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type {
  CongressFile,
  CongressSummary,
  Member,
  PartyGroup,
  Seat,
  Social,
} from '../src/types.ts';

const RAW_DIR = join(import.meta.dirname, '..', 'raw');
const OUT_DIR = join(import.meta.dirname, '..', 'public', 'data');
const SOURCE = 'https://raw.githubusercontent.com/unitedstates/congress-legislators/main/';
const FILES = [
  'legislators-current.yaml',
  'legislators-historical.yaml',
  'legislators-social-media.yaml',
];

// ---------- raw YAML shapes ----------
interface RawTerm {
  type: 'rep' | 'sen';
  start: string;
  end: string;
  state: string;
  district?: number;
  class?: number;
  party?: string;
  caucus?: string;
  state_rank?: 'junior' | 'senior';
  url?: string;
  phone?: string;
  office?: string;
  address?: string;
  contact_form?: string;
  party_affiliations?: { start: string; end: string; party: string }[];
}
interface RawLegislator {
  id: { bioguide: string; wikipedia?: string; ballotpedia?: string; govtrack?: number };
  name: { first: string; last: string; official_full?: string; nickname?: string; suffix?: string };
  bio?: { birthday?: string; gender?: 'M' | 'F' };
  terms: RawTerm[];
  leadership_roles?: { title: string; chamber: string; start: string; end?: string }[];
}
interface RawSocial {
  id: { bioguide: string };
  social: Record<string, string>;
}

// Statehood admission dates. Rows for anything else (DC, territories, and
// territorial delegates before statehood) are non-voting and are excluded.
const ADMITTED: Record<string, string> = {
  DE: '1787-12-07', PA: '1787-12-12', NJ: '1787-12-18', GA: '1788-01-02', CT: '1788-01-09',
  MA: '1788-02-06', MD: '1788-04-28', SC: '1788-05-23', NH: '1788-06-21', VA: '1788-06-25',
  NY: '1788-07-26', NC: '1789-11-21', RI: '1790-05-29', VT: '1791-03-04', KY: '1792-06-01',
  TN: '1796-06-01', OH: '1803-03-01', LA: '1812-04-30', IN: '1816-12-11', MS: '1817-12-10',
  IL: '1818-12-03', AL: '1819-12-14', ME: '1820-03-15', MO: '1821-08-10', AR: '1836-06-15',
  MI: '1837-01-26', FL: '1845-03-03', TX: '1845-12-29', IA: '1846-12-28', WI: '1848-05-29',
  CA: '1850-09-09', MN: '1858-05-11', OR: '1859-02-14', KS: '1861-01-29', WV: '1863-06-20',
  NV: '1864-10-31', NE: '1867-03-01', CO: '1876-08-01', ND: '1889-11-02', SD: '1889-11-02',
  MT: '1889-11-08', WA: '1889-11-11', ID: '1890-07-03', WY: '1890-07-10', UT: '1896-01-04',
  OK: '1907-11-16', NM: '1912-01-06', AZ: '1912-02-14', AK: '1959-01-03', HI: '1959-08-21',
};

// ---------- helpers ----------
const iso = (d: Date) => d.toISOString().slice(0, 10);

function congressDates(n: number) {
  const year = 1789 + 2 * (n - 1);
  // The 20th Amendment moved the start from March 4 to January 3 with the 74th Congress (1935).
  const start = n >= 74 ? `${year}-01-03` : `${year}-03-04`;
  const nextYear = year + 2;
  const end = n + 1 >= 74 ? `${nextYear}-01-03` : `${nextYear}-03-04`;
  return { start, end };
}

function partyAt(t: RawTerm, date: string): string {
  const aff = t.party_affiliations?.find((a) => a.start <= date && date <= a.end);
  return aff?.party ?? t.party ?? 'Unknown';
}

function groupOf(party: string): PartyGroup {
  if (party === 'Democrat') return 'D';
  if (party === 'Republican') return 'R';
  if (party === 'Independent') return 'I';
  return 'O';
}

const isVotingRow = (t: RawTerm) => {
  const adm = ADMITTED[t.state];
  return adm !== undefined && t.start >= adm;
};

const seatKey = (t: RawTerm) =>
  t.type === 'sen' ? `${t.state}-S${t.class ?? '?'}` : `${t.state}-${Math.max(0, t.district ?? 0)}`;

// ---------- main ----------
async function fetchRaw() {
  mkdirSync(RAW_DIR, { recursive: true });
  for (const f of FILES) {
    process.stdout.write(`Downloading ${f}… `);
    const res = await fetch(SOURCE + f);
    if (!res.ok) throw new Error(`${f}: HTTP ${res.status}`);
    writeFileSync(join(RAW_DIR, f), await res.text());
    console.log('ok');
  }
}

async function main() {
  if (!process.argv.includes('--local') || !FILES.every((f) => existsSync(join(RAW_DIR, f)))) {
    await fetchRaw();
  }
  const read = <T>(f: string) => load(readFileSync(join(RAW_DIR, f), 'utf8'), { schema: CORE_SCHEMA }) as T;
  const legislators = [
    ...read<RawLegislator[]>('legislators-historical.yaml'),
    ...read<RawLegislator[]>('legislators-current.yaml'),
  ];
  const social = new Map(
    read<RawSocial[]>('legislators-social-media.yaml').map((s) => [s.id.bioguide, s.social]),
  );

  const today = new Date().toLocaleDateString('en-CA'); // local YYYY-MM-DD
  // Latest Congress with any term data.
  const lastTermStart = legislators.flatMap((l) => l.terms.map((t) => t.start)).sort().at(-1)!;
  let lastCongress = 1;
  while (congressDates(lastCongress + 1).start <= lastTermStart) lastCongress++;

  // Flatten every voting term once.
  const allTerms = legislators.flatMap((leg) =>
    leg.terms.filter(isVotingRow).map((term) => ({ leg, term })),
  );

  mkdirSync(OUT_DIR, { recursive: true });
  const index: CongressSummary[] = [];

  for (let n = 1; n <= lastCongress; n++) {
    const { start, end } = congressDates(n);
    const isCurrent = start <= today && today < end;
    const inCongress = allTerms.filter(({ term }) => term.start < end && term.end > start);
    const file: CongressFile = {
      number: n, start, end,
      snapshot: isCurrent ? today : start,
      house: { seats: [], snapshot: '' },
      senate: { seats: [], snapshot: '' },
    };

    for (const chamber of ['house', 'senate'] as const) {
      const type = chamber === 'house' ? 'rep' : 'sen';
      const terms = inCongress.filter(({ term }) => term.type === type);

      // Current Congress → as of today. Past Congresses → the day most members'
      // terms began (19th-century Houses didn't convene until December).
      const snapshot = isCurrent ? today : modeStart(terms.map((t) => t.term.start).filter((d) => d >= start && d < end), start);
      file[chamber].snapshot = snapshot;

      const byKey = new Map<string, typeof terms>();
      for (const t of terms) {
        const k = seatKey(t.term);
        byKey.set(k, [...(byKey.get(k) ?? []), t]);
      }

      const seats: Seat[] = [];
      for (const [key, list] of byKey) {
        // Half-open interval so a term ending the day its successor starts isn't double-counted.
        const serving = (d: string) => uniqueBy(list.filter((t) => t.term.start <= d && d < t.term.end));
        // Prefer incumbents (earlier first term) when the source has ambiguous replacements.
        const now = serving(snapshot).sort(
          (a, b) => firstStart(a.leg).localeCompare(firstStart(b.leg)),
        );
        // Numbered districts have one seat after the Apportionment Act of 1842;
        // at-large and early plural districts can have several.
        const singleMember = (type === 'rep' && (list[0].term.district ?? 0) > 0 && start >= '1843-03-04');
        let capacity = 1;
        if (type === 'rep' && !singleMember) {
          const probe = [...new Set([snapshot, ...list.map((t) => t.term.start)])].filter((d) => d >= start && d < end);
          capacity = Math.max(1, ...probe.map((d) => serving(d).length));
        }
        for (let i = 0; i < capacity; i++) {
          const entry = now[i];
          seats.push({
            key: capacity > 1 ? `${key}#${i + 1}` : key,
            state: list[0].term.state,
            member: entry ? toMember(entry.leg, entry.term, snapshot, social.get(entry.leg.id.bioguide)) : null,
          });
        }
      }
      seats.sort((a, b) => a.key.localeCompare(b.key, 'en', { numeric: true }));
      file[chamber].seats = seats;
    }

    writeFileSync(join(OUT_DIR, `congress-${n}.json`), JSON.stringify(file));
    index.push({
      number: n, start, end, snapshot: file.snapshot,
      houseSeats: file.house.seats.length,
      senateSeats: file.senate.seats.length,
      majority: { house: majority(file.house.seats), senate: majority(file.senate.seats) },
    });
  }

  writeFileSync(join(OUT_DIR, 'index.json'), JSON.stringify(index));
  const cur = index.at(-1)!;
  console.log(`Built ${index.length} Congresses → ${OUT_DIR}`);
  console.log(`Latest: ${cur.number}th, House ${cur.houseSeats} seats, Senate ${cur.senateSeats} seats (as of ${cur.snapshot})`);
}

function modeStart(dates: string[], fallback: string): string {
  const counts = new Map<string, number>();
  for (const d of dates) counts.set(d, (counts.get(d) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]?.[0] ?? fallback;
}

const firstStart = (l: RawLegislator) => l.terms.map((t) => t.start).sort()[0];

function uniqueBy<T extends { leg: RawLegislator }>(list: T[]): T[] {
  return [...new Map(list.map((t) => [t.leg.id.bioguide, t])).values()];
}

function majority(seats: Seat[]): string {
  const counts = new Map<string, number>();
  for (const s of seats) {
    if (!s.member) continue;
    const side = s.member.caucus ?? s.member.party; // independents count with their caucus
    counts.set(side, (counts.get(side) ?? 0) + 1);
  }
  const [first, second] = [...counts].sort((a, b) => b[1] - a[1]);
  if (!first) return '—';
  return second && second[1] === first[1] ? 'Tied' : first[0];
}

function toMember(leg: RawLegislator, t: RawTerm, date: string, soc?: Record<string, string>): Member {
  const party = partyAt(t, date);
  const name =
    leg.name.official_full ??
    [leg.name.nickname ?? leg.name.first, leg.name.last, leg.name.suffix].filter(Boolean).join(' ');
  const s: Social | undefined = soc
    ? {
        twitter: soc.twitter, facebook: soc.facebook,
        youtube: soc.youtube ?? soc.youtube_id, instagram: soc.instagram,
      }
    : undefined;
  const leadership = leg.leadership_roles
    ?.filter((r) => r.start <= date && (!r.end || date <= r.end))
    .map((r) => r.title);

  const m: Member = {
    id: leg.id.bioguide,
    name,
    first: leg.name.nickname ?? leg.name.first,
    last: leg.name.last,
    party,
    group: groupOf(party),
    caucus: t.caucus && t.caucus !== party ? t.caucus : undefined,
    state: t.state,
    district: t.type === 'rep' ? Math.max(0, t.district ?? 0) : undefined,
    senateClass: t.type === 'sen' ? t.class : undefined,
    stateRank: t.state_rank,
    termStart: t.start,
    termEnd: t.end,
    birthday: leg.bio?.birthday,
    gender: leg.bio?.gender,
    firstServed: leg.terms.map((x) => x.start).sort()[0],
    houseTerms: leg.terms.filter((x) => x.type === 'rep' && x.start <= date).length,
    senateTerms: leg.terms.filter((x) => x.type === 'sen' && x.start <= date).length,
    leadership: leadership?.length ? leadership : undefined,
    url: t.url,
    phone: t.phone,
    office: t.office ?? t.address,
    contactForm: t.contact_form,
    wikipedia: leg.id.wikipedia,
    ballotpedia: leg.id.ballotpedia,
    govtrack: leg.id.govtrack,
    social: s && Object.values(s).some(Boolean) ? s : undefined,
  };
  // Drop undefined keys to keep the JSON small.
  return JSON.parse(JSON.stringify(m));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
