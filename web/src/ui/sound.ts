const cache = new Map<string, HTMLAudioElement>();

/** Fire-and-forget sound effect from /assets/sound. Silently ignores autoplay blocks. */
export function playSound(name: 'card' | 'letter' | 'swords', volume = 0.6): void {
  let base = cache.get(name);
  if (!base) {
    base = new Audio(`/assets/sound/${name}.mp3`);
    cache.set(name, base);
  }
  const a = base.cloneNode() as HTMLAudioElement;
  a.volume = volume;
  a.play().catch(() => {});
}
