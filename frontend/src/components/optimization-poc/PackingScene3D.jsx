import React, { useLayoutEffect, useRef, useState } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { Edges, Html, OrbitControls } from '@react-three/drei';
import { Vector3 } from 'three';
import { MapPin, ZoomOut, ZoomIn, X } from 'lucide-react';
import TruckModel from './truck/TruckModel.jsx';
import { CARGO_LIFT } from './truck/TruckCargoBox.jsx';

const SCALE = 0.012;
// Alternate hues by loading order; reserve amber for the active parcel.
const PARCEL_COLORS = [
  '#268b84', '#8980dc', '#de636d', '#50b9d5', '#86b958',
  '#bc76bc', '#3579bd', '#d78974', '#41b896', '#686abb',
  '#d65c92', '#479bb4', '#99bd79', '#a763a4', '#567acb',
  '#bf6863', '#66bcb9', '#a38adb', '#4da662', '#cd83a0',
];
const DIRECTIONS = {
  isometric: [-1.85, 1.08, -1.05],
  side: [-1, 0, 0],
  front: [0, 0, -1],
};

function CameraRig({ truck, mode, controls, reset, expanded }) {
  const { camera, size, invalidate } = useThree();
  useLayoutEffect(() => {
    const orbit = controls.current;
    const depth = truck.largo_cm * SCALE;
    const height = truck.alto_cm * SCALE + CARGO_LIFT;
    const cab = depth * 0.32 + 0.3;
    const target = new Vector3(0, height / 2, cab / 2);
    const back = new Vector3(...DIRECTIONS[mode]).normalize();
    const right = new Vector3().crossVectors(camera.up, back).normalize();
    const up = new Vector3().crossVectors(back, right);
    // Project the complete truck onto the screen axes, including the mirrors.
    const span = (axis) => Math.abs(axis.x) * (truck.ancho_cm * SCALE + 0.36)
      + Math.abs(axis.y) * height + Math.abs(axis.z) * (depth + cab);
    const fit = Math.min(size.width * 0.9 / span(right), size.height * (size.width < 500 ? 0.68 : 0.82) / span(up));
    orbit.maxZoom = fit * 6;
    camera.zoom = mode === 'isometric' && !expanded && size.width >= 500
      ? Math.min(fit, size.height * 0.7 / span(up))
      : fit;
    orbit.minZoom = camera.zoom * 0.55;
    camera.position.copy(target).addScaledVector(back, 20);
    camera.updateProjectionMatrix();
    orbit.target.copy(target);
    orbit.update();
    invalidate();
  }, [camera, controls, expanded, invalidate, mode, reset, size.width, size.height, truck]);

  return <OrbitControls ref={controls} enableDamping={false} maxPolarAngle={Math.PI / 2} />;
}

function Parcel({ item, truck, active, selected, onSelect }) {
  const [hovered, setHovered] = useState(false);
  const { width, height, depth, x, y, z } = item;
  const position = [
    (x + width / 2 - truck.ancho_cm / 2) * SCALE,
    (y + height / 2) * SCALE + CARGO_LIFT,
    (truck.largo_cm / 2 - z - depth / 2) * SCALE,
  ];
  return (
    <group position={position}>
      <mesh
        castShadow receiveShadow
        onPointerOver={(e) => { e.stopPropagation(); setHovered(true); }}
        onPointerOut={() => setHovered(false)}
        onClick={(e) => { e.stopPropagation(); if (e.delta < 5) onSelect(); }}
      >
        <boxGeometry args={[width * SCALE, height * SCALE, depth * SCALE]} />
        <meshStandardMaterial
          color={active ? '#ffad28' : PARCEL_COLORS[(item.loading_sequence - 1) % PARCEL_COLORS.length]}
          emissive={selected ? '#385bab' : hovered ? '#303030' : '#000000'}
        />
        <Edges color={selected ? '#ffffff' : active ? '#864700' : '#293a50'} />
      </mesh>
      {active && (
        <Html center position={[0, height * SCALE / 2 + 0.15, 0]} zIndexRange={[5, 1]} style={{ pointerEvents: 'none' }}>
          <span className="whitespace-nowrap rounded-md bg-amber-300 px-2 py-1 text-xs font-black text-amber-950 shadow">
            N.º {item.loading_sequence}
          </span>
        </Html>
      )}
    </group>
  );
}

