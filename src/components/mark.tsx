export function Mark({ size = 28 }: { size?: number }) {
  return (
    <span
      aria-hidden
      className="grid place-items-center rounded-[5px] bg-[var(--accent)] font-semibold text-white"
      style={{
        width: size,
        height: size,
        fontSize: Math.round(size * 0.4),
        fontFamily: "var(--font-mono)",
        letterSpacing: "-0.02em",
      }}
    >
      PM
    </span>
  );
}
