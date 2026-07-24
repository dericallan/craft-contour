import { formatCurrency } from "@/lib/format";
import type { Service } from "@/lib/types";

interface ServiceCardProps {
  service: Service;
}

export function ServiceCard({ service }: ServiceCardProps) {
  return (
    <div className="rounded-2xl bg-white p-6 text-left shadow-sm transition hover:shadow-md">
      <h3 className="font-display text-lg text-charcoal">{service.name}</h3>
      <p className="mt-1 font-medium text-matte-gold">{formatCurrency(service.price)}</p>
      {service.description && <p className="mt-3 text-sm text-charcoal/70">{service.description}</p>}
    </div>
  );
}
