interface ComingSoonPageProps {
  title: string;
}

export function ComingSoonPage({ title }: ComingSoonPageProps) {
  return (
    <div>
      <h1 className="mb-2 text-2xl font-semibold text-charcoal">{title}</h1>
      <p className="text-charcoal/70">Coming soon.</p>
    </div>
  );
}
