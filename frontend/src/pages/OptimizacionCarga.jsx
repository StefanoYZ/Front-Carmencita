import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Box,
  ChevronLeft,
  ChevronRight,
  Boxes,
  ClipboardList,
  Layers,
  Clock,
  Flag,
  Maximize2,
  PackageCheck,
  PackageOpen,
  RefreshCw,
  Truck,
  X,
} from 'lucide-react';
import PackingScene3D from '../components/optimization-poc/PackingScene3D.jsx';
import MetricCard from '../components/optimization-poc/MetricCard.jsx';
import { getApiErrorMessage } from '../services/apiClient.js';
import { finalizarCargaServicio } from '../services/measurementLogsService.js';
import { iniciarOrdenCarga, siguienteSimulado } from '../services/cargaLogsService.js';
import { optimizationPocService } from '../services/optimizationPocService.js';

const STATUS_LABELS = {
  IDLE: 'Sin ordenar',
  ORDERING: 'Ordenando',
  ORDERED: 'Listo para cargar',
  LOADING: 'Carga en progreso',
  COMPLETED: 'Finalizado',
  ERROR: 'Error',
};

const VIEW_MODES = [
  { id: 'isometric', label: 'Isométrica' },
  { id: 'side', label: 'Lateral' },
  { id: 'front', label: 'Puerta' },
];

function formatDimensions(item) {
  if (item.requires_packing === false) return 'No aplica (sobre)';
  const length = item.largo_cm ?? item.depth;
  const width = item.ancho_cm ?? item.width;
  const height = item.alto_cm ?? item.height;
  return `${length} x ${width} x ${height} cm`;
}

