import { Leaf } from 'lucide-react';

const number = new Intl.NumberFormat('es-PE', { maximumSignificantDigits: 3 });

function quantity(value, units) {
  let index = 0;
  while (value > 0 && value < 1 && index < units.length - 1) {
    value *= 1000;
    index += 1;
  }
  return `${number.format(value)} ${units[index]}`;
}

export default function CarbonMetrics({ estimate }) {
  return (
    <section className="mt-4 rounded-xl border border-green-200 bg-green-50 p-3 text-sm text-green-950" aria-live="polite">
      <h3 className="flex items-center gap-2 font-bold">
        <Leaf className="h-4 w-4" aria-hidden="true" /> Green Software · CodeCarbon
      </h3>
      {estimate ? (
        <>
          <dl className="my-2 space-y-1 tabular-nums">
            <div className="flex flex-wrap justify-between gap-x-2">
              <dt>Energía</dt>
              <dd className="font-bold">{quantity(estimate.energy_kwh, ['kWh', 'Wh', 'mWh', 'µWh'])}</dd>
            </div>
            <div className="flex flex-wrap justify-between gap-x-2">
              <dt>Emisiones</dt>
              <dd className="font-bold">{quantity(estimate.emissions_kg_co2e, ['kg', 'g', 'mg', 'µg'])} CO₂e</dd>
            </div>
          </dl>
          <p className="text-xs">Estimación del servidor durante esta simulación. Red eléctrica: {estimate.country}. No incluye el transporte.</p>
        </>
      ) : (
        <p className="mt-2 text-xs">Medición no disponible para esta simulación.</p>
      )}
    </section>
  );
}
