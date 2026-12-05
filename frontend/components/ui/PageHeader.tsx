export default function PageHeader({
  title,
  subtitle,
  eyebrow,
  right,
}: {
  title: string;
  subtitle: string;
  eyebrow?: string;
  right?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div>
        {eyebrow && (
          <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-maroon-muted">
            {eyebrow}
          </p>
        )}
        <h1
          className={`font-display text-[36px] font-normal leading-[1.15] tracking-[0.01em] text-ink ${
            eyebrow ? "mt-1" : ""
          }`}
        >
          {title}
        </h1>
        <p className="mt-1 text-xs text-ink-muted">{subtitle}</p>
      </div>
      {right && <div className="flex items-center gap-3">{right}</div>}
    </div>
  );
}
