export const titleFonts = ["Roforge Japanese", "Roforge Horror", "Roforge Grunge"] as const;
export const titleFinishes = ["karate", "ninja", "samurai", "sushi-roll", "sushi-seafood"] as const;

export function splitTitleLetters(text: string): string[] {
  const normalized = text.normalize("NFC");
  return typeof Intl.Segmenter === "function"
    ? Array.from(new Intl.Segmenter("pt-BR", {granularity: "grapheme"}).segment(normalized), ({segment}) => segment)
    : Array.from(normalized);
}

export type TitleLetter = {
  char: string;
  font: number;
  finish: number;
  square: boolean;
  turnMs: number;
  direction: number;
  swingDeg: number;
};

export type TitleCycle = {
  id: number;
  duration: number;
  letters: TitleLetter[];
};

export function randomDelay(random = Math.random) {
  return Math.round(2000 + random() * 6000);
}

export function makeTitleCycle(text: string, id: number, previous: TitleCycle | null, random = Math.random): TitleCycle {
  const letters = splitTitleLetters(text).map((char, index): TitleLetter => {
    const last = previous?.letters[index]?.font;
    const choices = titleFonts.map((_, i) => i).filter(i => i !== last);
    const font = choices[Math.min(choices.length - 1, Math.floor(random() * choices.length))];
    return {
      char, font,
      finish: Math.min(titleFinishes.length - 1, Math.floor(random() * titleFinishes.length)),
      square: (index + id) % 2 === 0 && char.trim() !== "",
      turnMs: Math.round(320 + random() * 760),
      direction: random() < .5 ? -1 : 1,
      swingDeg: 7 + random() * 18,
    };
  });
  return { id, duration: Math.round(1000 + random() * 4000), letters };
}


type Phase = {start: number; end: number};
const SPACING = 120;
const SQUARE = 100;
const MORPH = 140;
const LETTER_STAGGER = 10;
const UNTILT = 110;
const MORPH_TAIL = 46;

/** Title-wide phase barriers; only the deliberate tail of the morph can tilt. */
export function titleTimeline(cycle: TitleCycle, textLength: number) {
  const glyphs = cycle.letters.filter(letter => letter.char.trim() !== "");
  const squareCount = glyphs.filter(letter => letter.square).length;
  const spread = (n: number) => Math.max(0, n - 1) * LETTER_STAGGER;
  const spacingIn = {start: 0, end: SPACING};
  const squaresIn = {start: spacingIn.end, end: spacingIn.end + (squareCount ? SQUARE + spread(squareCount) : 0)};
  const morphIn = {start: squaresIn.end, end: squaresIn.end + MORPH + spread(glyphs.length)};
  const rotationOut = {start: cycle.duration, end: cycle.duration + UNTILT};
  const morphOut = {start: rotationOut.end, end: rotationOut.end + MORPH + spread(glyphs.length)};
  const squaresOut = {start: morphOut.end, end: morphOut.end + (squareCount ? SQUARE + spread(squareCount) : 0)};
  const spacingOut = {start: squaresOut.end, end: squaresOut.end + SPACING};
  let rank = 0, squareRank = 0;
  const letterPhase = (phase: Phase, order: number, duration: number): Phase => {
    const start = phase.start + order * LETTER_STAGGER;
    return {start, end: start + duration};
  };
  const letters = cycle.letters.map(letter => {
    if (!letter.char.trim()) return null;
    const i = rank++;
    const sq = letter.square ? squareRank++ : -1;
    return {
      squareIn: sq < 0 ? null : letterPhase(squaresIn, sq, SQUARE),
      squareOut: sq < 0 ? null : letterPhase(squaresOut, squareCount - 1 - sq, SQUARE),
      morphIn: letterPhase(morphIn, i, MORPH),
      morphOut: letterPhase(morphOut, glyphs.length - 1 - i, MORPH),
      rotate: {start: Math.min(rotationOut.start, morphIn.end - MORPH_TAIL + Math.min(MORPH_TAIL - 1, i * 2)), end: rotationOut.end},
    };
  });
  return {
    spacingIn, squaresIn, morphIn, rotationOut, morphOut, squaresOut, spacingOut, letters,
    // Preserve the original exit/next-wait cadence. The final term only
    // guards future very long labels from being unmounted mid-transition.
    end: Math.max(spacingOut.end, cycle.duration + textLength * 30 + 400),
  };
}

export function titleRotationFrames(letter: TitleLetter, phase: Phase, unwindAt: number): Keyframe[] {
  const amplitude = letter.direction * letter.swingDeg;
  const duration = phase.end - phase.start;
  const frames: Keyframe[] = [];
  const add = (at: number, degrees: number) => frames.push({
    offset: (at - phase.start) / duration, transform: `rotate(${degrees}deg)`, easing: "ease-in-out",
  });
  add(phase.start, 0);
  let at = phase.start;
  let angle = 0;
  let segment = 0;
  while (at < unwindAt) {
    const length = segment === 0 ? letter.turnMs / 2 : letter.turnMs;
    const target = segment % 2 === 0 ? amplitude : -amplitude;
    const next = Math.min(unwindAt, at + length);
    const u = (next - at) / length;
    const eased = (1 - Math.cos(u * Math.PI)) / 2;
    angle += (target - angle) * eased;
    add(next, angle);
    at = next;
    segment++;
  }
  add(phase.end, 0);
  return frames;
}