export default function PackingScene3D({ truck, placements = [], expectedCode, viewMode = 'isometric', expanded = false, className = 'h-[clamp(265px,37svh,400px)] sm:h-[520px]' }) {
  const controls = useRef(null);
  const [reset, setReset] = useState(0);
  const [code, setCode] = useState(null);
  const selected = placements.find((p) => p.codigo === code);
  const zoom = (factor) => {
    const orbit = controls.current;
    if (!orbit) return;
    const camera = orbit.object;
    camera.zoom = Math.max(orbit.minZoom, Math.min(orbit.maxZoom, camera.zoom * factor));
    camera.updateProjectionMatrix();
    orbit.dispatchEvent({ type: 'change' });
  };
  if (!truck) return <div className="p-8 text-center text-sm">Selecciona un camión.</div>;

  return (
    <div className={`relative isolate overflow-hidden rounded-xl bg-gradient-to-b from-brand-surface to-brand-lime/20 ${className}`}>
      <Canvas
        orthographic shadows frameloop="demand" dpr={[1, 1.5]}
        gl={{ antialias: true }}
        onPointerMissed={() => setCode(null)}
      >
        <hemisphereLight intensity={1.85} color="#ffffff" groundColor="#b6cbd5" />
        <directionalLight position={[-3, 12, 3]} intensity={2.1} castShadow
          shadow-mapSize={[1024, 1024]} shadow-normalBias={0.012}
          shadow-camera-left={-7} shadow-camera-right={7} shadow-camera-top={7} shadow-camera-bottom={-7} />
        <gridHelper args={[9.6, 24, '#c0d1d0', '#d2dfdf']} position={[0, -0.01, 1]} />
        <mesh receiveShadow rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[36, 36]} />
          <shadowMaterial transparent opacity={0.16} />
        </mesh>
        <TruckModel truck={truck} scale={SCALE} />
        {placements.map((item) => (
          <Parcel key={item.codigo} item={item} truck={truck}
            active={expectedCode === item.codigo} selected={item === selected}
            onSelect={() => setCode(item === selected ? null : item.codigo)} />
        ))}
        <CameraRig truck={truck} mode={viewMode} controls={controls} reset={reset} expanded={expanded} />
      </Canvas>
      <div className="pointer-events-none absolute left-3 top-3 rounded-lg bg-white/90 px-3 py-2 text-xs font-bold text-slate-700">
        {truck.largo_cm} × {truck.ancho_cm} × {truck.alto_cm} cm
      </div>
      <div className="absolute bottom-3 right-3 z-10 flex divide-x rounded-lg bg-white text-slate-700 shadow-sm">
        {[[ZoomOut, 'Alejar', () => zoom(0.8)], [ZoomIn, 'Acercar', () => zoom(1.25)]].map(([Icon, title, action]) => (
          <button key={title} type="button" title={title} aria-label={title} onClick={action} className="p-3 hover:text-brand-dark"><Icon size={17} /></button>
        ))}
        <button type="button" title="Centrar cámara" aria-label="Centrar cámara"
          onClick={() => setReset((n) => n + 1)}
          className="flex items-center gap-1.5 px-3 text-xs font-semibold hover:text-brand-dark">
          Centrar
        </button>
      </div>
      {selected && (
        <article aria-label="Detalle del paquete" className="absolute bottom-16 left-3 z-10 max-h-[72%] w-72 max-w-[92%] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-3 text-xs text-slate-700 shadow-lg">
          <div className="flex items-center gap-2">
            <span className="rounded-lg bg-brand-lime/20 px-2 py-1 font-bold text-brand-dark">#{selected.loading_sequence}</span>
            <h3 className="text-sm font-black text-slate-900">{selected.codigo}</h3>
            <button type="button" className="ml-auto rounded-lg p-2 hover:bg-slate-100" aria-label="Cerrar detalle" onClick={() => setCode(null)}><X size={16} /></button>
          </div>
          <p className="flex items-center gap-1.5 font-bold text-brand-dark">
            <MapPin size={14} /> {selected.destination}
          </p>
          <p className="my-2 break-words leading-5">{selected.descripcion}</p>
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 border-t border-slate-100 pt-2">
            <dt>Peso</dt><dd className="text-right font-bold">{selected.peso_kg} kg</dd>
            <dt>Medidas</dt><dd className="text-right font-bold">{selected.depth} × {selected.width} × {selected.height} cm</dd>
            <dt>Fragilidad</dt>
            <dd className={`justify-self-end rounded-md px-2 font-bold capitalize ${
              selected.fragility === 'ALTA' ? 'bg-red-50 text-red-800' :
              selected.fragility === 'MEDIA' ? 'bg-amber-50 text-amber-900' : 'bg-brand-lime/20 text-brand-dark'
            }`}>{selected.fragility?.toLowerCase() || 'Sin dato'}</dd>
          </dl>
        </article>
      )}
    </div>
  );
}
