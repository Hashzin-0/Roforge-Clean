export function elasticTravel(offset: number, energy: number, reach: number, dramatic: boolean) {
  // A horizontal pressure front: on each side of the spotlight the glyphs
  // separate in opposite directions. No y-translation, bounce or reflow.
  return Math.tanh(offset / Math.max(.5, reach)) * energy * (dramatic ? .25 : .13);
}

export function elasticEnergy(spot: number, first: number, last: number, spread: number) {
  const outside = Math.max(first - spot, spot - last, 0);
  return Math.max(0, 1 - outside / Math.max(.5, spread));
}

export function nextElasticSweep(last: number, padding: number, baseSeconds: number, random = Math.random) {
  const intervalMs = (4 + random() * 8) * 1000;
  const speed = baseSeconds * (1 + random() * .29);
  const variation = Math.floor(random() * 4);
  const from = variation % 2 === 0 ? -padding : last + padding;
  const to = variation % 2 === 0 ? last + padding : -padding;
  const pause = variation >= 2 ? 1 + random() : 0;
  const duration = speed + pause;
  const midpoint = last / 2;
  return {
    intervalMs,
    duration,
    pause,
    positions: pause ? [from, midpoint, midpoint, to] : [from, to],
    times: pause ? [0, speed / 2 / duration, (speed / 2 + pause) / duration, 1] : [0, 1],
  };
}
