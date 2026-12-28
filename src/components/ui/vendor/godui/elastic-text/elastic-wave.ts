export function elasticTravel(offset: number, energy: number, reach: number, dramatic: boolean) {
  // A horizontal pressure front: on each side of the spotlight the glyphs
  // separate in opposite directions. No y-translation, bounce or reflow.
  return Math.tanh(offset / Math.max(.5, reach)) * energy * (dramatic ? .25 : .13);
}

// A small lift as the light passes each glyph, then a softer landing.
// The offset uses the same spotlight clock as the horizontal wave.
export function elasticFeedbackBounce(offset: number) {
  if (offset > -.85 && offset < .65) {
    return -.12 * Math.sin(Math.PI * (.65 - offset) / 1.5) ** 2;
  }
  if (offset > -2.05 && offset < -.85) {
    return .025 * Math.sin(Math.PI * (-.85 - offset) / 1.2) ** 2;
  }
  return 0;
}

export function elasticEnergy(spot: number, first: number, last: number, spread: number) {
  const outside = Math.max(first - spot, spot - last, 0);
  return Math.max(0, 1 - outside / Math.max(.5, spread));
}

export function elasticFrontInfluence(offset: number, spread: number) {
  return Math.max(0, 1 - Math.abs(offset) / spread);
}

export function counterElasticField(index: number, position: number, last: number, spread: number, dramatic: boolean) {
  // The mirror shares the sweep clock; both fronts keep travelling after contact.
  const firstOffset = index - position;
  const secondOffset = index - (last - position);
  const first = elasticFrontInfluence(firstOffset, spread);
  const second = elasticFrontInfluence(secondOffset, spread);
  const reach = spread * .65;
  return {
    influence: first + second,
    translate: elasticTravel(firstOffset, first, reach, dramatic) + elasticTravel(secondOffset, second, reach, dramatic),
  };
}

export function nextElasticSweep(last: number, padding: number, baseSeconds: number, random = Math.random) {
  const intervalMs = (4 + random() * 8) * 1000;
  const speed = baseSeconds * (1 + random() * .29);
  const variation = Math.floor(random() * 5);
  const from = variation % 2 === 0 ? -padding : last + padding;
  const to = variation % 2 === 0 ? last + padding : -padding;
  const pause = (variation === 2 || variation === 3) ? 1 + random() : 0;
  const duration = speed + pause;
  const midpoint = last / 2;
  return {
    intervalMs,
    crossing: variation === 4,
    duration,
    pause,
    positions: pause ? [from, midpoint, midpoint, to] : [from, to],
    times: pause ? [0, speed / 2 / duration, (speed / 2 + pause) / duration, 1] : [0, 1],
  };
}
