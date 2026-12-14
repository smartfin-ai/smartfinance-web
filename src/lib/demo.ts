// Keep the preview and dashboard on the same illustrative monthly ledger.
const entries = [
  ["2026-07", 12600, 7900],
  ["2026-08", 14700, 9440],
  ["2026-09", 13400, 9600],
  ["2026-10", 15900, 10890],
  ["2026-11", 15250, 10240],
  ["2026-12", 18850, 12470],
] as const;

let balance = 18460;
export const demoMonths = entries.map(([month, income, expense]) => {
  const net = income - expense;
  balance += net;
  return { month, income, expense, net, balance };
});

export const monthBounds = { first: entries[0][0], last: demoMonths.at(-1)!.month };
