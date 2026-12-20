export interface RibbonFit {
  readonly collapsed: readonly number[];
  readonly hidden: readonly number[];
}

/** Shrinks groups from the right: full, one drop-down, then into More. */
export function fitRibbon(
  full: readonly number[],
  collapsedWidths: readonly number[],
  available: number,
  moreWidth = 0,
  gap = 0,
): RibbonFit {
  const widths = [...full];
  const hidden = new Set<number>();
  const used = (): number => {
    const visible = widths.filter((_, index) => !hidden.has(index));
    return (
      visible.reduce((sum, width) => sum + width, 0) +
      gap * Math.max(0, visible.length - 1) +
      (hidden.size ? moreWidth : 0)
    );
  };
  const collapsed: number[] = [];
  for (
    let index = widths.length - 1;
    index >= 0 && used() > available;
    index--
  ) {
    const full = widths[index] ?? 0;
    const folded = collapsedWidths[index] ?? full;
    if (folded >= full) continue;
    widths[index] = folded;
    collapsed.push(index);
  }
  for (let index = widths.length - 1; index >= 0 && used() > available; index--)
    hidden.add(index);
  return {
    collapsed,
    hidden: widths
      .map((_, index) => index)
      .filter((index) => hidden.has(index)),
  };
}
