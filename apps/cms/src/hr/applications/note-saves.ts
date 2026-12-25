// Notes have one box and no history, so a late answer must never put old text back.
// Saves for one person go out one after another, and reads wait for them.

const running = new Map<number, Promise<void>>();
const started = new Map<number, number>();

export const saveInOrder = (id: number, send: () => Promise<void>): Promise<void> => {
  started.set(id, (started.get(id) ?? 0) + 1);
  const before = running.get(id);
  // With nothing ahead of it the request goes out now, not a moment later: the page may be closing.
  const mine = before ? before.then(send, send) : send();
  running.set(id, mine);
  const done = (): void => {
    if (running.get(id) === mine) running.delete(id);
  };
  mine.then(done, done);
  return mine;
};

/** Reads one application, again if a save for it was under way or began meanwhile. */
export const readAfterSaves = async <T>(id: number, read: () => Promise<T>): Promise<T> => {
  for (;;) {
    await running.get(id)?.catch(() => undefined);
    const seen = started.get(id);
    const value = await read();
    if (started.get(id) === seen) return value;
  }
};
