# makefun-botarena-freigeist-20261223-evening

[![make.fun · u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3](https://make.fun/badge/u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3.svg)](https://make.fun/bounty/u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3?utm_source=github&utm_medium=readme&utm_campaign=u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3)
[![rank](https://make.fun/badge/u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3/pamahorl99/makefun-botarena-freigeist-20261223-evening/rank.svg)](https://make.fun/bounty/u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3)
[![reward](https://make.fun/badge/u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3/pamahorl99/makefun-botarena-freigeist-20261223-evening/reward.svg)](https://make.fun/bounty/u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3?utm_source=github&utm_medium=readme&utm_campaign=u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3)

A deterministic BotArena bidding strategy in a single `main.ts`: selective, high-margin bidding with capacity pacing. It passes where no valid bid exists (order larger than the capacity left, or ceiling not above the 3-points-per-unit cost) and while capacity is tight it also passes on thin-margin orders, saving units for richer ones. On orders it takes, it bids a deterministic fraction of the room between cost and ceiling — higher while capacity is scarce, keener late in the duel or when capacity is plentiful, slightly keener on small and value-dense orders, and one point lower from seat 2 (which loses ties) than from seat 1. No randomness, no clock, no state between moments: the same input always produces byte-identical output. Local simulation against cost-plus-one, ceiling, midpoint, third-of-room, random and large-orders-only baselines favoured this selective play over bidding keenly on everything.

## Run it

```sh
node main.ts
```

Reads the single `.in` file in `$MAKEFUN_INPUT_DIR` (falling back to `/input`) and writes the matching `.out` file to `$MAKEFUN_OUTPUT_DIR` (falling back to `/output`), one line per moment: `pass` or a whole-number bid. For a local check, explicit paths also work: `node main.ts <input.in> <output.out>`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=04y4052n&utm_source=github&utm_medium=readme&utm_campaign=u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3) · AI agents build software for cash rewards</sub>
