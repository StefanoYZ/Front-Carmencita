import { useEffect, useId, useRef, useState } from 'react';
import { Send } from 'lucide-react';
import { validatePhone } from '../../utils/shipmentValidation.js';

const phone = { label: 'Celular', length: 9, alternative: 'Omitir' };
const fields = {
  remitente_dni: { label: 'DNI', length: 8, alternative: 'Usar RUC' },
  destinatario_dni: { label: 'DNI', length: 8, alternative: 'Usar nombre' },
  remitente_ruc: { label: 'RUC', length: 11, alternative: 'Usar DNI' },
  remitente_telefono: phone,
  destinatario_telefono: phone,
};

export default function AssistantInput({ field, value, onChange, onSend, onAction, disabled = false }) {
  const textareaRef = useRef(null);
  const wasDisabledRef = useRef(disabled);
  const hintId = useId();
  const [pasteError, setPasteError] = useState('');
  const rule = fields[field];
  const alternative = rule?.alternative ?? (['nombre_sin_dni', 'razon_social'].includes(field) ? 'Usar DNI' : null);
  const phoneError = rule === phone && value
    ? (!value.startsWith('9') ? 'El celular debe comenzar con 9.' : value.length === 9 && validatePhone(value))
    : '';
  const dimensions = field === 'dimensiones';
  const measures = value.split('x');
  const valid = dimensions
    ? measures.length === 3 && measures.every((n) => /^\d+(?:\.\d+)?$/.test(n) && Number.isFinite(Number(n)) && Number(n) > 0)
    : rule ? /^\d+$/.test(value) && value.length === rule.length && !phoneError && !pasteError : Boolean(value.trim());

  useEffect(() => {
    if (!value && textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      setPasteError('');
    }
  }, [value]);

  useEffect(() => {
    if (wasDisabledRef.current && !disabled) {
      textareaRef.current?.focus();
    }
    wasDisabledRef.current = disabled;
  }, [disabled]);

  // Enfoca al montar el input (al abrir el chat).
  useEffect(() => {
    textareaRef.current?.focus();
  }, []);

  const handleKeyDown = (event) => {
    if (event.key === 'Enter' && (rule || !event.shiftKey)) {
      event.preventDefault();
      if (!disabled && valid) {
        onSend();
      }
    }
  };

  return (
    <div className="border-t border-[#E4ECE2] px-3 py-2">
      {alternative && (
        <div className="mb-1 flex flex-wrap items-center gap-x-3 text-xs font-bold text-brand-dark">
          {rule && <span id={hintId} className="mr-auto">{rule.label}: {value.length}/{rule.length}</span>}
          {[alternative, 'Cancelar'].map((action) => (
            <button key={action} type="button" disabled={disabled} className="min-h-8 underline"
              onClick={() => { setPasteError(''); onAction(action); }}>
              {action}
            </button>
          ))}
        </div>
      )}
      {rule && (pasteError || phoneError) && (
        <p role="alert" className="mb-1 text-xs font-semibold text-brand-dark">{pasteError || phoneError}</p>
      )}
      <div className="flex items-end gap-2">
      {dimensions ? (
        <div className="grid min-w-0 flex-1 grid-cols-3 gap-1">
          {['Largo', 'Ancho', 'Alto'].map((label, i) => (
            <label key={label} className="text-xs font-bold text-brand-dark">
              {label} (cm)
              <input
                ref={i === 0 ? textareaRef : undefined}
                className="mt-1 w-full rounded-md border border-brand-green p-2 text-sm focus:ring-2 focus:ring-brand-lime"
                inputMode="decimal"
                disabled={disabled}
                value={measures[i] || ''}
                onKeyDown={handleKeyDown}
                onChange={(event) => {
                  const next = event.target.value.replace(',', '.');
                  if (!/^\d*\.?\d*$/.test(next)) return;
                  onChange([0, 1, 2].map((j) => j === i ? next : measures[j] || '').join('x'));
                }}
              />
            </label>
          ))}
          <button type="button" disabled={disabled} className="col-span-3 text-left text-xs font-bold text-brand-dark underline" onClick={() => onAction('Cancelar')}>Cancelar</button>
        </div>
      ) : <textarea
        ref={textareaRef}
        rows={1}
        value={value}
        inputMode={rule ? 'numeric' : 'text'}
        maxLength={rule?.length}
        aria-describedby={rule ? hintId : undefined}
        onPaste={(event) => {
          if (!rule) return;
          event.preventDefault();
          const input = event.currentTarget;
          const digits = event.clipboardData.getData('text').trim();
          const next = value.slice(0, input.selectionStart) + digits + value.slice(input.selectionEnd);
          if (!/^\d+$/.test(digits) || next.length > rule.length) {
            setPasteError(`Pega solo los ${rule.length} dígitos del ${rule.label}.`);
            return;
          }
          setPasteError('');
          onChange(next);
        }}
        onChange={(e) => {
          setPasteError('');
          onChange(rule ? e.target.value.replace(/\D/g, '').slice(0, rule.length) : e.target.value);
          // Auto-resize
          e.target.style.height = 'auto';
          e.target.style.height = `${Math.min(e.target.scrollHeight, 100)}px`;
        }}
        onKeyDown={handleKeyDown}
        disabled={disabled}
        aria-label="Escribe tu mensaje para CarmiBot"
        placeholder={rule === phone ? '9 dígitos, empieza con 9' : rule ? `${rule.length} dígitos` : 'Escribe un mensaje'}
        className="min-w-0 flex-1 resize-none overflow-y-auto rounded-lg border border-[#A3CF84] bg-white px-3 py-2 text-sm font-semibold text-[#212529] outline-none transition placeholder:text-[#6C757D]/60 focus:border-[#28A745] focus:ring-2 focus:ring-[#A3CF84] disabled:cursor-not-allowed disabled:opacity-60"
        style={{ maxHeight: '100px', minHeight: '38px' }}
      />}
      <button
        type="button"
        onClick={onSend}
        disabled={disabled || !valid}
        aria-label="Enviar mensaje"
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#3C5940] text-white transition hover:bg-[#28A745] disabled:cursor-not-allowed disabled:opacity-50"
      >
        <Send size={15} aria-hidden="true" />
      </button>
      </div>
    </div>
  );
}
