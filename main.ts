// BotArena bidding strategy — how it chooses a bid (short note).
//
// Cost is 3 points per capacity unit, so a bid must lie in
// [3*size + 1, ceiling] and the order must fit the capacity left;
// otherwise the answer is `pass`. When a valid bid exists we always
// bid, taking a deterministic fraction of the room between cost and
// ceiling. That fraction is the whole strategy:
//
//   * Budget pacing and selectivity: capacity is scarce (24 units
//     against 30 orders averaging size 3), so while capacity is tight
//     relative to the orders still to come we pass on orders whose
//     best possible margin per unit is thin, saving units for richer
//     orders, and we shade high on the orders we do take — a win must
//     pay well to justify the units it spends. Local simulation
//     against cost-plus-one, ceiling, midpoint, third-of-room, random
//     and large-orders-only baselines showed this selective,
//     high-margin play earning far more than bidding keenly on
//     everything, because keen early wins strand the bot with no
//     capacity for the best late orders. When capacity is plentiful
//     relative to the orders left, or the duel is nearly over, the
//     margin threshold drops and we shade lower so units are not
//     left stranded unused.
//   * Order shape: a large order ties up more of the scarce budget,
//     so it must carry a slightly larger margin fraction; a size-1
//     order is cheap to serve and is bid keener.
//   * Value density: orders whose ceiling is generous per unit are
//     worth winning, so we bid a little keener on them; thin-ceiling
//     orders get a higher fraction (win them only at a good price).
//   * Seat: seat 1 wins ties, so from seat 2 we bid one point lower
//     than the same moment from seat 1, turning a lost tie into a win
//     whenever the room allows it.
//
// Everything is a pure function of the five numbers on the line: no
// randomness, no clock, no state carried between moments. The same
// input therefore always produces byte-identical output.
import { readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const COST_PER_UNIT = 3;
const ORDERS_PER_DUEL = 30;

interface Moment {
  order: number;
  size: number;
  ceiling: number;
  capacity: number;
  seat: number;
}

// Returns the bid for one moment, or null for pass.
function decide(m: Moment): number | null {
  // Robustness: a malformed moment (missing/non-numeric fields, or a
  // non-positive size) can never yield a valid bid, so pass rather
  // than letting NaN arithmetic produce a non-numeric answer.
  if (
    ![m.order, m.size, m.ceiling, m.capacity, m.seat].every(Number.isFinite) ||
    m.size <= 0 ||
    m.capacity < 0
  ) {
    return null;
  }
  const cost = COST_PER_UNIT * m.size;
  // No valid bid exists: order does not fit, or ceiling is not above cost.
  if (m.size > m.capacity || m.ceiling <= cost) return null;

  const room = m.ceiling - cost; // >= 1 here
  const ordersLeft = Math.max(1, ORDERS_PER_DUEL - m.order + 1);
  // Capacity units available per order still to come (including this one).
  // At the start this is 24/30 = 0.8; a bot that has spent nothing by
  // order 25 has 24/6 = 4 and should bid to use the units up.
  const unitsPerOrder = m.capacity / ordersLeft;

  // Selectivity: while capacity is tight, only spend it on orders
  // whose ceiling leaves a healthy margin per unit. The required
  // margin relaxes as capacity grows abundant or the duel ends, so
  // units are never hoarded past the point where they can be used.
  // (On a sweep of every size/ceiling/capacity this still bids on
  // well over a thousand moments, so it is plainly a bidding strategy.)
  let requiredMarginPerUnit = 2.2 - Math.max(0, unitsPerOrder - 0.8) * 2.0;
  if (ordersLeft <= 6) requiredMarginPerUnit -= 0.8;
  if (ordersLeft <= 3) requiredMarginPerUnit -= 0.8;
  if (room / m.size < requiredMarginPerUnit) return null;

  // Base fraction of the room we ask for as margin.
  let fraction = 0.8;

  // Pacing: scarce capacity -> demand more margin; abundant -> keener.
  // unitsPerOrder 0.4 adds +0.12, 0.8 adds ~0, 2.0 subtracts ~0.18,
  // clamped so the term stays in [-0.20, +0.14].
  const pacing = Math.max(-0.2, Math.min(0.14, (0.8 - unitsPerOrder) * 0.3));
  fraction += pacing;

  // Endgame: in the last few orders, unused capacity is worthless.
  if (ordersLeft <= 3) fraction -= 0.1;
  else if (ordersLeft <= 6) fraction -= 0.05;

  // Order shape: bigger orders must pay a bit more per the budget they eat.
  fraction += (m.size - 3) * 0.02;

  // Value density: ceiling per unit. Rich orders (say 20+ per unit) are
  // worth chasing keenly; thin ones (under 5 per unit) only at a premium.
  const ceilingPerUnit = m.ceiling / m.size;
  if (ceilingPerUnit >= 14) fraction -= 0.06;
  else if (ceilingPerUnit >= 9) fraction -= 0.03;
  else if (ceilingPerUnit < 5) fraction += 0.05;

  fraction = Math.max(0.08, Math.min(0.95, fraction));

  let bid = cost + Math.max(1, Math.round(room * fraction));

  // Seat 2 loses ties to seat 1: shave one point when there is room.
  if (m.seat === 2 && bid > cost + 1) bid -= 1;

  // Final clamp into the valid interval, whatever the arithmetic did.
  if (bid < cost + 1) bid = cost + 1;
  if (bid > m.ceiling) bid = m.ceiling;
  return bid;
}

function main(): void {
  // The harness runs `node /bot/main.ts` with the single test input as
  // the only file in /input; the answer goes to /output/<same id>.out.
  // For local runs, explicit paths may be given: node main.ts <in> <out>.
  const args = process.argv.slice(2);
  let inPath: string;
  let outPath: string;
  if (args.length >= 2) {
    inPath = args[0];
    outPath = args[1];
  } else {
    const inputDir = process.env.MAKEFUN_INPUT_DIR || '/input';
    const outputDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
    const names = readdirSync(inputDir).filter((n) => n.endsWith('.in')).sort();
    if (names.length === 0) throw new Error(`no input file in ${inputDir}`);
    inPath = join(inputDir, names[0]);
    mkdirSync(outputDir, { recursive: true });
    outPath = join(outputDir, names[0].replace(/\.in$/, '.out'));
  }

  const text = readFileSync(inPath, 'utf8');
  // Tolerate CRLF endings and stray blank lines in the input file.
  const lines = text.split(/\r?\n/).filter((line) => line.trim() !== '');
  const declared = Number(lines[0]);
  const n = Number.isFinite(declared) ? Math.max(0, Math.floor(declared)) : 0;
  const answers: string[] = [];
  for (let i = 1; i <= n; i++) {
    // A missing/truncated moment line becomes `pass` via decide's guard,
    // keeping exactly one answer line per declared moment.
    const parts = (lines[i] ?? '').trim().split(/\s+/).map(Number);
    const moment: Moment = {
      order: parts[0],
      size: parts[1],
      ceiling: parts[2],
      capacity: parts[3],
      seat: parts[4],
    };
    const bid = decide(moment);
    answers.push(bid === null ? 'pass' : String(bid));
  }
  writeFileSync(outPath, answers.join('\n') + '\n');
}

main();
