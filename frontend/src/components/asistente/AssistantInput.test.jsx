import { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import AssistantInput from './AssistantInput.jsx';

function ChatInput({ field, send }) {
  const [value, setValue] = useState('');
  return <AssistantInput field={field} value={value} onChange={setValue} onSend={() => send(value)} onAction={send} />;
}

describe('Ingreso de números en CarmiBot', () => {
  it.each([
    ['remitente_dni', '01234567'],
    ['destinatario_dni', '71000001'],
    ['remitente_ruc', '20123456789'],
    ['destinatario_telefono', '923456781'],
  ])('valida %s al escribir, pegar y pulsar Enter', async (field, digits) => {
    const user = userEvent.setup();
    const send = vi.fn();
    render(<ChatInput field={field} send={send} />);
    const input = screen.getByRole('textbox');
    expect(input).toHaveAttribute('inputmode', 'numeric');
    await user.paste(`${digits}0`);
    expect(input).toHaveValue('');
    await user.type(input, `a${digits.slice(0, -1)}{Enter}`);
    expect(send).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Enviar mensaje' })).toBeDisabled();
    await user.type(input, `${digits.at(-1)}0{Enter}`);
    expect(send).toHaveBeenCalledWith(digits);
  });

  it('permite omitir el celular y rechaza números que no empiezan con 9', async () => {
    const user = userEvent.setup();
    const send = vi.fn();
    render(<ChatInput field="remitente_telefono" send={send} />);
    await user.type(screen.getByRole('textbox'), '812345678{Enter}');
    expect(send).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'Omitir' }));
    expect(send).toHaveBeenCalledWith('Omitir');
  });
});
