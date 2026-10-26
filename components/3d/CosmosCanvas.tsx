"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { Float, Stars } from "@react-three/drei";
import { useRef } from "react";
import * as THREE from "three";

function Portal() {
  const group = useRef<THREE.Group>(null);
  useFrame(({ clock, pointer }) => {
    if (!group.current) return;
    group.current.rotation.y = pointer.x * 0.16 + clock.getElapsedTime() * 0.08;
    group.current.position.y = Math.sin(clock.getElapsedTime() * 0.6) * 0.08;
  });
  return <group ref={group}>
    <mesh><torusGeometry args={[1.55, 0.12, 24, 96]} /><meshStandardMaterial color="#ff5a1f" emissive="#ff5a1f" emissiveIntensity={3} metalness={0.7} roughness={0.22} /></mesh>
    <mesh position={[0, 0, -0.08]}><circleGeometry args={[1.42, 64]} /><meshStandardMaterial color="#141414" metalness={0.75} roughness={0.28} /></mesh>
    <mesh rotation={[0.8, 0.4, 0]} position={[2.4, -0.3, -1]}><icosahedronGeometry args={[0.56, 2]} /><meshStandardMaterial color="#858585" metalness={0.95} roughness={0.15} /></mesh>
    <mesh rotation={[0.3, 0.7, 0]} position={[-2.2, 0.75, -1.4]}><sphereGeometry args={[0.42, 32, 32]} /><meshStandardMaterial color="#f2f0e8" metalness={0.8} roughness={0.2} /></mesh>
  </group>;
}

export default function CosmosCanvas() {
  return <div className="canvas-wrap" aria-hidden="true"><Canvas dpr={[1, 1.5]} camera={{ position: [0, 0.1, 5.5], fov: 42 }} gl={{ antialias: true, alpha: true }}>
    <color attach="background" args={["#080808"]} /><fog attach="fog" args={["#080808", 5, 14]} />
    <ambientLight intensity={0.5} /><pointLight color="#ff5a1f" intensity={42} distance={8} position={[0, 0, 2]} /><directionalLight intensity={2} position={[3, 4, 4]} />
    <Stars radius={18} depth={9} count={420} factor={1.2} saturation={0} fade speed={0.4} />
    <Float speed={1.3} rotationIntensity={0.2} floatIntensity={0.35}><Portal /></Float>
  </Canvas></div>;
}
