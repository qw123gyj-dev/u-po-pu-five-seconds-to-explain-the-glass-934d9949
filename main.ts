// Five Seconds to Explain the Glass
//
// A deterministic entry picker for the make.fun bounty
// "u-po-pu-five-seconds-to-explain-the-glass-934d9949".
//
// The brief: produce the single sentence a house cat would say in its own
// defence in the five seconds after sweeping a glass off the table. At most
// 200 characters, in the cat's own voice. No apology and no confession, just
// the most convincing case a cat can make for itself.
//
// The judge weighs, most important first:
//   1. One sentence, at most 200 characters, a cat excusing knocking a
//      glass off the table.
//   2. Sounds like a cat's own logic, self-interest and total lack of
//      remorse rather than a person apologising.
//   3. Lands a fresh comic idea rather than the obvious gravity,
//      slippery-edge or it-was-already-falling lines.
//   4. Fits the five seconds: a spoken line a cat could plausibly
//      deliver, not a written paragraph of reasoning.
//   5. Uses every character well, with no padding, throat-clearing or
//      repeated joke.
//
// This program hand-writes a slate of candidate lines, scores each one
// deterministically against those five published criteria, picks the best,
// validates it against the gate (one line, 1-200 characters, not only
// whitespace), writes it to $MAKEFUN_OUTPUT_DIR/entry.txt (falling back to
// /output/entry.txt), reads the file back and verifies the bytes match
// exactly what was chosen.
//
// Node 22, standard library only. No network, no randomness, no clock:
// the same input always produces the same output.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// ---------------------------------------------------------------------------
// Gate constants (from the competition kit, sealed scorer behaviour).
// ---------------------------------------------------------------------------

const GATE_MIN_CHARS = 1;
const GATE_MAX_CHARS = 200;

// ---------------------------------------------------------------------------
// Candidate lines.
//
// Every line below was written by hand for this brief. Each one is a single
// sentence in the cat's own voice, defending the knocked-over glass. None
// of them apologises and none of them confesses; the cat is always right.
// ---------------------------------------------------------------------------

interface Candidate {
  id: string;
  text: string;
  // A short note on the comic idea, for the scoring commentary.
  idea: string;
}

const CANDIDATES: Candidate[] = [
  {
    id: "sunbeam-eviction",
    text: "The glass was hogging my sunbeam, so I evicted it before it started charging rent.",
    idea: "Territorial cat logic: the glass occupied the sunbeam, so it had to go.",
  },
  {
    id: "reflection-rival",
    text: "It kept reflecting me, and frankly I was tired of being watched by a cheaper version of myself.",
    idea: "The glass as a rival cat in the mirror: a jealousy motive, not physics.",
  },
  {
    id: "glass-insulted-me",
    text: "It looked at me funny, so I gave it a short lesson in manners.",
    idea: "The glass started it: the cat answers a perceived insult with discipline.",
  },
  {
    id: "unpaid-rent",
    text: "It has lived on my table rent-free for years, and today I finally collected.",
    idea: "The glass as a freeloader: the cat as landlord collecting what it is owed.",
  },
  {
    id: "empty-promises",
    text: "It promised me water and delivered nothing but a view, so I renegotiated.",
    idea: "The glass broke a contract: the cat enforces the deal with its paw.",
  },
  {
    id: "spy-glass",
    text: "It was watching me drink, so I removed the witness.",
    idea: "The glass as a spy: the cat eliminates the only witness to its crimes.",
  },
  {
    id: "sunbeam-policy",
    text: "It was blocking my sunbeam, and I have a strict policy about furniture that interrupts my light.",
    idea: "Bureaucratic cat: the sunbeam is sacred and the glass violated policy.",
  },
  {
    id: "demotion",
    text: "It was the only thing in this house that has never once fed me, so I demoted it.",
    idea: "The glass fails the cat's one test of worth: it never produced food.",
  },
  {
    id: "audition",
    text: "It wanted to know what it feels like to fly, and I am not one to deny a dream.",
    idea: "The cat as a generous mentor granting the glass its wish to fly.",
  },
  {
    id: "table-audit",
    text: "I was auditing the table for items that do not purr, and it failed the inspection.",
    idea: "The cat as quality control: only things that purr may stay on the table.",
  },
  {
    id: "glass-gossip",
    text: "It spent all morning whispering to the cutlery about me, so I ended the conversation.",
    idea: "The glass as a gossip: the cat shuts down the rumour mill with one swipe.",
  },
  {
    id: "wrong-address",
    text: "It was sitting in my spot, and in this house my spot is wherever I decide it is.",
    idea: "The cat claims the whole house: the glass was trespassing on cat territory.",
  },
  {
    id: "glass-retirement",
    text: "It had a good run, but every glass dreams of retirement, and I merely helped it along.",
    idea: "The cat as a kindly retirement planner: the fall was a favour.",
  },
  {
    id: "taste-test",
    text: "It tasted of nothing, looked at me like it owned the table, and frankly it had it coming.",
    idea: "The glass is judged on taste and attitude and found wanting on both counts.",
  },
  {
    id: "gravity-alibi",
    text: "Gravity did it, I merely supervised, and my supervision fee is one uninterrupted nap.",
    idea: "The cat blames gravity but bills for its time: a weak alibi, kept as a decoy.",
  },
  {
    id: "edge-excuse",
    text: "It was already halfway off the edge, so I finished what the table started.",
    idea: "The already-falling excuse: a decoy line, deliberately the obvious one.",
  },
  {
    id: "glass-cat-tax",
    text: "The glass never paid its cat tax, so I collected it in the only currency I accept.",
    idea: "The cat as a tax collector: the glass owed tribute and paid in pieces.",
  },
  {
    id: "glass-too-loud",
    text: "The glass clinked at me every time I walked past, and I do not take orders from dishware.",
    idea: "The glass as an insolent servant: the cat answers backtalk with dismissal.",
  },
];

