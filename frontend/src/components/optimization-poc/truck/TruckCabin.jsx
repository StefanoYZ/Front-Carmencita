import React, { useMemo } from 'react';
import { RoundedBox } from '@react-three/drei';
import { Shape } from 'three';

import { brand } from '../../../config/brand.js';

const paint = brand.dark;
const trim = '#162934';
const white = '#f4f8f6';
const glass = '#24455b';
const silver = '#becbd1';

// Side profiles in longitudinal / vertical coordinates, extruded across the cab.
const body = [
  [-0.89, 0.46], [-0.89, 2.48], [-0.76, 2.57], [0.52, 2.57],
  [0.7, 2.44], [0.93, 1.63], [0.94, 0.56], [0.76, 0.42],
  [0.46, 0.42], [0.4, 0.72], [0.2, 0.97], [-0.38, 0.97], [-0.61, 0.74], [-0.68, 0.46],
];
const spoiler = [[-0.86, 2.55], [-0.85, 3.02], [-0.55, 3.05], [0.1, 2.89], [0.54, 2.57]];
const door = [[-0.65, 1.04], [-0.65, 2.4], [0.57, 2.4], [0.8, 1.62], [0.8, 0.67], [0.53, 0.67], [0.26, 1.04]];
const windowFrame = [[-0.57, 1.73], [-0.57, 2.34], [0.52, 2.34], [0.73, 1.61], [0.3, 1.61], [0.03, 1.73]];
const sideGlass = [[-0.52, 1.78], [-0.52, 2.29], [0.49, 2.29], [0.66, 1.66], [0.32, 1.66], [0.04, 1.78]];
const stripe = [[-0.88, 1.07], [-0.88, 1.39], [-0.44, 1.29], [0.8, 1.12], [0.8, 0.73], [0.56, 0.73], [0.28, 1.07]];
const accent = [[-0.88, 1.44], [-0.88, 1.51], [0.77, 1.18], [0.5, 1.19]];

function Panel({ points, thickness, color, bevel = 0.01, x = 0 }) {
  const geometry = useMemo(() => {
    const shape = new Shape();
    points.forEach(([z, y], i) => i ? shape.lineTo(z, y) : shape.moveTo(z, y));
    shape.closePath();
    return [shape, { depth: thickness, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3 }];
  }, [points, thickness, bevel]);
  return (
    <mesh position={[x + thickness / 2, 0, 0]} rotation={[0, -Math.PI / 2, 0]} castShadow>
      <extrudeGeometry args={geometry} />
      <meshStandardMaterial color={color} roughness={0.4} />
    </mesh>
  );
}

function Part({ size, at, color, tilt = 0, radius = 0.015 }) {
  return (
    <RoundedBox args={size} position={at} rotation={[tilt, 0, 0]} radius={radius} smoothness={2} castShadow>
      <meshStandardMaterial color={color} roughness={0.36} metalness={color === silver ? 0.35 : 0.06} />
    </RoundedBox>
  );
}

function CabSide() {
  return (
    <group>
      <Panel points={door} thickness={0.02} x={1.185} color="#e2eae9" />
      <Panel points={windowFrame} thickness={0.02} x={1.21} color={trim} />
      <Panel points={sideGlass} thickness={0.016} x={1.23} color={glass} />
      <Panel points={stripe} thickness={0.02} x={1.21} color={paint} />
      <Panel points={accent} thickness={0.015} x={1.21} color={brand.lime} />
      <Part size={[0.04, 0.62, 0.04]} at={[1.25, 1.99, 0.29]} color={trim} />
      <Part size={[0.06, 0.06, 0.2]} at={[1.23, 1.55, -0.38]} color={trim} />
      <Part size={[0.08, 0.07, 0.18]} at={[1.25, 1.03, 0.62]} color="#ffa720" />
      <Part size={[0.26, 0.055, 0.42]} at={[1.13, 0.45, 0.7]} color={trim} />
      <Part size={[0.23, 0.045, 0.33]} at={[1.16, 0.58, 0.7]} color={silver} />
      {/* A continuous arm connects the door to the mirror. */}
      <Part size={[0.29, 0.055, 0.06]} at={[1.32, 2.22, 0.61]} color={trim} />
      <Part size={[0.14, 0.44, 0.18]} at={[1.42, 2.04, 0.62]} radius={0.05} color={trim} />
      <Part size={[0.11, 0.34, 0.02]} at={[1.42, 2.04, 0.53]} color={silver} />
      <Part size={[0.46, 0.23, 0.09]} at={[0.86, 0.91, 1.065]} color={trim} radius={0.04} />
      <Part size={[0.39, 0.13, 0.05]} at={[0.86, 0.93, 1.115]} color="#fff7d7" />
      <Part size={[0.11, 0.12, 0.05]} at={[1.03, 0.72, 1.09]} color="#ff9b12" />
      <Part size={[0.16, 0.05, 0.07]} at={[0.85, 2.56, 0.66]} color="#ffb83e" />
    </group>
  );
}

export default function TruckCabin({ width, depth, cabZ }) {
  return (
    <group position={[0, 0, cabZ]} scale={[width / 2.52, 1, depth / 5.892]}>
      <Panel points={body} thickness={2.19} bevel={0.09} color={white} />
      <Panel points={spoiler} thickness={2.02} bevel={0.075} color={paint} />
      <Part size={[2.23, 0.93, 0.1]} at={[0, 2.035, 0.897]} tilt={-0.277} radius={0.045} color={trim} />
      <Part size={[2.13, 0.81, 0.055]} at={[0, 2.035, 0.955]} tilt={-0.277} color={glass} />
      <Part size={[2.36, 0.1, 0.31]} at={[0, 2.49, 0.785]} tilt={0.08} color={trim} />
      <Part size={[2.31, 0.24, 0.085]} at={[0, 1.32, 1.025]} color={paint} />
      <Part size={[2.35, 0.34, 0.22]} at={[0, 0.57, 1]} radius={0.08} color={trim} />
      <Part size={[1.2, 0.68, 0.14]} at={[0, 0.88, 1.06]} radius={0.065} color={trim} />
      {[0.71, 0.84, 0.97, 1.1].map((y) => (
        <Part key={y} size={[1.04, 0.035, 0.046]} at={[0, y, 1.13]} color={silver} />
      ))}
      <Part size={[0.43, 0.12, 0.04]} at={[0, 0.57, 1.14]} color="#ffce51" />
      <CabSide />
      <group scale={[-1, 1, 1]}><CabSide /></group>
    </group>
  );
}
