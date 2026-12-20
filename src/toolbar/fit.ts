import type { RibbonPriority } from "../model/layout";

export const RIBBON_LEVELS = 4;

export interface RibbonFit {
  readonly levels: readonly number[];
  readonly hidden: readonly number[];
}

export interface TabFit {
  readonly visible: readonly number[];
  readonly overflow: readonly number[];
}

/** Half a level ahead of the next step lets a priority move a group without reordering levels. */
const BIAS: Record<RibbonPriority, number> = { first: -1.5, normal: 0 };

interface ShrinkStep {
  readonly index: number;
  readonly level: number;
  readonly key: number;
}

/** Among equals the rightmost group gives way first, like Office. */
function shrinkSteps(
  count: number,
  priorities: readonly RibbonPriority[],
): ShrinkStep[] {
  const steps: ShrinkStep[] = [];
  for (let index = 0; index < count; index++)
    for (let level = 1; level < RIBBON_LEVELS; level++)
      steps.push({
        index,
        level,
        key: level + BIAS[priorities[index] ?? "normal"],
      });
  return steps.sort(
    (a, b) => a.key - b.key || b.index - a.index || a.level - b.level,
  );
}

export function fitRibbon(
  widths: readonly (readonly number[])[],
  available: number,
  moreWidth = 0,
  gap = 0,
  priorities: readonly RibbonPriority[] = [],
): RibbonFit {
  const levels = widths.map(() => 0);
  const hidden = new Set<number>();
  const used = (): number =>
    levels.reduce(
      (sum, level, index) =>
        hidden.has(index) ? sum : sum + (widths[index]?.[level] ?? 0),
      0,
    ) +
    gap * Math.max(0, levels.length - hidden.size - 1) +
    (hidden.size ? moreWidth : 0);
  const fits = (): boolean => used() <= available;

  for (const { index, level } of shrinkSteps(widths.length, priorities)) {
    if (fits()) break;
    const next = widths[index]?.[level] ?? Infinity;
    const current = widths[index]?.[levels[index] ?? 0] ?? Infinity;
    if (level <= (levels[index] ?? 0) || next >= current) continue;
    levels[index] = level;
  }
  const order = widths
    .map((_, index) => ({ index, key: BIAS[priorities[index] ?? "normal"] }))
    .sort((a, b) => a.key - b.key || b.index - a.index);
  for (const { index } of order) {
    if (fits()) break;
    hidden.add(index);
  }
  return {
    levels,
    hidden: widths
      .map((_, index) => index)
      .filter((index) => hidden.has(index)),
  };
}

/** Tabs that don't fit go into a drop-down; the active tab keeps its place. */
export function fitTabs(
  widths: readonly number[],
  available: number,
  active: number,
  moreWidth = 0,
): TabFit {
  const all = widths.map((_, index) => index);
  const total = widths.reduce((sum, width) => sum + width, 0);
  if (total <= available) return { visible: all, overflow: [] };
  const hidden = new Set<number>();
  let used = total + moreWidth;
  for (let index = widths.length - 1; index >= 0 && used > available; index--) {
    if (index === active) continue;
    hidden.add(index);
    used -= widths[index] ?? 0;
  }
  return {
    visible: all.filter((index) => !hidden.has(index)),
    overflow: all.filter((index) => hidden.has(index)),
  };
}
