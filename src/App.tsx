import "./App.css";

import type { Chamber, Seat } from "./types";
import { committeesForChamber, indexCommittees } from "./lib/committees";
import { formatDate, ordinal, stateName, year } from "./lib/format";
import { memberColor, partyLabel } from "./lib/parties";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useCongress, useCongressIndex } from "./hooks/useCongress";

import { CommitteeFilter } from "./components/CommitteeFilter";
import { Hemicycle } from "./components/Hemicycle";
import { Legend } from "./components/Legend";
import { MemberCard } from "./components/MemberCard";
import { Tooltip } from "./components/Tooltip";

interface Hover {
  seat: Seat;
  x: number;
  y: number;
}

export default function App() {
  const { index, error: indexError } = useCongressIndex();
  const [chamber, setChamber] = useState<Chamber>("house");
  const [picked, setCongress] = useState<number | null>(null);
  const [hover, setHover] = useState<Hover | null>(null);
  const [selected, setSelected] = useState<Seat | null>(null);
  const [stateFilter, setStateFilter] = useState<string | null>(null);
  const [committeeFilter, setCommitteeFilter] = useState<string | null>(null);

  const latest = index?.at(-1)?.number ?? null;
  const congress = picked ?? latest; // default to the newest Congress

  const { data, error } = useCongress(congress);
  const summary = index && congress ? index[congress - 1] : null;
  const chamberData = data ? data[chamber] : null;
  const isCurrent = congress === latest;

  const onHover = useCallback((seat: Seat | null, e?: React.MouseEvent) => {
    setHover(seat && e ? { seat, x: e.clientX, y: e.clientY } : null);
  }, []);
  const onSelect = useCallback((seat: Seat) => {
    if (seat.member) setSelected(seat);
  }, []);

  // Arrow keys step through Congresses.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (selected || !latest || (e.target as HTMLElement).tagName === "SELECT")
        return;
      if (e.key === "ArrowLeft")
        setCongress((c) => Math.max(1, (c ?? latest) - 1));
      if (e.key === "ArrowRight")
        setCongress((c) => Math.min(latest, (c ?? latest) + 1));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [latest, selected]);

  const states = useMemo(
    () =>
      [...new Set(chamberData?.seats.map((s) => s.state))].sort((a, b) =>
        stateName(a).localeCompare(stateName(b)),
      ),
    [chamberData],
  );
  // A state may not exist in older Congresses; treat that as no filter.
  const activeState =
    stateFilter && states.includes(stateFilter) ? stateFilter : null;

  // Committee data exists only for the current Congress; ignore a pick that doesn't apply here.
  const committeeIndex = useMemo(
    () => (data?.committees ? indexCommittees(data.committees) : null),
    [data],
  );
  const activeCommittee =
    committeeFilter &&
    data?.committees &&
    committeesForChamber(data.committees, chamber).some(
      (c) => c.id === committeeFilter,
    )
      ? committeeFilter
      : null;

  // Seats to emphasise: the intersection of the state and committee filters.
  const highlight = useMemo(() => {
    if (!chamberData || (!activeState && !activeCommittee)) return null;
    return new Set(
      chamberData.seats
        .filter((s) => !activeState || s.state === activeState)
        .filter(
          (s) =>
            !activeCommittee ||
            s.member?.committees?.some((c) => c.id === activeCommittee),
        )
        .map((s) => s.key),
    );
  }, [chamberData, activeState, activeCommittee]);

  const pickCommittee = useCallback((id: string) => {
    setCommitteeFilter(id);
    setSelected(null);
  }, []);

  const stateMembers = useMemo(
    () =>
      activeState && chamberData
        ? chamberData.seats.filter((s) => s.state === activeState)
        : [],
    [activeState, chamberData],
  );

  if (indexError)
    return (
      <div className="app">
        <p className="error">
          Couldn’t load data: {indexError}. Run <code>npm run data</code>.
        </p>
      </div>
    );

  const majority = summary?.majority[chamber];
  return (
    <div className="app">
      <div className="flag">
        <span>The Congressional Almanac</span>
        <span>Every Seat Since 1789</span>
      </div>
      <header className="masthead">
        <div>
          <p className="eyebrow">United States Congress</p>
          <h1>
            {summary ? (
              <>
                {ordinal(summary.number)} Congress{" "}
                <em>
                  {year(summary.start)}–{year(summary.end)}
                </em>
              </>
            ) : (
              "Loading…"
            )}
          </h1>
          {chamberData && (
            <p className="subtitle">
              {isCurrent ? "As of " : "Seats as of "}
              {formatDate(chamberData.snapshot)}
              {majority && majority !== "—" && (
                <>
                  {" "}
                  ·{" "}
                  {majority === "Tied"
                    ? "Evenly divided"
                    : `${partyLabel(majority)} majority`}
                </>
              )}
            </p>
          )}
        </div>
        <div className="chamber-toggle" role="tablist" aria-label="Chamber">
          {(["house", "senate"] as const).map((c) => (
            <button
              key={c}
              role="tab"
              aria-selected={chamber === c}
              className={chamber === c ? "on" : ""}
              onClick={() => setChamber(c)}
            >
              {c === "house" ? "House" : "Senate"}
              {summary && (
                <small>
                  {c === "house" ? summary.houseSeats : summary.senateSeats}
                </small>
              )}
            </button>
          ))}
        </div>
      </header>

      {index && congress && (
        <section className="timeline" aria-label="Choose a Congress">
          <button
            className="step"
            onClick={() => setCongress(Math.max(1, congress - 1))}
            disabled={congress <= 1}
            aria-label="Previous Congress"
          >
            ‹
          </button>
          <div className="timeline-main">
            <input
              type="range"
              min={1}
              max={index.length}
              value={congress}
              onChange={(e) => setCongress(Number(e.target.value))}
              aria-label="Congress number"
            />
            <div className="timeline-ticks" aria-hidden>
              {[1789, 1850, 1900, 1950, 2000].map((y) => {
                const n = Math.floor((y - 1789) / 2) + 1;
                return (
                  <span
                    key={y}
                    style={{ left: `${((n - 1) / (index.length - 1)) * 100}%` }}
                  >
                    {y}
                  </span>
                );
              })}
            </div>
          </div>
          <button
            className="step"
            onClick={() => setCongress(Math.min(index.length, congress + 1))}
            disabled={congress >= index.length}
            aria-label="Next Congress"
          >
            ›
          </button>
          <select
            value={congress}
            onChange={(e) => setCongress(Number(e.target.value))}
            aria-label="Select Congress"
          >
            {[...index].reverse().map((c) => (
              <option key={c.number} value={c.number}>
                {ordinal(c.number)} · {year(c.start)}–{year(c.end)}
              </option>
            ))}
          </select>
          {!isCurrent && (
            <button className="link-btn" onClick={() => setCongress(latest)}>
              Jump to current
            </button>
          )}
        </section>
      )}

      <main className="stage">
        {error && <p className="error">{error}</p>}
        {chamberData && summary && (
          <>
            <div className="chart">
              <Hemicycle
                seats={chamberData.seats}
                highlight={highlight}
                selectedId={selected?.member?.id ?? null}
                onHover={onHover}
                onSelect={onSelect}
                centerLabel={{
                  big: String(chamberData.seats.length),
                  small: chamber === "house" ? "Representatives" : "Senators",
                }}
              />
            </div>
            <aside className="side">
              <Legend seats={chamberData.seats} />
              <label className="state-filter">
                <span>Highlight a state</span>
                <select
                  value={activeState ?? ""}
                  onChange={(e) => setStateFilter(e.target.value || null)}
                >
                  <option value="">All states</option>
                  {states.map((s) => (
                    <option key={s} value={s}>
                      {stateName(s)}
                    </option>
                  ))}
                </select>
              </label>
              {activeState && (
                <ul className="state-list">
                  {stateMembers.map((s) => (
                    <li key={s.key}>
                      {s.member ? (
                        <button onClick={() => setSelected(s)}>
                          <span
                            className={`swatch${s.member.group === "I" ? " ind" : ""}`}
                            style={{ background: memberColor(s.member) }}
                          />
                          {chamber === "house" && (
                            <em>
                              {s.member.district
                                ? ordinal(s.member.district)
                                : "AL"}
                            </em>
                          )}
                          {s.member.name}
                        </button>
                      ) : (
                        <span className="muted">Vacant ({s.key})</span>
                      )}
                    </li>
                  ))}
                </ul>
              )}
              {data?.committees ? (
                <CommitteeFilter
                  committees={data.committees}
                  chamber={chamber}
                  seats={chamberData.seats}
                  value={activeCommittee}
                  onChange={setCommitteeFilter}
                  onSelectSeat={setSelected}
                />
              ) : (
                <p className="side-note">
                  Committee assignments are available for the current Congress
                  only.
                </p>
              )}
            </aside>
          </>
        )}
        {!chamberData && !error && <p className="loading">Loading seats…</p>}
      </main>

      <footer className="foot">
        Data:{" "}
        <a
          href="https://github.com/unitedstates/congress-legislators"
          target="_blank"
          rel="noreferrer"
        >
          @unitedstates/congress-legislators
        </a>
        . Photos: congressional portraits via the @unitedstates project, with
        Wikipedia as a fallback. Past Congresses are shown as seated near the
        start of their first session; ← → keys step through time.
      </footer>

      {hover && !selected && chamberData && (
        <Tooltip seat={hover.seat} chamber={chamber} x={hover.x} y={hover.y} />
      )}
      {selected?.member && chamberData && (
        <MemberCard
          member={selected.member}
          chamber={chamber}
          snapshot={chamberData.snapshot}
          isCurrent={isCurrent}
          onClose={() => setSelected(null)}
          committees={committeeIndex}
          onPickCommittee={pickCommittee}
        />
      )}
    </div>
  );
}
