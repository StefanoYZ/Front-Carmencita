import { useEffect, useRef, useState } from 'react';
import { Building2, MapPin, Plus, Search } from 'lucide-react';
import Alert from '../components/common/Alert.jsx';
import Button from '../components/common/Button.jsx';
import Input from '../components/common/Input.jsx';
import Loader from '../components/common/Loader.jsx';
import StatusBadge from '../components/common/StatusBadge.jsx';
import { getAgencias } from '../services/agenciasService.js';
import { getApiErrorMessage } from '../services/apiClient.js';
import { createDestino, getDestinos, updateDestino } from '../services/destinosService.js';

function searchKey(value) {
  return value.trim().toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
}

function Destinos() {
  const [destinos, setDestinos] = useState([]);
  const [agencyIds, setAgencyIds] = useState(null);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('todos');
  const [selected, setSelected] = useState(null);
  const [dialogError, setDialogError] = useState('');
  const dialog = useRef(null);
  const [nombre, setNombre] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  async function loadDestinos() {
    try {
      setLoading(true);
      setError('');
      setDestinos(await getDestinos({ incluirInactivos: true }));
    } catch (loadError) {
      setError(getApiErrorMessage(loadError, 'No se pudieron cargar los lugares.'));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDestinos();
    getAgencias()
      .then((agencies) => setAgencyIds(new Set(agencies.map((agency) => Number(agency.destination_id)))))
      .catch(() => setAgencyIds(null));
  }, []);

  function openDialog(destino = null) {
    setSelected(destino);
    setNombre('');
    setDialogError('');
    setMessage('');
    dialog.current.showModal();
  }

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (selected) {
      await handleToggle(selected);
      return;
    }
    const normalized = nombre.trim();
    if (normalized.length < 2) {
      setDialogError('Escribe al menos dos caracteres.');
      return;
    }

    try {
      setSaving(true);
      setDialogError('');
      setMessage('');
      await createDestino({ nombre: normalized });
      dialog.current.close();
      setQuery('');
      setFilter('todos');
      setMessage('Lugar agregado.');
      await loadDestinos();
    } catch (saveError) {
      setDialogError(getApiErrorMessage(saveError, 'No pudimos agregar el lugar. Vuelve a intentarlo.'));
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (destino) => {
    try {
      setSaving(true);
      setDialogError('');
      setError('');
      setMessage('');
      const updated = await updateDestino(destino.id, { activo: !destino.activo });
      setDestinos((rows) => rows.map((row) => row.id === destino.id ? updated : row));
      if (destino.activo) dialog.current.close();
    } catch (updateError) {
      const showError = destino.activo ? setDialogError : setError;
      showError(getApiErrorMessage(updateError, 'No pudimos actualizar el lugar. Vuelve a intentarlo.'));
    } finally {
      setSaving(false);
    }
  };

  const key = searchKey(query);
  const visible = destinos.filter((row) =>
    (filter === 'todos' || row.activo === (filter === 'activos')) && searchKey(row.nombre).includes(key),
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="page-title">Lugares</h2>
        <Button onClick={() => openDialog()} disabled={saving || loading}>
          <Plus size={17} aria-hidden="true" /> Nuevo lugar
        </Button>
      </div>

      {error && <Alert tone="error">{error}</Alert>}
      {message && <Alert tone="success">{message}</Alert>}

      <div className="flex items-center gap-2 sm:gap-3">
        <div className="relative min-w-0 max-w-md flex-1">
          <Search size={17} aria-hidden="true" className="pointer-events-none absolute left-3 top-3.5 text-brand-gray" />
          <Input type="search" aria-label="Buscar lugar" placeholder="Buscar lugar" className="pl-10"
            value={query} onChange={(event) => setQuery(event.target.value)} />
        </div>
        <select aria-label="Estado del lugar" value={filter} onChange={(event) => setFilter(event.target.value)}
          className="h-11 rounded-xl border border-gray-200 bg-white px-2 text-sm font-semibold text-brand-black shadow-sm focus:ring-2 focus:ring-brand-lime sm:px-4">
          <option value="todos">Todos</option>
          <option value="activos">Activos</option>
          <option value="inactivos">Inactivos</option>
        </select>
      </div>

      {loading && <Loader label="Cargando lugares..." />}

      {!loading && !error && !visible.length && (
        <p role="status" className="text-sm text-brand-gray">
          {destinos.length ? 'No hay coincidencias. Prueba con otro nombre o estado.' : 'Aún no hay lugares registrados.'}
        </p>
      )}
      <ul className="grid grid-cols-2 gap-2 sm:gap-4 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
        {visible.map((row) => {
          const agency = agencyIds?.has(row.id);
          const Icon = agency ? Building2 : MapPin;
          return (
            <li key={row.id} className="flex min-w-0 flex-col justify-between gap-2 rounded-2xl border border-gray-200 bg-white p-3 pb-2 shadow-sm transition hover:border-brand-lime sm:px-4 sm:pt-4">
              <div className="flex items-center gap-2 sm:gap-3">
                <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-xl sm:h-10 sm:w-10 ${agency ? 'bg-brand-lime/30 text-brand-dark' : 'bg-brand-lime/15 text-brand-green'}`}>
                  <Icon size={19} aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <h3 className="break-words text-sm font-extrabold text-brand-black sm:text-base">{row.nombre}</h3>
                  {agencyIds && <p className="text-xs text-brand-gray">{agency ? 'Agencia' : 'Parada'}</p>}
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between">
                <StatusBadge value={row.activo ? 'ACTIVO' : 'INACTIVO'} />
                <button type="button" role="switch" aria-checked={row.activo} aria-label={`Estado de ${row.nombre}`}
                  title={`${row.activo ? 'Desactivar' : 'Activar'} ${row.nombre}`} disabled={saving}
                  onClick={() => row.activo ? openDialog(row) : handleToggle(row)}
                  className="grid h-11 w-11 place-items-center rounded-lg focus-visible:ring-2 focus-visible:ring-brand-green disabled:opacity-60">
                  <span className={`w-10 rounded-full p-0.5 transition-colors ${row.activo ? 'bg-brand-green' : 'bg-brand-gray'}`}>
                    <span className={`block h-4 w-4 rounded-full bg-white shadow-sm transition-transform ${row.activo ? 'translate-x-5' : ''}`} />
                  </span>
                </button>
              </div>
            </li>
          );
        })}
      </ul>
      <dialog ref={dialog} aria-labelledby="place-title" onCancel={(event) => { if (saving) event.preventDefault(); }}
        className="m-auto w-[min(92vw,26rem)] rounded-2xl bg-white p-6 shadow-xl backdrop:bg-brand-black/40">
        <form onSubmit={handleSubmit} className="space-y-5">
          <h3 id="place-title" className="break-words text-xl font-black text-brand-black">
            {selected ? `¿Desactivar ${selected.nombre}?` : 'Nuevo lugar'}
          </h3>
          {!selected && <Input label="Nombre del lugar" required maxLength={120} value={nombre}
            onChange={(event) => setNombre(event.target.value)} placeholder="Ej. Mollepata" />}
          {dialogError && <Alert tone="error">{dialogError}</Alert>}
          <div className="flex justify-end gap-2">
            <Button variant="secondary" disabled={saving} onClick={() => dialog.current.close()}>Cancelar</Button>
            <Button type="submit" variant={selected ? 'danger' : 'primary'} disabled={saving}>
              {saving ? 'Guardando…' : selected ? 'Desactivar' : 'Agregar'}
            </Button>
          </div>
        </form>
      </dialog>
    </div>
  );
}

export default Destinos;
