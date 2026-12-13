const tokens = (s: string) =>
  new Set(
    s
      .toLowerCase()
      .match(/[a-z0-9]+/g)
      ?.filter(
        (w) =>
          ![
            "a",
            "to",
            "the",
            "on",
            "in",
            "and",
            "for",
            "of",
            "is",
            "again",
          ].includes(w),
      ),
  );
export function similarity(a: string, b: string) {
  const x = tokens(a),
    y = tokens(b),
    shared = [...x].filter((w) => y.has(w));
  const score = shared.length / Math.max(1, new Set([...x, ...y]).size);
  return {
    score,
    duplicate: shared.length >= 2 && score >= 0.65,
    reason: Math.round(score * 100) + "% title overlap · " + shared.join(", "),
  };
}