export default function OptimizacionCarga() {
  const [scenario, setScenario] = useState(null);
  const [selectedTruckId, setSelectedTruckId] = useState('CAMION_A');
  const [viewMode, setViewMode] = useState('isometric');
  const [status, setStatus] = useState('IDLE');
  const [simulation, setSimulation] = useState(null);
  const [placementCursor, setPlacementCursor] = useState(0);
  const [isSceneExpanded, setIsSceneExpanded] = useState(false);
  const [handoffPrompt, setHandoffPrompt] = useState(null);
  const [closedLoadingLogs, setClosedLoadingLogs] = useState(false);
  const [ordenCargaId, setOrdenCargaId] = useState(null);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [showPlan, setShowPlan] = useState(false);
  const listRef = useRef(null);

  useEffect(() => {
    let mounted = true;
    optimizationPocService
      .getScenario()
      .then((data) => {
        if (mounted) setScenario(data);
      })
      .catch((loadError) => {
        if (!mounted) return;
        setError(getApiErrorMessage(loadError, 'No pudimos cargar los camiones y las encomiendas. Actualiza la página.'));
        setStatus('ERROR');
      });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!isSceneExpanded) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setIsSceneExpanded(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isSceneExpanded]);

  const selectedTruck = useMemo(
    () => scenario?.trucks?.find((truck) => truck.id === selectedTruckId) || scenario?.trucks?.[0],
    [scenario, selectedTruckId],
  );

  const orderedPlacements = useMemo(
    () => [...(simulation?.placements || [])].sort((a, b) => a.loading_sequence - b.loading_sequence),
    [simulation],
  );
  const documentPackages = useMemo(
    () => (simulation?.ordered_packages || []).filter((item) => item.requires_packing === false),
    [simulation],
  );
  const workflowTotal = orderedPlacements.length + documentPackages.length;
  const workflowEndCursor = workflowTotal + (documentPackages.length ? 1 : 0);

  const renderedPlacements = useMemo(
    () => orderedPlacements.slice(0, Math.min(placementCursor, orderedPlacements.length)),
    [orderedPlacements, placementCursor],
  );

  const currentPlacement = placementCursor >= 1 && placementCursor <= orderedPlacements.length
    ? orderedPlacements[placementCursor - 1]
    : null;
  const currentDocumentIndex = placementCursor - orderedPlacements.length - 1;
  const currentDocument = currentDocumentIndex >= 0 && currentDocumentIndex < documentPackages.length
    ? documentPackages[currentDocumentIndex]
    : null;
  const isDocumentReview = Boolean(
    simulation
      && documentPackages.length
      && placementCursor >= orderedPlacements.length,
  );
  const canReviewDocuments = isDocumentReview && !handoffPrompt;
  const documentReviewComplete = Boolean(
    documentPackages.length && placementCursor > workflowTotal,
  );
  const nextStepDisabled = Boolean(
    !simulation
      || placementCursor >= workflowEndCursor
      || (handoffPrompt && placementCursor >= orderedPlacements.length),
  );
  const pendingCount = Math.max(workflowTotal - Math.min(placementCursor, workflowTotal), 0);
  const canShowHandoffPrompt = Boolean(
    handoffPrompt
      && simulation
      && orderedPlacements.length
      && placementCursor >= orderedPlacements.length
      && status !== 'ORDERING',
  );
  const visiblePackages = useMemo(() => {
    const packages = simulation ? simulation.ordered_packages : scenario?.packages || [];
    if (!simulation) return packages;
    const packageByCode = new Map(packages.map((item) => [item.codigo, item]));
    const placed = new Set(orderedPlacements.map((item) => item.codigo));
    const unplaced = packages.filter((item) => item.requires_packing !== false && !placed.has(item.codigo));
    const sequence = orderedPlacements
      .map((item) => packageByCode.get(item.codigo))
      .filter(Boolean);
    const pending = [...sequence, ...documentPackages].slice(Math.max(0, placementCursor - 1));
    return [...pending, ...unplaced];
  }, [documentPackages, orderedPlacements, placementCursor, scenario?.packages, simulation]);

  useEffect(() => {
    listRef.current.scrollTop = 0;
  }, [placementCursor, search, simulation]);

  const resetSimulation = () => {
    setViewMode('isometric');
    setShowPlan(false);
    setSearch('');
    setSimulation(null);
    setPlacementCursor(0);
    setStatus('IDLE');
    setHandoffPrompt(null);
    setClosedLoadingLogs(false);
    setOrdenCargaId(null);
    setError('');
  };

  const getSecondaryTruck = (fromTruckId) => {
    if (!scenario?.trucks?.length) return null;
    return scenario.trucks.find((truck) => truck.id !== fromTruckId && truck.id === 'CAMION_B')
      || scenario.trucks.find((truck) => truck.id !== fromTruckId)
      || null;
  };

  const showHandoffPromptIfNeeded = (result, fromTruckId) => {
    const unplacedPackages = result?.unplaced_packages || [];
    if (!unplacedPackages.length || fromTruckId === 'CAMION_B') {
      setHandoffPrompt(null);
      return false;
    }

    const targetTruck = getSecondaryTruck(fromTruckId);
    if (!targetTruck) {
      setHandoffPrompt(null);
      return false;
    }

    setHandoffPrompt({
      fromTruckId,
      targetTruckId: targetTruck.id,
      targetTruckName: targetTruck.nombre.replace('Camion', 'Camión'),
      count: unplacedPackages.length,
      codes: unplacedPackages.map((item) => item.codigo),
    });
    return true;
  };

  const runSimulation = async () => {
    if (!selectedTruckId || status === 'ORDERING') return;
    const packageCodes = (scenario?.packages || []).map((item) => item.codigo);
    if (!packageCodes.length) {
      setError('Hoy no hay encomiendas para ordenar.');
      return;
    }
    setStatus('ORDERING');
    setShowPlan(false);
    setSearch('');
    setError('');
    setPlacementCursor(0);

    try {
      const payload = {
        truck_id: selectedTruckId,
        package_codes: packageCodes,
        allow_rotation: true,
      };
      const result = await optimizationPocService.runWorstFit(payload);
      if (!result?.placements?.length) {
        setSimulation(result);
        setPlacementCursor(0);
        showHandoffPromptIfNeeded(result, selectedTruckId);
        const packableCount = (result?.ordered_packages || []).filter(
          (item) => item.requires_packing !== false,
        ).length;
        if (packableCount === 0 && result?.ordered_packages?.length) {
          setPlacementCursor(1);
          setStatus('LOADING');
          setError('');
          return;
        }
        setError('Ningún paquete tiene una ubicación en este camión. Revisa las medidas y el peso.');
        setStatus('ERROR');
        return;
      }
      setSimulation(result);
      setClosedLoadingLogs(false);
      setPlacementCursor(1);
      setStatus('ORDERED');
      showHandoffPromptIfNeeded(result, selectedTruckId);

      const sortedIds = [...(result.placements || [])]
        .sort((a, b) => a.loading_sequence - b.loading_sequence)
        .map((p) => p.package_id)
        .filter(Boolean);
      if (sortedIds.length) {
        iniciarOrdenCarga({ encomienda_ids: sortedIds, modo_prueba: true })
          .then((logs) => setOrdenCargaId(logs[0]?.orden_carga_id || null))
          .catch(() => {});
      }
    } catch (runError) {
      setError(getApiErrorMessage(runError, 'No pudimos calcular el plan de carga. Vuelve a intentarlo.'));
      setStatus('ERROR');
    }
  };

  const runHandoffSimulation = async () => {
    if (!handoffPrompt?.codes?.length || status === 'ORDERING') return;
    const pendingDocuments = (simulation?.ordered_packages || []).filter(
      (item) => item.requires_packing === false,
    );
    setStatus('ORDERING');
    setError('');
    setPlacementCursor(0);

    try {
      const payload = {
        truck_id: handoffPrompt.targetTruckId,
        package_limit: handoffPrompt.codes.length,
        package_codes: handoffPrompt.codes,
        allow_rotation: true,
      };
      const result = await optimizationPocService.runWorstFit(payload);
      const mergedResult = {
        ...result,
        input_count: result.input_count + pendingDocuments.length,
        ordered_packages: [...(result.ordered_packages || []), ...pendingDocuments],
      };
      setSelectedTruckId(handoffPrompt.targetTruckId);
      setSimulation(mergedResult);
      setClosedLoadingLogs(false);
      setPlacementCursor(mergedResult?.placements?.length ? 1 : pendingDocuments.length ? 1 : 0);
      setStatus(mergedResult?.placements?.length || pendingDocuments.length ? 'ORDERED' : 'ERROR');
      setHandoffPrompt(null);

      if (!mergedResult?.placements?.length && !pendingDocuments.length) {
        setError('Los paquetes restantes tampoco caben en el camión B.');
        return;
      }

      showHandoffPromptIfNeeded(mergedResult, handoffPrompt.targetTruckId);
    } catch (runError) {
      setError(getApiErrorMessage(runError, 'No pudimos calcular el plan de carga del camión B.'));
      setStatus('ERROR');
    }
  };

  const handleTruckChange = (event) => {
    setSelectedTruckId(event.target.value);
    resetSimulation();
  };

  const goToPreviousPlacement = () => {
    if (!simulation) return;
    setShowPlan(false);
    setPlacementCursor((current) => Math.max(1, current - 1));
    setStatus('LOADING');
  };

  const goToNextPlacement = () => {
    if (!simulation) return;
    if (handoffPrompt && placementCursor >= orderedPlacements.length) return;
    setShowPlan(false);
    if (handoffPrompt && placementCursor + 1 >= orderedPlacements.length) setIsSceneExpanded(false);

    if (ordenCargaId && currentPlacement) {
      siguienteSimulado(ordenCargaId, currentPlacement.package_id).catch(() => {});
    }

    setPlacementCursor((current) => {
      const next = Math.min(workflowEndCursor, current + 1);
      if (next >= workflowEndCursor) {
        setStatus('COMPLETED');
        closeLoadingLogs();
      } else {
        setStatus('LOADING');
      }
      return next;
    });
  };

  const closeLoadingLogs = async () => {
    if (!simulation || closedLoadingLogs) return;
    setClosedLoadingLogs(true);
    const shipmentIds = (simulation.ordered_packages || []).map((item) => item.id).filter(Boolean);
    await Promise.allSettled(
      shipmentIds.map((encomienda_id) => finalizarCargaServicio({ encomienda_id })),
    );
  };

  const busy = status === 'ORDERING';
  const planToggle = orderedPlacements.length > renderedPlacements.length && (
    <button type="button" aria-pressed={showPlan} onClick={() => setShowPlan(!showPlan)}
      className="rounded-lg border border-brand-lime bg-brand-lime/15 px-3 py-2 text-xs font-bold text-brand-dark hover:bg-brand-lime/30">
      {showPlan ? 'Volver al paso actual' : 'Ver plan completo'}
    </button>
  );
  const filteredPackages = visiblePackages.filter((item) =>
    `${item.codigo} ${item.destino}`.toLowerCase().includes(search.trim().toLowerCase()));
  const views = VIEW_MODES.map((mode) => (
    <button key={mode.id} type="button" aria-pressed={viewMode === mode.id}
      className={`min-h-10 rounded-lg px-1.5 text-xs font-bold transition sm:px-2.5 ${
        viewMode === mode.id ? 'bg-[#28A745] text-white shadow-sm' : 'text-[#3C5940] hover:bg-white'
      }`}
      onClick={() => setViewMode(mode.id)}>
      {mode.label}
    </button>
  ));

  return (
    <div className="space-y-4 text-slate-900">
      <header className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 text-sm font-bold">
            <Truck size={20} className="text-brand-dark" />
            <select aria-label="Camión" className="min-h-11 bg-white" value={selectedTruckId} onChange={handleTruckChange} disabled={busy}>
              {scenario?.trucks?.map((truck) => <option key={truck.id} value={truck.id}>{truck.nombre.replace('Camion', 'Camión')}</option>)}
            </select>
          </label>
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton icon={RefreshCw} label="Restablecer" onClick={resetSimulation} disabled={busy} />
          <ActionButton icon={Boxes} label={busy ? 'Ordenando…' : 'Ordenar'} onClick={runSimulation} primary disabled={busy || !scenario?.packages?.length} />
        </div>
      </header>
      {error && <div role="alert" className="rounded-xl border border-red-300 bg-red-50 p-4 text-sm font-bold text-red-700">{error}</div>}
      <div className="grid gap-5 lg:grid-cols-[300px_minmax(0,1fr)] xl:grid-cols-[minmax(300px,24%)_minmax(0,1fr)_minmax(300px,21%)]">
        <section className="order-3 flex min-w-0 flex-col rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:order-first">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 text-lg font-bold">
              <PackageOpen size={20} className="text-brand-green" />
              {simulation ? 'Lista de carga' : 'Encomiendas'} ({filteredPackages.length})
            </h2>
            <input type="search" aria-label="Buscar envío" placeholder="Buscar código o destino" value={search}
              onChange={(event) => setSearch(event.target.value)}
              className="min-h-11 w-full rounded-lg border border-slate-300 px-3 text-sm" />
          </div>

          <div ref={listRef} className="mt-3 max-h-96 space-y-2 overflow-y-auto overscroll-contain pr-2 lg:max-h-[520px]">
            {!filteredPackages.length && <p className="p-3 text-sm text-slate-600">{search ? 'Sin coincidencias.' : 'No hay envíos en la lista.'}</p>}
            {filteredPackages.map((item) => {
              const placement = orderedPlacements.find((placed) => placed.package_id === item.id);
              const step = placement?.loading_sequence ?? (item.requires_packing === false && simulation
                ? orderedPlacements.length + documentPackages.indexOf(item) + 1 : null);
              const expected = currentPlacement?.codigo === item.codigo || currentDocument?.codigo === item.codigo;
              return (
                <div
                  key={item.codigo}
                  aria-current={expected ? 'step' : undefined}
                  className={`rounded-xl border p-3 text-sm transition lg:min-h-[110px] ${
                    expected ? 'border-amber-400 bg-amber-50' : 'border-slate-200 bg-white'
                  }`}
                >
                  <div className="flex flex-wrap items-center gap-2">
                    {step && <span className="font-bold text-slate-500">#{step}</span>}
                    <b>{item.codigo}</b>
                    {expected && <strong className="ml-auto text-xs text-amber-900">Actual</strong>}
                    {simulation && !step && <strong className="text-xs text-red-700">Sin ubicación</strong>}
                  </div>
                  <p className="mt-1 text-xs font-bold text-slate-700">{item.destino} · Entrega {item.orden_entrega}</p>
                  <p className="mt-1 text-xs text-slate-600">
                    {item.requires_packing === false ? 'Sobre' : `${item.tipo_contenido || 'Paquete'} · Fragilidad ${item.fragilidad?.toLowerCase()}`}
                  </p>
                  <p className="text-xs text-slate-600">{formatDimensions(item)} · {item.peso_kg} kg</p>
                </div>
              );
            })}
          </div>
        </section>

        <section className="order-1 flex min-w-0 flex-col rounded-2xl border border-slate-200 bg-white p-3 shadow-sm sm:p-4 xl:order-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-lg font-black">
              <Box className="h-5 w-5 text-[#28A745]" />
              Plan de carga
            </h2>
            {planToggle}
            <div className="flex w-fit rounded-xl bg-slate-100 p-1">{views}</div>
          </div>
          <div className="relative mt-4">
            {isSceneExpanded ? (
              <div className="flex h-[520px] items-center justify-center rounded-lg border border-[#d9e7d4] bg-[#F8F9FA] text-sm font-bold text-[#6C757D]">
                Vista 3D ampliada
              </div>
            ) : (
              <PackingScene3D
                truck={selectedTruck}
                placements={showPlan ? orderedPlacements : renderedPlacements}
                expectedCode={currentPlacement?.codigo}
                viewMode={viewMode}
              />
            )}
            <button
              type="button"
              className="absolute right-4 top-4 z-10 flex h-10 w-10 items-center justify-center rounded-md border border-[#d9e7d4] bg-white/95 text-[#3C5940] shadow-sm transition hover:border-[#28A745] hover:text-[#28A745]"
              onClick={() => setIsSceneExpanded(true)}
              aria-label="Ampliar vista 3D"
              title="Ampliar vista 3D"
            >
              <Maximize2 className="h-5 w-5" />
            </button>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-3 pl-12 text-xs font-semibold text-slate-600">
            <span className="flex items-center gap-1.5"><i className="h-3 w-3 rounded-sm bg-amber-400" />Actual</span>
            <span className="flex items-center gap-1.5"><i className="h-3 w-4 rounded-sm bg-[linear-gradient(90deg,#268b84_33%,#8980dc_33%_66%,#de636d_66%)]" />{showPlan ? 'Resto del plan' : 'Anteriores'}</span>
            <span className="hidden sm:ml-auto sm:block">Arrastra para girar · Toca una caja para ver detalles</span>
          </div>
        </section>

        <aside className="order-2 grid min-w-0 content-start gap-4 md:grid-cols-2 lg:col-span-2 xl:order-3 xl:col-span-1 xl:grid-cols-1">
          <ProgressPanel
            truck={selectedTruck}
            total={workflowTotal}
            currentPlacement={currentPlacement}
            currentDocument={currentDocument}
            isDocumentReview={canReviewDocuments}
            documentReviewComplete={documentReviewComplete}
            pendingCount={pendingCount}
            simulation={simulation}
            placementCursor={placementCursor}
            workflowEndCursor={workflowEndCursor}
            nextStepDisabled={nextStepDisabled}
            handoffPrompt={handoffPrompt}
            canShowHandoffPrompt={canShowHandoffPrompt}
            onPrevious={goToPreviousPlacement}
            onNext={goToNextPlacement}
            onOpenHandoff={() => setStatus('COMPLETED')}
          />

          <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between text-sm font-bold">
              <span>Capacidad del camión</span>
              <span className="text-brand-dark">Worst Fit</span>
            </div>
            <Capacity label="Peso" value={simulation?.metrics?.total_weight_kg} limit={selectedTruck?.capacidad_peso_kg} unit="kg" />
            <Capacity label="Volumen" value={simulation?.metrics?.utilization_percent} limit={100} unit="%" />
            <ActionButton icon={Flag} label="Finalizar" onClick={() => {
              setStatus('COMPLETED');
              closeLoadingLogs();
            }} disabled={!simulation || busy || status === 'COMPLETED'} />
          </section>
        </aside>
          {simulation && <section className="order-4 col-span-full min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <h2 className="mb-4 flex items-center gap-2 text-lg font-black">
              <Flag className="h-5 w-5 text-[#28A745]" />
              Métricas del plan
            </h2>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <MetricCard icon={Clock} label="Ejecución" value={`${simulation?.metrics?.execution_ms || 0} ms`} />
              <MetricCard icon={PackageCheck} label="Colocados" value={`${Math.min(placementCursor, orderedPlacements.length)} / ${simulation?.metrics?.placed_count || 0}`} />
              <MetricCard icon={AlertTriangle} label="Sin ubicación" value={simulation?.metrics?.unplaced_count || 0} />
              <MetricCard icon={Layers} label="Cruces o desbordes" value={(simulation?.metrics?.overlap_violations || 0) + (simulation?.metrics?.boundary_violations || 0)} />
            </div>
          </section>}
      </div>

      {canShowHandoffPrompt && (
        <HandoffPromptModal
          prompt={handoffPrompt}
          status={status}
          onCancel={() => setHandoffPrompt(null)}
          onConfirm={runHandoffSimulation}
        />
      )}

      {isSceneExpanded && (
        <div role="dialog" aria-label="Vista ampliada" className="fixed inset-0 z-50 !mt-0 bg-[#212529]/90 sm:p-4">
          <div className="mx-auto flex h-full max-w-screen-2xl flex-col rounded-xl bg-white p-2 shadow-2xl sm:p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E4ECE2] pb-2">
              <div className="hidden md:block">
                <p className="text-xs font-black uppercase text-[#28A745]">Vista ampliada</p>
                <h2 className="text-xl font-black text-[#212529]">Plan de carga</h2>
              </div>
              {planToggle}
              <div className="flex flex-wrap items-center justify-between gap-1">
                <div className="flex flex-wrap rounded-xl bg-slate-100 p-1">{views}</div>
                <button
                  type="button"
                  className="flex h-10 w-10 items-center justify-center rounded-md border border-[#d9e7d4] bg-white text-[#3C5940] transition hover:border-red-300 hover:text-red-600"
                  onClick={() => setIsSceneExpanded(false)}
                  aria-label="Cerrar vista ampliada"
                  title="Cerrar"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            <div className="min-h-0 flex-1 py-4">
              <PackingScene3D
                truck={selectedTruck}
                placements={showPlan ? orderedPlacements : renderedPlacements}
                expectedCode={currentPlacement?.codigo}
                viewMode={viewMode}
                className="h-full"
                expanded
              />
            </div>

            <div className="grid grid-cols-2 gap-2 border-t border-[#E4ECE2] pt-2 md:grid-cols-[1fr_auto_1fr] md:items-center">
              <StepButton label="Anterior" icon={ChevronLeft} onClick={goToPreviousPlacement} disabled={!simulation || placementCursor <= 1} />
              <div className="order-first col-span-2 rounded-lg bg-[#E4ECE2] px-4 py-3 text-center text-sm font-black text-[#3C5940] md:order-none md:col-span-1">
                {currentPlacement?.codigo || currentDocument?.codigo || STATUS_LABELS[status]} · {Math.min(placementCursor, workflowTotal)} / {workflowTotal}
                {currentPlacement && <p className="text-xs font-semibold">{currentPlacement.destination} · {currentPlacement.peso_kg} kg · <LocationHint item={currentPlacement} truck={selectedTruck} /></p>}
              </div>
              <StepButton label="Siguiente" icon={ChevronRight} onClick={goToNextPlacement} disabled={nextStepDisabled} primary />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function HandoffPromptModal({ prompt, status, onCancel, onConfirm }) {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#212529]/55 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-xl border border-[#A3CF84] bg-white p-5 shadow-2xl">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#E4ECE2] text-[#28A745]">
            <Truck className="h-6 w-6" />
          </div>
          <div>
            <h3 className="text-lg font-black text-brand-black">¿Usar otro camión?</h3>
            <p className="mt-2 text-sm font-semibold text-[#6C757D]">
              {prompt.count === 1 ? 'Queda un paquete sin ubicar.' : `Quedan ${prompt.count} paquetes sin ubicar.`} Puedes calcular un plan de carga para {prompt.targetTruckName}.
            </p>
          </div>
        </div>

        <div className="mt-4 rounded-lg bg-[#F8F9FA] p-3 text-xs font-bold text-[#3C5940]">
          Paquetes restantes: {prompt.codes.join(', ')}
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <button
            type="button"
            className="min-h-11 rounded-md border border-[#A3CF84] bg-white px-4 text-sm font-black text-[#3C5940]"
            onClick={onCancel}
            disabled={status === 'ORDERING'}
          >
            Mantener resultado
          </button>
          <button
            type="button"
            className="min-h-11 rounded-md bg-[#28A745] px-4 text-sm font-black text-white shadow-[0_12px_24px_rgba(40,167,69,0.22)] disabled:opacity-60"
            onClick={onConfirm}
            disabled={status === 'ORDERING'}
          >
            {status === 'ORDERING' ? 'Ordenando…' : `Pasar a ${prompt.targetTruckName}`}
          </button>
        </div>
      </div>
    </div>
  );
}

function LocationHint({ item, truck }) {
  const centerX = (item.x + item.width / 2) / truck.ancho_cm;
  const centerZ = (item.z + item.depth / 2) / truck.largo_cm;
  return [
    centerX < 1 / 3 ? 'Derecha' : centerX > 2 / 3 ? 'Izquierda' : 'Centro',
    centerZ < 1 / 3 ? 'Fondo' : centerZ > 2 / 3 ? 'Entrada' : 'Zona media',
    item.y === 0 ? 'Piso' : `A ${item.y} cm del piso`,
  ].join(' · ');
}

function ProgressPanel({
  truck,
  total,
  currentPlacement,
  currentDocument,
  isDocumentReview,
  documentReviewComplete,
  pendingCount,
  simulation,
  placementCursor,
  workflowEndCursor,
  nextStepDisabled,
  handoffPrompt,
  canShowHandoffPrompt,
  onPrevious,
  onNext,
  onOpenHandoff,
}) {
  return (
    <section className="flex flex-col rounded-2xl border border-slate-200 bg-white p-4 shadow-sm" aria-live="polite">
      <h2 className="flex items-center gap-2 text-lg font-black">
        <ClipboardList className="h-5 w-5 text-[#28A745]" aria-hidden="true" />
        Guía de carga
        {total > 0 && <span className="ml-auto text-sm tabular-nums text-brand-dark">{Math.min(placementCursor, total)} / {total}</span>}
      </h2>
      <progress aria-label="Avance de carga" className="my-3 block h-2 w-full overflow-hidden rounded-full accent-brand-green [&::-webkit-progress-bar]:bg-slate-100 [&::-webkit-progress-value]:bg-brand-green" max={total || 1} value={Math.min(placementCursor, total)} />
      <div className="mb-3 grid grid-cols-2 gap-2 lg:order-last lg:mb-0 lg:mt-4">
        <StepButton label="Anterior" icon={ChevronLeft} onClick={onPrevious} disabled={!simulation || placementCursor <= 1} />
        <StepButton label="Siguiente" icon={ChevronRight} onClick={onNext} disabled={nextStepDisabled || !workflowEndCursor} primary />
      </div>
      {!simulation ? (
        <p className="rounded-xl bg-brand-lime/15 p-4 text-sm leading-6 text-brand-dark">Elige un camión y pulsa <b>Ordenar</b> para ver dónde va cada paquete.</p>
      ) : <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
        <p className="text-xs font-black uppercase text-[#6C757D]">
          {currentDocument
            ? 'Sobre o documento actual'
            : documentReviewComplete
              ? 'Revisión documental'
              : 'Paquete actual'}
        </p>
        <p className="mt-2 text-2xl font-black text-[#212529]">
          {currentPlacement?.codigo || currentDocument?.codigo || (documentReviewComplete ? 'Completada' : 'Sin ubicación')}
        </p>
        <div className="mt-3 grid grid-cols-2 gap-3 text-xs font-bold text-[#3C5940]">
          <span className="rounded bg-white px-2 py-2">
            {currentDocument ? 'Control: QR' : `Secuencia: ${currentPlacement?.loading_sequence || '-'}`}
          </span>
          <span className="rounded bg-white px-2 py-2">Pendientes: {pendingCount}</span>
        </div>
        <p className="mt-3 text-sm font-semibold text-[#6C757D]">
          {currentPlacement?.destination
            || currentDocument?.destino
            || ''}
        </p>
        {currentPlacement && (
          <div className="mt-2 space-y-1 text-sm text-slate-700">
            <p>{currentPlacement.peso_kg} kg · Fragilidad {currentPlacement.fragility?.toLowerCase()}</p>
            <p>{formatDimensions(currentPlacement)}</p>
            <p className="border-t border-amber-200 pt-2 text-xs">Desde la puerta, mirando hacia la cabina:</p>
            <p className="font-bold text-amber-950">
              <LocationHint item={currentPlacement} truck={truck} />
            </p>
          </div>
        )}
      </div>}
      {isDocumentReview && !documentReviewComplete && (
        <div className="mt-4 rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm font-black text-amber-900">
          Revisa los sobres y documentos pendientes.
          <p className="mt-1 text-xs font-semibold">
            Pulsa Siguiente para simular la lectura del código QR de cada documento.
          </p>
        </div>
      )}
      {documentReviewComplete && (
        <div className="mt-4 rounded-lg border border-[#A3CF84] bg-[#E4ECE2] p-4 text-sm font-black text-[#3C5940]">
          Terminaste la revisión de los documentos.
        </div>
      )}
      {handoffPrompt && !canShowHandoffPrompt && (
        <div className="mt-4 rounded-lg border border-[#A3CF84] bg-[#E4ECE2] p-3 text-xs font-bold text-[#3C5940]">
          Al terminar esta carga podrás pasar los paquetes restantes a {handoffPrompt.targetTruckName}.
        </div>
      )}
      {canShowHandoffPrompt && (
        <button
          type="button"
          className="mt-4 flex min-h-11 w-full items-center justify-center gap-2 rounded-md bg-[#28A745] px-4 text-sm font-black text-white shadow-[0_12px_24px_rgba(40,167,69,0.22)]"
          onClick={onOpenHandoff}
        >
          <Truck className="h-4 w-4" />
          Pasar restantes a {handoffPrompt.targetTruckName}
        </button>
      )}
    </section>
  );
}

function Capacity({ label, value = 0, limit, unit }) {
  return (
    <div className="my-4">
      <div className="mb-1 flex justify-between text-xs font-semibold text-slate-600">
        <span>{label}</span>
        <span>{value}{unit === 'kg' && limit ? ` / ${limit}` : ''} {unit}</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-slate-100">
        <div className="h-full rounded-full bg-brand-green" style={{ width: `${limit ? Math.min(value / limit * 100, 100) : 0}%` }} />
      </div>
    </div>
  );
}

function ActionButton({ icon: Icon, label, onClick, primary = false, disabled = false }) {
  return (
    <button
      type="button"
      className={`flex min-h-11 items-center justify-center gap-2 rounded-xl px-3 text-sm font-bold transition disabled:cursor-not-allowed disabled:opacity-50 ${
        primary ? 'bg-[#28A745] text-white shadow-[0_12px_24px_rgba(40,167,69,0.25)]' : 'border border-[#A3CF84] bg-white text-[#3C5940]'
      }`}
      onClick={onClick}
      disabled={disabled}
    >
      {Icon && <Icon className="h-5 w-5" />}
      {label}
    </button>
  );
}

function StepButton({ icon: Icon, label, onClick, primary = false, disabled = false }) {
  return (
    <button
      type="button"
      className={`flex min-h-11 items-center justify-center gap-1 rounded-md px-2 text-sm font-black disabled:cursor-not-allowed disabled:opacity-50 ${
        primary ? 'bg-[#28A745] text-white' : 'border border-[#A3CF84] bg-white text-[#3C5940]'
      }`}
      onClick={onClick}
      disabled={disabled}
    >
      {Icon && <Icon className="h-4 w-4" />}
      {label}
    </button>
  );
}
