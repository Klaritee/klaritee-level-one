export const findStructuralNullPaths = (value: unknown, path = '$'): string[] => {
  if (value === null) return [path];
  if (typeof value !== 'object') return [];

  const paths: string[] = [];

  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i += 1) {
      if (!(i in value)) continue;
      paths.push(...findStructuralNullPaths(value[i], `${path}[${i}]`));
    }
    return paths;
  }

  for (const [key, nested] of Object.entries(value)) {
    paths.push(...findStructuralNullPaths(nested, `${path}.${key}`));
  }

  return paths;
};