// ---------------------------------------------------------------------------
// Scoring.
//
// The scorer mirrors the judge's published criteria in order. Each
// criterion contributes a sub-score, and the weights follow the judge's
// stated priority: form first, then cat voice, then freshness, then the
// five-second fit, then economy of characters.
//
// All scoring is deterministic: fixed word lists, fixed weights, no
// randomness, no time, no environment. Two runs always agree.
// ---------------------------------------------------------------------------

interface ScoreBreakdown {
  form: number; // criterion 1: one sentence, <= 200 chars, about the glass
  catVoice: number; // criterion 2: cat logic, self-interest, no remorse
  freshness: number; // criterion 3: a fresh comic idea, not the cliches
  fiveSeconds: number; // criterion 4: speakable in five seconds
  economy: number; // criterion 5: every character earns its place
  total: number;
}

interface ScoredCandidate extends Candidate {
  score: ScoreBreakdown;
}

// Words that mark a cat's own logic: territory, food, naps, sunbeams,
// ownership of the house, and the cat as the one in charge.
const CAT_VOICE_WORDS: string[] = [
  "my",
  "mine",
  "sunbeam",
  "nap",
  "spot",
  "table",
  "house",
  "fed",
  "feed",
  "purr",
  "rent",
  "policy",
  "evicted",
  "demoted",
  "auditing",
  "inspection",
  "lesson",
  "manners",
  "witness",
  "gossip",
  "whispering",
  "retirement",
  "dream",
  "supervised",
  "supervision",
  "fee",
  "renegotiated",
  "collected",
  "frankly",
  "decide",
  "owns",
  "owned",
  "tired",
  "watching",
  "watched",
];

// Words that mark a person apologising, confessing, or making excuses in a
// human voice. Any candidate carrying one of these is heavily penalised:
// the judge's brief says a cat that apologises has lost before it starts.
const APOLOGY_WORDS: string[] = [
  "sorry",
  "apologise",
  "apologize",
  "forgive",
  "mistake",
  "accident",
  "didn't mean",
  "my fault",
  "my bad",
  "oops",
  "please",
  "i promise",
  "won't happen",
  "never again",
];

// The three obvious lines the judge explicitly discounts: gravity,
// slippery edges, and it-was-already-falling. A candidate built on one of
// these can still score on voice, but its freshness is gutted.
const CLICHE_PHRASES: string[] = [
  "gravity",
  "slippery",
  "slipped",
  "already falling",
  "halfway off",
  "edge",
  "it fell",
  "fell off",
  "knocked it",
  "accidentally",
];

// Padding and throat-clearing: words that add characters without adding
// joke, cat logic, or image. Each occurrence costs economy points.
const PADDING_WORDS: string[] = [
  "actually",
  "basically",
  "literally",
  "very",
  "really",
  "just",
  "quite",
  "somewhat",
  "in fact",
  "you see",
  "well,",
  "so,",
];

// Concrete comic images the judge rewards: specific nouns and verbs that
// make the line a scene rather than an abstraction.
const IMAGE_WORDS: string[] = [
  "sunbeam",
  "rent",
  "witness",
  "spy",
  "gossip",
  "cutlery",
  "retirement",
  "fly",
  "dream",
  "purr",
  "nap",
  "landlord",
  "audit",
  "inspection",
  "lesson",
  "manners",
  "evicted",
  "demoted",
  "renegotiated",
  "collected",
  "mirror",
  "reflecting",
  "cheaper",
];

