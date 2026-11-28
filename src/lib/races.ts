import { parse } from 'yaml';
import raw from '../data/races.yaml?raw';

export type Sport = 'run' | 'bike' | 'tri' | 'duathlon' | 'other';
export type Role = 'A' | 'key' | 'benchmark' | 'test' | 'fun';

export interface Race {
  name: string;
  /** Fixed date (YYYY-MM-DD), when known. */
  date?: string;
  /** Loose date text, shown when there is no fixed date. */
  when?: string;
  sport: Sport;
  role: Role;
  maybe?: boolean;
  note?: string;
  result?: string;
  season: number;
}

export interface Season {
  season: number;
  theme: string;
  summary: string;
  races: Race[];
}

const DAY = 86_400_000;

export const seasons: Season[] = (parse(raw) as Array<Omit<Season, 'races'> & { races: Omit<Race, 'season'>[] }>).map(
  (s) => ({
    ...s,
    races: s.races.map((r) => ({
      ...r,
      // YAML turns bare dates into Date objects; keep them as ISO strings.
      date: r.date ? new Date(r.date).toISOString().slice(0, 10) : undefined,
      season: s.season,
    })),
  }),
);

export const ROLE_LABEL: Record<Role, string> = {
  A: 'A race',
  key: 'Key race',
  benchmark: 'Benchmark',
  test: 'Test',
  fun: 'For fun',
};

export const SPORT_LABEL: Record<Sport, string> = {
  run: 'Run',
  bike: 'Bike',
  tri: 'Triathlon',
  duathlon: 'Duathlon',
  other: 'Mixed',
};

const dayFmt = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });

/** "8 May" for fixed dates, otherwise the loose text. */
export const raceWhen = (r: Race) => (r.date ? dayFmt.format(new Date(`${r.date}T12:00:00Z`)) : (r.when ?? ''));

/** Past if its date has gone by; races without a date count as past once their season is over. */
export function isPast(r: Race, today = new Date()): boolean {
  if (r.date) return new Date(`${r.date}T23:59:59Z`).getTime() < today.getTime();
  return r.season < today.getUTCFullYear();
}

export const daysUntil = (r: Race, today = new Date()) =>
  r.date ? Math.ceil((new Date(`${r.date}T00:00:00Z`).getTime() - today.getTime()) / DAY) : undefined;

/** The A races, one per goal: the season's focus and the long-term one. */
export const aRaces = seasons.flatMap((s) => s.races.filter((r) => r.role === 'A'));

/** The next A race that hasn't happened yet. */
export const nextARace = (today = new Date()) => aRaces.find((r) => !isPast(r, today));

/** The final goal: the last A race on the calendar. */
export const ultimateGoal = aRaces[aRaces.length - 1];
