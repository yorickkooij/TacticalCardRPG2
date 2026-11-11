// Campaign progress: which scenarios the player has cleared, kept in this browser.

const KEY = 'tcrpg.cleared';

export function loadCleared(): Set<string> {
  try {
    return new Set(JSON.parse(localStorage.getItem(KEY) ?? '[]') as string[]);
  } catch {
    return new Set();
  }
}

export function markCleared(id: string): Set<string> {
  const cleared = loadCleared().add(id);
  try {
    localStorage.setItem(KEY, JSON.stringify([...cleared]));
  } catch {
    // private window / storage blocked: progress just isn't kept
  }
  return cleared;
}

/** Cleared scenarios and the one after the last cleared in order are playable; the first always is. */
export function isUnlocked(ids: readonly string[], cleared: ReadonlySet<string>, index: number): boolean {
  return index === 0 || cleared.has(ids[index]!) || cleared.has(ids[index - 1]!);
}
