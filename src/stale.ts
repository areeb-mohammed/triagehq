import { env } from "./config.js";
export const stale = (date: string) =>
  Date.parse(date) <= Date.now() - Number(env.STALE_DAYS || 30) * 86400000;
export const nudge =
  "Is this still happening on the latest release? A quick update would help us plan the next step. Thanks!";
