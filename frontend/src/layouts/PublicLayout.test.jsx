import { act, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import PublicLayout from './PublicLayout.jsx';

vi.mock('../components/public/PublicHeader.jsx', () => ({ default: () => <header>Cabecera pública</header> }));
vi.mock('../components/asistente/AssistantFloatingButton.jsx', () => ({ default: () => null }));

describe('pantalla de carga del camioncito', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('conserva logo, camioncito y estado accesible', () => {
    render(<MemoryRouter><PublicLayout /></MemoryRouter>);
    const loader = screen.getByRole('status', { name: 'Cargando Carmencita Express' });
    expect(loader.querySelector('.public-loader__truck')).toBeInTheDocument();
    expect(screen.getByAltText('Carmencita Express Cargo')).toBeInTheDocument();
    expect(loader).toHaveTextContent('Preparando tu ruta');
  });

  it('conserva los tiempos actuales y no bloquea la página después de cargar', () => {
    render(<MemoryRouter><PublicLayout /></MemoryRouter>);
    act(() => vi.advanceTimersByTime(750));
    expect(screen.getByRole('status')).toHaveClass('public-loader--leaving');
    act(() => vi.advanceTimersByTime(300));
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(screen.getByRole('main')).toBeInTheDocument();
  });

  it('limpia los temporizadores al abandonar la página', () => {
    const { unmount } = render(<MemoryRouter><PublicLayout /></MemoryRouter>);
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });
});
