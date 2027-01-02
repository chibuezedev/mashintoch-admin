export const timeZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";

/** Dates picked here mean days in this browser's time zone. */
export const withZone = (q: URLSearchParams) => {
  if (q.has("from") || q.has("to")) q.set("tz", timeZone());
  return q;
};
