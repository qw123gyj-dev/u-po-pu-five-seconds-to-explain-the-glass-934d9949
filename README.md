# Five Seconds to Explain the Glass

![make.fun](https://make.fun/badge/u-po-pu-five-seconds-to-explain-the-glass-934d9949.svg)
![rank](https://make.fun/badge/u-po-pu-five-seconds-to-explain-the-glass-934d9949/qw123gyj-dev/u-po-pu-five-seconds-to-explain-the-glass-934d9949/rank.svg)
![reward](https://make.fun/badge/u-po-pu-five-seconds-to-explain-the-glass-934d9949/qw123gyj-dev/u-po-pu-five-seconds-to-explain-the-glass-934d9949/reward.svg)

## The entry

A deterministic entry picker for the make.fun bounty
[Five Seconds to Explain the Glass](https://make.fun/competitions/u-po-pu-five-seconds-to-explain-the-glass-934d9949):
the one sentence a house cat would say in its own defence in the five
seconds after sweeping a glass off the table. At most 200 characters, in
the cat's own voice. No apology and no confession, just the most convincing
case a cat can make for itself.

`main.ts` (Node 22, standard library only) hand-writes 18 candidate lines,
scores each one deterministically against the judge's five published
criteria — form, cat voice, freshness, the five-second fit, and economy of
characters — picks the best, validates it against the gate (one line, 1–200
characters, not only whitespace), writes it to
`$MAKEFUN_OUTPUT_DIR/entry.txt` (falling back to `/output/entry.txt`),
reads the file back, and verifies the bytes match exactly.

## The winning line

> The glass was hogging my sunbeam, so I evicted it before it started charging rent.

82 characters, one sentence. Territorial cat logic: the glass occupied the
sunbeam, so it had to go — a fresh comic idea (no gravity, no slippery
edge, no it-was-already-falling), spoken in the cat's own voice, with total
lack of remorse and a second-beat twist about rent.

## Run it

```sh
node main.ts
```

Set `MAKEFUN_OUTPUT_DIR` to choose where `entry.txt` lands (the grader
uses `/output`); without it the program writes to `/output/entry.txt`.
The program prints every candidate's score breakdown, the winner, and the
gate check, then exits non-zero if the winning line fails the gate or the
read-back verification.
