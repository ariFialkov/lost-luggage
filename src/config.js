// Game maths. Every bag type is its own bet with the same theoretical RTP;
// only the volatility (hit rate vs. prize size) differs.
export const RTP = 0.96;
export const STAKES = [1, 2, 5, 10, 25, 50, 100];
export const START_BALANCE = 1000;

// entries: [multiplier, relative weight among wins]. The hit rate is solved so
// that sum(p * mult) === RTP exactly; the remainder pays 0x.
function paytable(entries) {
  const tw = entries.reduce((s, e) => s + e[1], 0);
  const avgWin = entries.reduce((s, e) => s + e[0] * e[1], 0) / tw;
  const hit = RTP / avgWin;
  if (hit > 1) throw new Error('paytable cannot reach RTP');
  return {
    hit,
    max: Math.max(...entries.map((e) => e[0])),
    outcomes: entries.map(([mult, w]) => ({ mult, p: (hit * w) / tw })),
  };
}

export const BAGS = [
  {
    id: 'duffel', name: 'Economy Duffel', risk: 'Low', riskLevel: 1,
    color: '#35a7ff', accent: '#17406e', size: [1.35, 0.56, 0.72], spawn: 30, suspense: 0.55,
    table: paytable([[0.5, 30], [1, 40], [1.5, 18], [2, 9], [3, 2.5], [5, 0.5]]),
  },
  {
    id: 'spinner', name: 'Weekender', risk: 'Medium', riskLevel: 2,
    color: '#22d3a0', accent: '#0b6b55', size: [1.4, 0.5, 0.95], spawn: 26, suspense: 0.75,
    table: paytable([[1, 40], [2, 35], [3, 15], [5, 8], [10, 2]]),
  },
  {
    id: 'trunk', name: 'Explorer Trunk', risk: 'High', riskLevel: 3,
    color: '#ff7350', accent: '#8a4a2b', size: [1.3, 0.66, 0.86], spawn: 20, suspense: 1.0,
    table: paytable([[2, 45], [4, 30], [8, 17], [15, 6], [30, 2]]),
  },
  {
    id: 'first', name: 'First Class', risk: 'Very high', riskLevel: 4,
    color: '#8b5cf6', accent: '#ffd257', size: [1.25, 0.5, 0.9], spawn: 13, suspense: 1.3,
    table: paytable([[5, 50], [10, 30], [20, 13], [50, 5.5], [100, 1.5]]),
  },
  {
    id: 'gold', name: 'Gold Case', risk: 'Extreme', riskLevel: 5,
    color: '#ffc531', accent: '#fff3c4', size: [1.08, 0.38, 0.76], spawn: 7, suspense: 1.7,
    table: paytable([[10, 50], [25, 30], [50, 14], [100, 5], [500, 1]]),
  },
  {
    id: 'mystery', name: 'Mystery Case', risk: 'Jackpot', riskLevel: 6,
    color: '#1b1730', accent: '#ff4fd8', size: [1.12, 0.6, 0.8], spawn: 4, suspense: 2.2,
    table: paytable([[50, 55], [100, 28], [250, 12], [500, 4], [1000, 0.9], [2500, 0.1]]),
  },
];

export const BAG_BY_ID = Object.fromEntries(BAGS.map((b) => [b.id, b]));
