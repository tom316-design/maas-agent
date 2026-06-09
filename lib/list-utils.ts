type FilterPredicate<T> = (item: T) => boolean;

export function filterAndPaginate<T>(
  items: T[],
  filters: FilterPredicate<T>[],
  limit: number = 20,
  offset: number = 0
): T[] {
  let result = items;
  for (const predicate of filters) {
    result = result.filter(predicate);
  }
  return result.slice(offset, offset + limit);
}
