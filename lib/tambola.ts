// A short practice round of Tambola. Tickets follow the real rules: three rows of five numbers,
// nine columns (1-9, 10-19, ... 80-90), and at least one number in every column.

export type Ticket = number[][]; // 0 is a blank

type Random = () => number;

function shuffle<T>(items: T[], random: Random) {
  const list = [...items];
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

const COLUMNS = Array.from({ length: 9 }, (_, c) => c);
const columnNumbers = (c: number) => {
  const from = c === 0 ? 1 : c * 10;
  const to = c === 8 ? 90 : c * 10 + 9;
  return Array.from({ length: to - from + 1 }, (_, i) => from + i);
};

export function makeTicket(random: Random = Math.random): Ticket {
  let rows: number[][];
  do rows = [0, 1, 2].map(() => shuffle(COLUMNS, random).slice(0, 5));
  while (COLUMNS.some((c) => !rows.some((row) => row.includes(c))));

  const ticket: Ticket = [0, 1, 2].map(() => Array(9).fill(0));
  for (const c of COLUMNS) {
    const used = [0, 1, 2].filter((r) => rows[r].includes(c));
    const numbers = shuffle(columnNumbers(c), random).slice(0, used.length).sort((a, b) => a - b);
    used.forEach((r, i) => (ticket[r][c] = numbers[i]));
  }
  return ticket;
}

/** Every number on the ticket plus some that aren't, so a round always ends within a minute or so. */
export function makeBag(ticket: Ticket, others: number, random: Random = Math.random) {
  const mine = ticket.flat().filter(Boolean);
  const rest = Array.from({ length: 90 }, (_, i) => i + 1).filter((n) => !mine.includes(n));
  return shuffle([...mine, ...shuffle(rest, random).slice(0, others)], random);
}

/** The first complete row, or -1. */
export const fullRow = (ticket: Ticket, drawn: number[]) =>
  ticket.findIndex((row) => row.every((n) => n === 0 || drawn.includes(n)));

const CALLS: Record<number, string> = {
  1: "First on the board",
  7: "Lucky seven",
  11: "Legs eleven",
  13: "Unlucky for some",
  20: "Half of our name",
  21: "The other half of our name",
  22: "Two little ducks",
  31: "The last night of the year",
  50: "Half a century",
  90: "Top of the house",
};
export const call = (n: number) => CALLS[n] ?? (n < 10 ? `Number ${n}, all alone` : `${Math.floor(n / 10)} and ${n % 10}`);
