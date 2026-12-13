export function missing(body: string) {
  const fields: [string, RegExp][] = [
    [
      "OS version",
      /\b(?:os[: ]+|windows |macos |ubuntu |android |ios |linux )[^\n]*\d/i,
    ],
    ["app version", /(?:app version|^version|\bv)[: ]*\d+\.\d+/im],
    [
      "steps or command you ran",
      /(?:steps|command|to reproduce)\s*:\s*\S|1\.\s+\S|\$ \w/i,
    ],
    [
      "full error text or logs",
      /(?:error|logs?|traceback)\s*:\s*\S|\bat \w+ \(.+:\d+/i,
    ],
  ];
  return fields.filter(([, re]) => !re.test(body)).map(([name]) => name);
}
