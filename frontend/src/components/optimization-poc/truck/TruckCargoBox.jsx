import React from 'react';
import { Edges } from '@react-three/drei';
import { brand } from '../../../config/brand.js';

// Shared origin for the deck and every placement in the simulation.
export const CARGO_LIFT = 0.96;

export default function TruckCargoBox({ width, height, depth }) {
  const rear = -depth / 2;
  return (
    <group position={[0, CARGO_LIFT, 0]}>
      <mesh position={[0, -0.098, 0]} receiveShadow>
        <boxGeometry args={[width + 0.1, 0.16, depth + 0.1]} />
        <meshStandardMaterial color="#425561" />
      </mesh>
      <mesh position={[0, -0.012, 0]} receiveShadow>
        <boxGeometry args={[width, 0.016, depth]} />
        <meshStandardMaterial color="#c1d0d1" />
      </mesh>
      {/* One division every 50 cm, measured from the cab. */}
      {Array.from({ length: Math.floor(depth / 0.6) }, (_, i) => (
        <mesh key={i} position={[0, 0.001, depth / 2 - (i + 1) * 0.6]}>
          <boxGeometry args={[width, 0.002, 0.016]} />
          <meshBasicMaterial color="#849ca1" />
        </mesh>
      ))}
      <mesh position={[0, height / 2, 0]}>
        <boxGeometry args={[width, height, depth]} />
        <meshBasicMaterial color={brand.lime} transparent opacity={0.055} depthWrite={false} />
        <Edges color={brand.dark} />
      </mesh>
      {[-1, 1].map((side) => (
        <group key={side}>
          <mesh position={[side * (width / 2 + 0.03), height / 2, rear]}>
            <boxGeometry args={[0.06, height, 0.07]} />
            <meshStandardMaterial color={brand.dark} />
          </mesh>
          <mesh position={[side * (width / 2 + 0.056), -0.078, 0]}>
            <boxGeometry args={[0.015, 0.043, depth]} />
            <meshBasicMaterial color="#f8fafc" />
          </mesh>
          {Array.from({ length: 8 }, (_, i) => (
            <mesh key={i} position={[side * (width / 2 + 0.065), -0.078, (i - 3.5) * depth / 8]}>
              <boxGeometry args={[0.012, 0.043, depth / 16]} />
              <meshBasicMaterial color="#df4439" />
            </mesh>
          ))}
          <mesh position={[side * (width / 2 + 0.03), height / 2, depth / 2 + 0.02]}>
            <boxGeometry args={[0.055, height, 0.055]} />
            <meshStandardMaterial color="#57767a" />
          </mesh>
          <mesh position={[side * (width / 2 + 0.03), height, 0]}>
            <boxGeometry args={[0.035, 0.035, depth]} />
            <meshStandardMaterial color="#769995" transparent opacity={0.52} depthWrite={false} />
          </mesh>
          <mesh position={[side * width * 0.39, -0.21, rear - 0.025]}>
            <boxGeometry args={[width * 0.16, 0.105, 0.07]} />
            <meshStandardMaterial color="#d93c30" emissive="#881510" />
          </mesh>
        </group>
      ))}
      <mesh position={[0, height + 0.032, rear]}>
        <boxGeometry args={[width + 0.12, 0.064, 0.07]} />
        <meshStandardMaterial color={brand.dark} />
      </mesh>
      <mesh position={[0, -0.34, rear - 0.075]}>
        <boxGeometry args={[width * 0.94, 0.1, 0.16]} />
        <meshStandardMaterial color="#263642" />
      </mesh>
      {Array.from({ length: 11 }, (_, i) => (
        <mesh key={i} position={[(i - 5) * width * 0.081, -0.34, rear - 0.16]} rotation={[0, 0, -0.48]}>
          <boxGeometry args={[width * 0.042, 0.083, 0.012]} />
          <meshBasicMaterial color="#ffbd45" />
        </mesh>
      ))}
    </group>
  );
}
