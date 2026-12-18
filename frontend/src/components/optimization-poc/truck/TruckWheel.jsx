import React from 'react';

function Disc({ radius, depth, z, color, metalness = 0.2 }) {
  return (
    <mesh position={[0, 0, z]} rotation={[Math.PI / 2, 0, 0]} castShadow>
      <cylinderGeometry args={[radius, radius, depth, 48]} />
      <meshStandardMaterial color={color} metalness={metalness} roughness={0.55} />
    </mesh>
  );
}

export default function TruckWheel({ x, z, radius }) {
  return (
    <group position={[x, radius, z]} rotation={[0, Math.sign(x) * Math.PI / 2, 0]}>
      <Disc radius={radius} depth={0.26} z={0} color="#182027" metalness={0} />
      <mesh position={[0, 0, 0.104]}>
        <torusGeometry args={[radius * 0.8, radius * 0.185, 12, 48]} />
        <meshStandardMaterial color="#222a33" roughness={0.85} />
      </mesh>
      <Disc radius={radius * 0.63} depth={0.06} z={0.14} color="#ced6d8" />
      <Disc radius={radius * 0.52} depth={0.02} z={0.174} color="#8797a1" />
      <Disc radius={radius * 0.29} depth={0.06} z={0.2} color="#dde3e3" />
      <Disc radius={radius * 0.15} depth={0.025} z={0.233} color="#45535d" />
      {Array.from({ length: 8 }, (_, i) => (
        <group key={i} rotation={[0, 0, i * Math.PI / 4]}>
          <group position={[0, radius * 0.412, 0]}>
            <Disc radius={radius * 0.08} depth={0.01} z={0.184} color="#25303a" />
          </group>
        </group>
      ))}
      <mesh position={[0, 0, 0.135]} rotation={[0, 0, 0.13]}>
        <ringGeometry args={[radius + 0.028, radius + 0.1, 40, 1, 0, Math.PI - 0.26]} />
        <meshStandardMaterial color="#26333c" />
      </mesh>
    </group>
  );
}
