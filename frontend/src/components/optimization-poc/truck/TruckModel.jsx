import React from 'react';
import { RoundedBox } from '@react-three/drei';
import TruckCabin from './TruckCabin.jsx';
import TruckCargoBox from './TruckCargoBox.jsx';
import TruckWheel from './TruckWheel.jsx';

function TruckModel({ truck, scale }) {
  const width = truck.ancho_cm * scale;
  const height = truck.alto_cm * scale;
  const depth = truck.largo_cm * scale;
  const cabZ = depth / 2 + depth * 0.16 + 0.14;
  const wheelX = width / 2 - 0.135;
  const rearWheelZ = -depth * 0.299;
  const frontWheelZ = cabZ - 0.1;
  const wheelZPositions = [rearWheelZ, frontWheelZ];

  return (
    <group>
      <mesh position={[0, 0.58, (cabZ - depth / 2) / 2]}>
        <boxGeometry args={[width * 0.74, 0.44, depth / 2 + cabZ]} />
        <meshStandardMaterial color="#27353c" />
      </mesh>
      {[-1, 1].map((side) => (
        <group key={side} position={[side * width * 0.416, 0.49, depth * 0.14]}>
          <RoundedBox args={[0.32, 0.52, depth * 0.31]} radius={0.09} smoothness={3} castShadow>
            <meshStandardMaterial color="#b8c5cb" metalness={0.25} />
          </RoundedBox>
          {[-1, 1].map((band) => (
            <mesh key={band} position={[0, 0, band * depth * 0.103]}>
              <boxGeometry args={[0.34, 0.53, 0.08]} />
              <meshStandardMaterial color="#31404a" />
            </mesh>
          ))}
          {[-1, 1].map((rail) => (
            <mesh key={rail} position={[side * 0.19, rail * 0.112, 0]}>
              <boxGeometry args={[0.045, 0.07, depth * 0.58]} />
              <meshStandardMaterial color="#d2dbde" />
            </mesh>
          ))}
          <mesh position={[0, -0.065, rearWheelZ - depth * 0.14 - 0.5]}>
            <boxGeometry args={[0.37, 0.61, 0.046]} />
            <meshStandardMaterial color="#212930" />
          </mesh>
        </group>
      ))}
      <TruckCargoBox width={width} height={height} depth={depth} />
      <TruckCabin width={width} depth={depth} cabZ={cabZ} />
      {wheelZPositions.flatMap((wheelZ) => [
        <TruckWheel key={`left-${wheelZ}`} x={-wheelX} z={wheelZ} radius={0.434} />,
        <TruckWheel key={`right-${wheelZ}`} x={wheelX} z={wheelZ} radius={0.434} />,
      ])}
    </group>
  );
}

export default TruckModel;
