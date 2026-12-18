import { Clock3, MapPin, Package, Truck } from 'lucide-react';
import DeliveredIcon from '../common/DeliveredIcon.jsx';

const steps = [
  { key: 'recepcionado', label: 'Recibido', Icon: Package },
  { key: 'transito', label: 'En tránsito', Icon: Truck },
  { key: 'destino', label: 'En destino', Icon: MapPin },
  { key: 'entregado', label: 'Entregado', Icon: DeliveredIcon },
];

const statusIndex = {
  REGISTRADA: 0,
  COTIZADA: 0,
  PAGO_CONFIRMADO: 0,
  BOLETA_EMITIDA: 0,
  EN_TRANSITO: 1,
  EN_DESTINO: 2,
  ENTREGADA: 3,
};

function TrackingProgress({ estado }) {
  const normalized = String(estado || '').toUpperCase();

  if (normalized === 'PRE_REGISTRADA') {
    return (
      <div className="flex items-center gap-4 rounded-lg border border-amber-300 bg-amber-50 p-4 text-amber-900">
        <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-amber-100">
          <Clock3 className="h-7 w-7" />
        </span>
        <div>
          <p className="font-black">Pendiente de pago</p>
          <p className="mt-1 text-sm font-semibold">Completa el pago para registrar la encomienda.</p>
        </div>
      </div>
    );
  }

  if (normalized === 'ANULADA') {
    return (
      <div className="rounded-md border border-[#3C5940]/40 bg-white p-4 text-sm font-semibold text-[#212529]">
        Esta encomienda fue anulada.
      </div>
    );
  }

  const activeIndex = Object.prototype.hasOwnProperty.call(statusIndex, normalized) ? statusIndex[normalized] : -1;

  return (
    <div className="relative mx-auto grid max-w-3xl grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-4">
      <div className="absolute left-[12%] right-[12%] top-8 hidden h-1 bg-[#28A745]/55 sm:block" />
      {steps.map((step, index) => {
        const completed = activeIndex >= index;
        return (
          <div key={step.key} aria-current={index === activeIndex ? 'step' : undefined} className="relative z-10 flex flex-col items-center text-center">
            <span className={`flex h-14 w-14 items-center justify-center rounded-full border-[3px] sm:h-16 sm:w-16 ${completed ? 'border-[#28A745] bg-[#28A745]' : 'border-[#28A745]/35 bg-white'}`}>
              <step.Icon aria-hidden="true" className={`h-7 w-7 sm:h-8 sm:w-8 ${completed ? 'text-white' : 'text-brand-green'}`} />
            </span>
            <span className="mt-2 text-[11px] font-black leading-tight text-[#212529] sm:text-xs">{step.label}</span>
          </div>
        );
      })}
    </div>
  );
}

export default TrackingProgress;
