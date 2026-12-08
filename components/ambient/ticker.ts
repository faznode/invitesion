type Tick = (now: number) => void;

const subscribers = new Set<Tick>();
let frame = 0;

function loop(now: number) {
  for (const tick of subscribers) tick(now);
  frame = subscribers.size > 0 ? requestAnimationFrame(loop) : 0;
}

/**
 * One animation frame loop for every living scene on the page, so a homepage with a hero and six tiles asks the browser
 * for one callback per frame, not seven. Scenes subscribe only while they are on screen.
 */
export function subscribe(tick: Tick): () => void {
  subscribers.add(tick);
  if (!frame) frame = requestAnimationFrame(loop);
  return () => {
    subscribers.delete(tick);
  };
}
