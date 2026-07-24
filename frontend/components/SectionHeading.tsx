interface SectionHeadingProps {
  eyebrow?: string;
  heading: string;
  supporting?: string;
  align?: "left" | "center";
  className?: string;
}

export function SectionHeading({
  eyebrow,
  heading,
  supporting,
  align = "center",
  className = "",
}: SectionHeadingProps) {
  const alignClass = align === "center" ? "mx-auto max-w-2xl text-center" : "max-w-2xl text-left";

  return (
    <div className={`${alignClass} ${className}`}>
      {eyebrow && <p className="font-body text-sm uppercase tracking-[0.2em] text-matte-gold">{eyebrow}</p>}
      <h2 className="mt-2 font-display text-3xl text-charcoal md:text-4xl">{heading}</h2>
      {supporting && <p className="mt-3 text-charcoal/70">{supporting}</p>}
    </div>
  );
}
