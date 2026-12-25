import type { ScreeningRow } from '../../payload/lib/careers/screening/shape';
import type { ApplicationStage } from '../../payload/lib/careers/stages';

import type { StageFilter } from './url-state';

export type StageCounts = Record<ApplicationStage, number>;
export type ListData = { rows: ScreeningRow[]; total: number; stageCounts: StageCounts };

/** The list as it will look once the server has made this move, so the row reacts at once. */
export const applyMove = (list: ListData, ids: readonly number[], stage: ApplicationStage, view: StageFilter): ListData => {
  const moving = list.rows.filter((row) => ids.includes(row.id) && row.stage !== stage);
  if (moving.length === 0) return list;
  const stageCounts = { ...list.stageCounts };
  for (const row of moving) {
    stageCounts[row.stage] -= 1;
    stageCounts[stage] += 1;
  }
  const isMoving = new Set(moving.map((row) => row.id));
  if (view === 'all') {
    return { ...list, stageCounts, rows: list.rows.map((row) => (isMoving.has(row.id) ? { ...row, stage } : row)) };
  }
  return { rows: list.rows.filter((row) => !isMoving.has(row.id)), total: list.total - moving.length, stageCounts };
};

/** Who to show once `leaving` are gone: the next row that stays, else the one before, else nobody. */
export const neighbourOf = (rows: readonly ScreeningRow[], id: number, leaving: readonly number[]): number | null => {
  const at = rows.findIndex((row) => row.id === id);
  if (at < 0) return null;
  const stays = (row: ScreeningRow): boolean => !leaving.includes(row.id);
  return (rows.slice(at + 1).find(stays) ?? rows.slice(0, at).reverse().find(stays))?.id ?? null;
};

/** Undo sends each row back to where it was, which takes one request per earlier stage. */
export const groupByStage = (
  previous: readonly { id: number; stage: ApplicationStage }[],
): { stage: ApplicationStage; ids: number[] }[] => {
  const groups = new Map<ApplicationStage, number[]>();
  for (const { id, stage } of previous) groups.set(stage, [...(groups.get(stage) ?? []), id]);
  return [...groups].map(([stage, ids]) => ({ stage, ids }));
};

export const chunk = <T>(items: readonly T[], size: number): T[][] => {
  const chunks: T[][] = [];
  for (let at = 0; at < items.length; at += size) chunks.push(items.slice(at, at + size));
  return chunks;
};
