export const titleFonts = ["Roforge Japanese", "Roforge Horror", "Roforge Grunge"] as const;
export const titleFinishes = ["karate", "ninja", "samurai", "sushi-roll", "sushi-seafood"] as const;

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
  const letters = Array.from(text.normalize("NFC")).map((char, index): TitleLetter => {
    const last = previous?.letters[index]?.font;
    const choices = titleFonts.map((_, i) => i).filter(i => i !== last);
    const font = choices[Math.min(choices.length - 1, Math.floor(random() * choices.length))];
    return {
      char, font,
      finish: Math.min(titleFinishes.length - 1, Math.floor(random() * titleFinishes.length)),
      square: (index + id) % 2 === 0 && char.trim() !== "",
      turnMs: Math.round(320 + random() * 760),
      direction: random() < .5 ? -1 : 1,
      swingDeg: 25 + random() * 20,
    };
  });
  return { id, duration: Math.round(1000 + random() * 4000), letters };
}
