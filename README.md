<<<<<<< HEAD
# Congress Seat Map

An interactive infographic of the U.S. House and Senate, built with React + TypeScript (Vite).

- Every seat is a circle in a parliament-style hemicycle, coloured by party:
  **red** Republican, **blue** Democratic, **white** Independent. Historical parties
  (Whig, Federalist, Free Soil, …) get their own colours; vacant seats are dashed outlines.
- **Hover** a seat to see the state, member, party and district.
- **Click** a seat for a profile card with portrait, term dates, years in office, age,
  leadership roles, office and phone (current Congress), and links to their site,
  Congressional biography, Wikipedia, Ballotpedia, GovTrack and social accounts.
- Toggle **House / Senate**, and move through **every Congress from the 1st (1789) to the
  current one** with the slider, the dropdown, the ‹ › buttons or the ← → keys.
- **Highlight a state** to dim all other seats and list that state's delegation.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # static site in dist/ (deploy anywhere; uses relative paths)
```

The generated data for Congresses 1–119 is already in `public/data/`, so it runs out of the box.

## Refreshing the data

```bash
npm run data            # downloads the latest YAML and regenerates public/data/
npm run data -- --local # rebuild from the YAML already in ./raw
```

Run this after the 120th Congress is sworn in (Jan 3, 2027) and it will appear automatically.
For the current Congress the seat map reflects the day you run the script, so re-run it
whenever membership changes (resignations, special elections, party switches).

## How it works

| Path | What it does |
| --- | --- |
| `scripts/build-data.ts` | Reads the [@unitedstates/congress-legislators](https://github.com/unitedstates/congress-legislators) dataset and writes one JSON file per Congress plus `index.json`. |
| `src/lib/hemicycle.ts` | Hemicycle layout: concentric rows sized to their circumference, seats ordered left → right by angle. |
| `src/lib/parties.ts` | Party colours and seating order (D → Dem-caucusing I → minor parties → I → GOP-caucusing I → R). |
| `src/components/Hemicycle.tsx` | The SVG seat chart. |
| `src/components/Tooltip.tsx` | Hover card. |
| `src/components/MemberCard.tsx` | Click-through profile popup. |
| `src/components/Photo.tsx` | Portrait loader: official photo → Wikipedia thumbnail → initials. |
| `src/hooks/useCongress.ts` | Lazy-loads and caches each Congress (and prefetches its neighbours). |

### Data notes

- Only voting members are shown: non-voting delegates (DC, Puerto Rico, territories) are left out.
- Past Congresses show members as seated on the day most members' terms began (in the 1800s the House
  usually convened in December). The current Congress is shown as of the build date.
- For some 19th- and early 20th-century Congresses the source data records a mid-term replacement
  with the same start date as the member they replaced, so a few old seats may show the replacement
  or a slightly off seat count. Modern Congresses are exact.
- Portraits are loaded at runtime from `unitedstates.github.io` (and Wikipedia for older members),
  so the site needs internet access to show photos.
=======
# congressional-almanac
An interactive infographic of the U.S. House and Senate, built with React + TypeScript (Vite).
>>>>>>> f11a558b0fb92f63f2dac567346f3b760c26f982
