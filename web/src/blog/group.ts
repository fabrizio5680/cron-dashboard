// Categories ordered by their newest post; posts newest first. ISO timestamps sort lexically.
export function groupByCategory<P extends { category: string; timestamp: string }>(posts: P[]): [string, P[]][] {
  const groups = new Map<string, P[]>();
  for (const p of [...posts].sort((a, b) => b.timestamp.localeCompare(a.timestamp))) {
    groups.set(p.category, [...(groups.get(p.category) ?? []), p]);
  }
  return [...groups];
}
