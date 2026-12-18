/** A page order: each entry is an original 0-based page index, in output order. */
export type PageOrder = readonly number[];

export const identityOrder = (pageCount: number): number[] => Array.from({ length: pageCount }, (_, i) => i);

/** Moves the entry at `from` to `to`, shifting the pages between. Out-of-range moves return the same order. */
export function moveIndex(order: PageOrder, from: number, to: number): PageOrder {
  if (from === to || from < 0 || to < 0 || from >= order.length || to >= order.length) return order;
  const next = [...order];
  const [moved] = next.splice(from, 1);
  if (moved === undefined) return order;
  next.splice(to, 0, moved);
  return next;
}

export const reverseOrder = (order: PageOrder): PageOrder => [...order].reverse();

export const isReordered = (order: PageOrder): boolean => order.some((page, index) => page !== index);