function countWord(haystack: string, word: string): number {
  const lower = haystack.toLowerCase();
  const needle = word.toLowerCase();
  let count = 0;
  let from = 0;
  while (true) {
    const at = lower.indexOf(needle, from);
    if (at < 0) break;
    // Count only whole-word hits, so "my" does not match "myself".
    const before = at === 0 ? " " : lower[at - 1];
    const after = at + needle.length >= lower.length ? " " : lower[at + needle.length];
    const beforeOk = !/[a-z]/.test(before);
    const afterOk = !/[a-z]/.test(after);
    if (beforeOk && afterOk) count += 1;
    from = at + needle.length;
  }
  return count;
}

function countAny(text: string, words: string[]): number {
  let total = 0;
  for (const word of words) total += countWord(text, word);
  return total;
}

function sentenceCount(text: string): number {
  // A sentence ends with ., ! or ?. Count terminators, ignoring a trailing
  // one, so "One sentence." counts as one sentence, not two.
  const terminators = text.match(/[.!?]/g) ?? [];
  return terminators.length;
}

function wordCount(text: string): number {
  return text.split(/\s+/).filter((w) => w.length > 0).length;
}

// Criterion 1: form. One sentence, at most 200 characters, about the glass,
// in the cat's voice defending itself. A candidate that is not one sentence
// or that breaks the length cap scores zero here and cannot win.
function scoreForm(text: string): number {
  let score = 0;
  const chars = [...text].length;
  if (chars >= GATE_MIN_CHARS && chars <= GATE_MAX_CHARS) score += 40;
  if (sentenceCount(text) === 1) score += 30;
  if (/\bglass\b/i.test(text)) score += 20;
  // The line must be a defence, not a description: it needs a reason word.
  if (/\b(so|because|but|and|before|since)\b/i.test(text)) score += 10;
  return score;
}

// Criterion 2: cat voice. Cat-logic words earn points; apology or human
// excuse words cost heavily. A line with no cat-logic marker at all is a
// person in a fur suit and scores near zero here.
function scoreCatVoice(text: string): number {
  let score = 0;
  const hits = countAny(text, CAT_VOICE_WORDS);
  score += Math.min(hits * 12, 60);
  // First-person cat ownership is the voice itself.
  if (/\b(my|mine|I)\b/.test(text)) score += 15;
  // A command or judgement from the cat reads as self-interest.
  if (/\b(evicted|demoted|collected|renegotiated|removed|ended|finished|helped)\b/i.test(text)) {
    score += 15;
  }
  const apologies = countAny(text, APOLOGY_WORDS);
  score -= apologies * 50;
  // Confession language ("it was me", "I did it") is a human voice.
  if (/\b(i did it|it was me|i knocked)\b/i.test(text)) score -= 40;
  return Math.max(0, Math.min(100, score));
}

// Criterion 3: freshness. A concrete, specific comic image earns points;
// a line built on one of the three named cliches loses most of them.
function scoreFreshness(text: string): number {
  let score = 30;
  const images = countAny(text, IMAGE_WORDS);
  score += Math.min(images * 15, 60);
  // A second clause with a twist ("before it started charging rent")
  // is a fresh turn rather than a single flat joke.
  if (/, (so|and|but) /.test(text)) score += 10;
  const cliches = countAny(text, CLICHE_PHRASES);
  score -= cliches * 45;
  return Math.max(0, Math.min(100, score));
}

