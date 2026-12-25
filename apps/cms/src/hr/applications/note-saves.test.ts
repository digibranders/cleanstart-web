import { describe, expect, it, vi } from 'vitest';

import { readAfterSaves, saveInOrder } from './note-saves';

const deferred = <T = void>() => {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((yes, no) => {
    resolve = yes;
    reject = no;
  });
  return { promise, resolve, reject };
};
const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

describe('saveInOrder', () => {
  it('sends the first save at once, so it still goes out while the page is closing', () => {
    const send = vi.fn(async () => undefined);
    void saveInOrder(1, send);
    expect(send).toHaveBeenCalledTimes(1);
  });

  it('holds a second save for the same person until the first is answered, even when that one failed', async () => {
    const first = deferred();
    const second = vi.fn(async () => undefined);
    const one = saveInOrder(2, () => first.promise);
    const two = saveInOrder(2, second);
    await tick();
    expect(second).not.toHaveBeenCalled();
    first.reject(new Error('offline'));
    await expect(one).rejects.toThrow('offline');
    await two;
    expect(second).toHaveBeenCalledTimes(1);
  });

  it('does not hold up another person', () => {
    const other = vi.fn(async () => undefined);
    void saveInOrder(3, () => deferred().promise);
    void saveInOrder(4, other);
    expect(other).toHaveBeenCalledTimes(1);
  });
});

describe('readAfterSaves', () => {
  it('waits for a save in progress, so the text read back is the text just saved', async () => {
    const saving = deferred();
    const read = vi.fn(async () => 'fresh');
    void saveInOrder(5, () => saving.promise);
    const reading = readAfterSaves(5, read);
    await tick();
    expect(read).not.toHaveBeenCalled();
    saving.resolve();
    expect(await reading).toBe('fresh');
  });

  it('reads again when a save happened while the answer was on its way', async () => {
    const slow = deferred<string>();
    const read = vi.fn<() => Promise<string>>().mockReturnValueOnce(slow.promise).mockResolvedValueOnce('new');
    const reading = readAfterSaves(6, read);
    await tick();
    await saveInOrder(6, async () => undefined);
    slow.resolve('old');
    expect(await reading).toBe('new');
    expect(read).toHaveBeenCalledTimes(2);
  });
});
