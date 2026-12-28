import type { ApplicationStage } from '../../../lib/careers/stages';
import { STAGE_LABELS } from '../../../lib/careers/stages';
import { showToast } from '../ToastBus';

export type Moved = { id: number; stage: ApplicationStage };

const post = async (body: unknown, init: RequestInit = {}): Promise<{ previous?: Moved[] }> => {
  const res = await fetch('/api/career-applications/screening/update', {
    ...init,
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (res.status === 401 || res.status === 403) throw new Error('You have been signed out. Sign in, then try again.');
  if (!res.ok) throw new Error('The CMS could not save it. Try again.');
  return (await res.json()) as { previous?: Moved[] };
};

export const failureText = (error: unknown): string =>
  error instanceof TypeError || !(error instanceof Error)
    ? 'The CMS could not be reached. Check your internet connection.'
    : error.message;

/** `keepalive` lets the save finish when the page is being closed. */
export const saveNotes = async (id: number, hrNotes: string): Promise<void> => {
  await post({ target: { ids: [id] }, change: { hrNotes } }, { keepalive: true });
};

const setStage = async (ids: readonly number[], stage: ApplicationStage): Promise<Moved[]> =>
  (await post({ target: { ids }, change: { stage } })).previous ?? [];

const undo = async (previous: readonly Moved[], onDone: () => void): Promise<void> => {
  const byStage = new Map<ApplicationStage, number[]>();
  for (const { id, stage } of previous) byStage.set(stage, [...(byStage.get(stage) ?? []), id]);
  try {
    for (const [stage, ids] of byStage) await setStage(ids, stage);
    showToast({ message: 'Moved back.', type: 'success' });
  } catch (error) {
    showToast({ message: `Not moved back. ${failureText(error)}`, type: 'error' });
  }
  onDone();
};

/** Moves applications and says so, with a way back. Returns false when nothing was saved. */
export const moveApplications = async (
  ids: readonly number[],
  stage: ApplicationStage,
  onChanged: () => void,
): Promise<boolean> => {
  try {
    const previous = await setStage(ids, stage);
    const what = ids.length === 1 ? 'Moved' : `${previous.length} moved`;
    showToast({
      message: `${what} to ${STAGE_LABELS[stage]}.`,
      type: 'success',
      ...(previous.length > 0 ? { action: { label: 'Undo', onClick: () => void undo(previous, onChanged) } } : {}),
    });
    onChanged();
    return true;
  } catch (error) {
    showToast({ message: `Not moved. ${failureText(error)}`, type: 'error' });
    return false;
  }
};