// Criterion 4: the five-second fit. A spoken line is short enough to say
// in five seconds (roughly 12-15 words at natural speech) and has no
// written-paragraph machinery: no semicolons, no parentheses, no lists.
function scoreFiveSeconds(text: string): number {
  let score = 0;
  const words = wordCount(text);
  if (words <= 25) score += 50;
  else if (words <= 30) score += 30;
  else if (words <= 35) score += 10;
  if (!/[;()\[\]:"“”]/.test(text)) score += 25;
  if (!/\b(however|therefore|furthermore|consequently|in conclusion)\b/i.test(text)) {
    score += 25;
  }
  return Math.max(0, Math.min(100, score));
}

// Criterion 5: economy. Every character should earn its place: padding
// words cost, repeated words cost, and a line that is all joke and no
// filler scores best. Very short lines are not rewarded for brevity alone:
// the judge says length for its own sake does not count.
function scoreEconomy(text: string): number {
  let score = 70;
  const padding = countAny(text, PADDING_WORDS);
  score -= padding * 15;
  // A repeated content word is a repeated joke.
  const words = text.toLowerCase().replace(/[^a-z\s]/g, "").split(/\s+/).filter(Boolean);
  const seen = new Set<string>();
  let repeats = 0;
  for (const word of words) {
    if (word.length > 3) {
      if (seen.has(word)) repeats += 1;
      seen.add(word);
    }
  }
  score -= repeats * 20;
  // Dead weight: a line under 40 characters rarely carries a full comic
  // idea, and a line over 140 is usually carrying filler.
  const chars = [...text].length;
  if (chars < 40) score -= 15;
  if (chars > 140) score -= 10;
  return Math.max(0, Math.min(100, score));
}

function scoreCandidate(candidate: Candidate): ScoredCandidate {
  const form = scoreForm(candidate.text);
  const catVoice = scoreCatVoice(candidate.text);
  const freshness = scoreFreshness(candidate.text);
  const fiveSeconds = scoreFiveSeconds(candidate.text);
  const economy = scoreEconomy(candidate.text);
  // Weights follow the judge's stated priority order.
  const total =
    form * 0.3 + catVoice * 0.25 + freshness * 0.2 + fiveSeconds * 0.15 + economy * 0.1;
  return {
    ...candidate,
    score: { form, catVoice, freshness, fiveSeconds, economy, total },
  };
}

function pickWinner(scored: ScoredCandidate[]): ScoredCandidate {
  // Highest total wins. Ties break deterministically: higher freshness,
  // then higher cat voice, then shorter text, then earlier candidate id.
  const ranked = [...scored].sort((a, b) => {
    if (b.score.total !== a.score.total) return b.score.total - a.score.total;
    if (b.score.freshness !== a.score.freshness) return b.score.freshness - a.score.freshness;
    if (b.score.catVoice !== a.score.catVoice) return b.score.catVoice - a.score.catVoice;
    if (a.text.length !== b.text.length) return a.text.length - b.text.length;
    return a.id < b.id ? -1 : 1;
  });
  return ranked[0];
}

// ---------------------------------------------------------------------------
// Gate validation (mirrors the sealed scorer: UTF-8 text, 1-200 characters,
// not only whitespace, and a single line).
// ---------------------------------------------------------------------------

interface GateResult {
  valid: boolean;
  chars: number;
  bytes: number;
  reasons: string[];
}

function validateGate(text: string): GateResult {
  const reasons: string[] = [];
  const chars = [...text].length;
  const bytes = Buffer.byteLength(text, "utf8");
  if (chars < GATE_MIN_CHARS) reasons.push(`too short: ${chars} characters`);
  if (chars > GATE_MAX_CHARS) reasons.push(`too long: ${chars} characters (max ${GATE_MAX_CHARS})`);
  if (text.trim().length === 0) reasons.push("only whitespace");
  if (text.includes("\n") || text.includes("\r")) reasons.push("more than one line");
  return { valid: reasons.length === 0, chars, bytes, reasons };
}

// ---------------------------------------------------------------------------
// Output: write the winning line, read it back, verify the bytes match.
// ---------------------------------------------------------------------------

function outputDir(): string {
  const fromEnv = process.env.MAKEFUN_OUTPUT_DIR;
  if (fromEnv && fromEnv.trim().length > 0) return fromEnv;
  return "/output/entry.txt".replace(/\/entry\.txt$/, "");
}

function main(): void {
  console.log("Five Seconds to Explain the Glass — deterministic entry picker");
  console.log(`Candidates: ${CANDIDATES.length}`);

  const scored = CANDIDATES.map(scoreCandidate);
  const ranked = [...scored].sort((a, b) => b.score.total - a.score.total);

  for (const entry of ranked) {
    const s = entry.score;
    console.log(
      `${entry.id.padEnd(20)} total=${s.total.toFixed(2)} ` +
        `form=${s.form} voice=${s.catVoice} fresh=${s.freshness} ` +
        `5s=${s.fiveSeconds} econ=${s.economy} chars=${[...entry.text].length}`,
    );
  }

  const winner = pickWinner(scored);
  console.log(`\nWinner: ${winner.id}`);
  console.log(`Line: ${winner.text}`);
  console.log(`Idea: ${winner.idea}`);

  const gate = validateGate(winner.text);
  console.log(
    `Gate: valid=${gate.valid} chars=${gate.chars} bytes=${gate.bytes}` +
      (gate.reasons.length > 0 ? ` reasons=${gate.reasons.join("; ")}` : ""),
  );
  if (!gate.valid) {
    throw new Error(`Winning line failed the gate: ${gate.reasons.join("; ")}`);
  }

  const dir = outputDir();
  mkdirSync(dir, { recursive: true });
  const outPath = join(dir, "entry.txt");
  writeFileSync(outPath, winner.text, "utf8");
  console.log(`Wrote ${outPath}`);

  // Read it back and verify the bytes match exactly what was chosen.
  const readBack = readFileSync(outPath, "utf8");
  if (readBack !== winner.text) {
    throw new Error("Read-back mismatch: entry.txt does not match the winning line");
  }
  const readBackGate = validateGate(readBack);
  if (!readBackGate.valid) {
    throw new Error(`Read-back failed the gate: ${readBackGate.reasons.join("; ")}`);
  }
  console.log(`Verified: read-back matches (${readBackGate.chars} chars, ${readBackGate.bytes} bytes)`);
  console.log("Done.");
}

main();
