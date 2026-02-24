export function addExactStringFilter<T extends Record<string, unknown>>(
  where: T,
  key: string,
  value?: string,
): T {
  if (!value) {
    return where;
  }

  return {
    ...where,
    [key]: value,
  };
}

export function containsInsensitive(value?: string) {
  if (!value) {
    return undefined;
  }

  return {
    contains: value,
    mode: 'insensitive' as const,
  };
}
