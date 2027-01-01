// The Mashintoch Shutter mark, inlined so it follows --logo.
const MARK = [
  "M22 15H61A7 7 0 0 0 68 22V53A7 7 0 0 0 61 60H22A7 7 0 0 0 15 53V22A7 7 0 0 0 22 15Z",
  "M67 15H98A7 7 0 0 0 105 22V61A7 7 0 0 0 98 68H67A7 7 0 0 0 60 61V22A7 7 0 0 0 67 15Z",
  "M59 60H98A7 7 0 0 0 105 67V98A7 7 0 0 0 98 105H59A7 7 0 0 0 52 98V67A7 7 0 0 0 59 60Z",
  "M22 52H53A7 7 0 0 0 60 59V98A7 7 0 0 0 53 105H22A7 7 0 0 0 15 98V59A7 7 0 0 0 22 52Z",
];

export function Mark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 90 90" style={{ fill: "var(--logo)" }} className={className} aria-hidden="true">
      <g transform="translate(-15 -15)">
        {MARK.map((d) => (
          <path key={d} d={d} />
        ))}
      </g>
    </svg>
  );
}
