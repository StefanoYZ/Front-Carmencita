import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import CarbonMetrics from './CarbonMetrics.jsx';

it('muestra valores pequeños sin redondearlos a cero y distingue la falta de medición', () => {
  const { rerender } = render(
    <CarbonMetrics estimate={{ country: 'PER', energy_kwh: 2e-7, emissions_kg_co2e: 5e-8 }} />,
  );
  expect(screen.getByText('200 µWh')).toBeInTheDocument();
  expect(screen.getByText('50 µg CO₂e')).toBeInTheDocument();
  rerender(<CarbonMetrics estimate={null} />);
  expect(screen.getByText(/Medición no disponible/)).toBeInTheDocument();
  expect(screen.queryByText(/CO₂e/)).not.toBeInTheDocument();
});
