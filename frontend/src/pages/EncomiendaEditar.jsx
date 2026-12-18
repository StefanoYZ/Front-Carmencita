import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Alert from '../components/common/Alert.jsx';
import Button from '../components/common/Button.jsx';
import Card from '../components/common/Card.jsx';
import Loader from '../components/common/Loader.jsx';
import EncomiendaForm from '../components/encomiendas/EncomiendaForm.jsx';
import { getApiErrorMessage } from '../services/apiClient.js';
import { getEncomiendaById, updateEncomienda } from '../services/encomiendasService.js';
import { getAgencyShipment } from '../services/agenciasService.js';
import {
  buildEncomiendaPayload,
  isEnvelopeContent,
  normalizeEncomiendaForForm,
  sanitizeEncomiendaField,
  validateEncomiendaForm,
  validateEncomiendaFormFields,
} from '../utils/encomiendas.js';
import { formatShipmentCode } from '../utils/formatShipmentCode.js';
import { isShipmentNumericField, validateShipmentNumericField } from '../utils/shipmentValidation.js';

function EncomiendaEditar() {
  const { id, agencyId } = useParams();
  const listPath = agencyId ? `/admin/agencias/${agencyId}/encomiendas` : '/admin/encomiendas';
  const navigate = useNavigate();
  const [form, setForm] = useState(null);
  const [encomienda, setEncomienda] = useState(null);
  const [loading, setLoading] = useState('detalle');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  useEffect(() => {
    async function loadEncomienda() {
      try {
        setLoading('detalle');
        setError('');
        const data = agencyId ? await getAgencyShipment(agencyId, id) : await getEncomiendaById(id);
        setEncomienda(data);
        setForm(normalizeEncomiendaForForm(data));
      } catch (loadError) {
        setError(getApiErrorMessage(loadError, 'No se pudo cargar la encomienda.'));
      } finally {
        setLoading('');
      }
    }

    loadEncomienda();
  }, [id, agencyId]);

  const updateField = (event) => {
    const { name, value } = event.target;
    setForm((current) => {
      const next = { ...current, [name]: sanitizeEncomiendaField(name, value, current) };
      if (name.endsWith('_tipo_documento') && value === 'DNI') {
        const prefix = name.replace('_tipo_documento', '');
        const documentField = `${prefix}_numero_documento`;
        next[documentField] = sanitizeEncomiendaField(documentField, next[documentField], next);
      }
      return next;
    });
    setFieldErrors((current) => {
      const next = { ...current };
      // Valida el limite logico EN VIVO: el error de peso/dimension aparece al escribir.
      if (isShipmentNumericField(name)) {
        const error = validateShipmentNumericField(name, sanitizeEncomiendaField(name, value, current), {
          isEnvelope: isEnvelopeContent(form.tipo_contenido),
        });
        if (error) next[name] = error; else delete next[name];
      } else {
        delete next[name];
      }
      return next;
    });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const validationFields = validateEncomiendaFormFields(form, { includeEstado: true });
    const validationErrors = validateEncomiendaForm(form, { includeEstado: true });
    if (validationErrors.length > 0) {
      setFieldErrors(validationFields);
      setError(validationErrors.join(' '));
      return;
    }

    try {
      setLoading('guardar');
      setError('');
      setFieldErrors({});
      setMessage('');
      const updated = await updateEncomienda(id, buildEncomiendaPayload(form));
      setEncomienda(updated);
      setForm(normalizeEncomiendaForForm(updated));
      setMessage('Cambios guardados.');
    } catch (updateError) {
      setError(getApiErrorMessage(updateError, 'No pudimos guardar los cambios. Revisa los datos del envío.'));
    } finally {
      setLoading('');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="page-title">Editar encomienda</h2>
          <p className="page-subtitle">Puedes corregir los datos del envío. El código es permanente.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to={`${listPath}/${id}`}><Button variant="secondary">Ver detalle</Button></Link>
          <Button variant="ghost" onClick={() => navigate(listPath)}>Volver al listado</Button>
        </div>
      </div>

      {error && <Alert tone="error">{error}</Alert>}
      {message && <Alert tone="success">{message}</Alert>}
      {loading === 'detalle' && <Loader label="Cargando encomienda..." />}

      {form && (
        <Card>
          <EncomiendaForm
            form={form}
            errors={fieldErrors}
            onChange={updateField}
            onSubmit={handleSubmit}
            loading={loading === 'guardar'}
            mode="edit"
            codigoEncomienda={formatShipmentCode(encomienda?.codigo_encomienda)}
          />
        </Card>
      )}
    </div>
  );
}

export default EncomiendaEditar;
