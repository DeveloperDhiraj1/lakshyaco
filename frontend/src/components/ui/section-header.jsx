import { cn } from "../../lib/utils";

function SectionHeader({
  eyebrow,
  title,
  description,
  action,
  align = "left",
  className,
}) {
  const centered = align === "center";

  return (
    <div
      className={cn(
        "flex flex-wrap items-end justify-between gap-4",
        centered && "flex-col items-center text-center",
        className
      )}
    >
      <div className={cn(centered && "max-w-2xl")}>
        {eyebrow && (
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-primary">
            {eyebrow}
          </p>
        )}
        {title && (
          <h2 className="mt-3 font-heading text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            {title}
          </h2>
        )}
        {description && (
          <p className="mt-3 text-base leading-7 text-muted-foreground">{description}</p>
        )}
      </div>
      {action && <div className={cn(centered && "mt-2")}>{action}</div>}
    </div>
  );
}

export { SectionHeader };
