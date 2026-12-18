import { Building2, Calculator, PackageSearch } from 'lucide-react';

const benefits = [
  { label: 'Seguimiento por código', icon: PackageSearch },
  { label: 'Cotización en línea', icon: Calculator },
  { label: 'Atención en agencia', icon: Building2 },
];

function BenefitsBar() {
  return (
    <div className="grid gap-2 rounded-2xl border border-white/10 bg-[rgba(33,37,41,0.78)] p-3 shadow-2xl backdrop-blur-md md:grid-cols-3">
      {benefits.map((benefit) => (
        <div key={benefit.label} className="flex items-center gap-4 rounded-xl px-3 py-3 transition hover:bg-white/5">
          <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-white/[0.08] ring-1 ring-white/10">
            <benefit.icon size={48} className="text-brand-green" aria-hidden="true" />
          </span>
          <span className="max-w-[150px] text-base font-black leading-tight text-white drop-shadow">{benefit.label}</span>
        </div>
      ))}
    </div>
  );
}

export default BenefitsBar;
