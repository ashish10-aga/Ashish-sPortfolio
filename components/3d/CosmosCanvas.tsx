"use client";

import { Canvas, useFrame, type ThreeEvent } from "@react-three/fiber";
import { Line, Stars } from "@react-three/drei";
import { Component, type ReactNode, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { projects } from "@/data/projects";

type CosmosCanvasProps = { progress: number; focusedProject: string | null; hoveredProject: string | null; onSelectProject: (id: string) => void; onHoverProject: (id: string | null) => void; onCanvasError: () => void };
type BoundaryProps = { children: ReactNode; onError: () => void };
class SceneBoundary extends Component<BoundaryProps, { failed: boolean }> { state = { failed: false }; static getDerivedStateFromError() { return { failed: true }; } componentDidCatch() { this.props.onError(); } render() { return this.state.failed ? null : this.props.children; } }

const positions: Record<string, [number, number, number]> = { "career-path-prediction": [-2.15, .2, -2.1], pixelpeek: [2.15, .35, -2.65], "huffman-compression": [-2.1, -.8, -4.55], "airline-management": [2.1, -.75, -5.1] };
// One reversible path: entry, threshold, collection, lab, workstation, quiet finale.
const waypoints: Array<{ at: number; position: [number, number, number]; target: [number, number, number] }> = [{ at: 0, position: [-.25, .1, 7.2], target: [1.2, 0, -1] }, { at: .12, position: [.45, .05, 4.8], target: [1.5, 0, -1.3] }, { at: .28, position: [0, .42, 4.35], target: [0, 0, -3.35] }, { at: .47, position: [0, .3, 1.65], target: [0, 0, -7.65] }, { at: .65, position: [0, .36, -1.4], target: [0, 0, -10.3] }, { at: .8, position: [0, .65, -5.6], target: [0, 0, -14.3] }, { at: 1, position: [0, .95, -10.2], target: [0, 0, -19] }];
function journeyAt(progress: number): [[number, number, number], [number, number, number]] { const end = waypoints.findIndex(({ at }) => at >= progress); if (end <= 0) return [waypoints[0].position, waypoints[0].target]; const a = waypoints[end - 1], b = waypoints[end]; const t = THREE.MathUtils.smoothstep((progress - a.at) / (b.at - a.at), 0, 1); return [a.position.map((v, i) => THREE.MathUtils.lerp(v, b.position[i], t)) as [number, number, number], a.target.map((v, i) => THREE.MathUtils.lerp(v, b.target[i], t)) as [number, number, number]]; }

function CameraRig({ progress, focusedProject }: Pick<CosmosCanvasProps, "progress" | "focusedProject">) {
  const target = useRef(new THREE.Vector3()); const desired = useRef(new THREE.Vector3()); const pointer = useRef(new THREE.Vector2()); const pointerTarget = useRef(new THREE.Vector2());
  useEffect(() => {
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const move = (event: PointerEvent) => pointerTarget.current.set((event.clientX / window.innerWidth - .5) * 2, (event.clientY / window.innerHeight - .5) * 2);
    const leave = () => pointerTarget.current.set(0, 0);
    window.addEventListener("pointermove", move, { passive: true }); window.addEventListener("pointerleave", leave);
    return () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerleave", leave); };
  }, []);
  useFrame(({ camera }, delta) => {
    const [position, lookAt] = journeyAt(progress); desired.current.fromArray(position); target.current.fromArray(lookAt);
    const focusedPoint = focusedProject ? new THREE.Vector3(...positions[focusedProject]) : null;
    if (focusedPoint) { desired.current.copy(focusedPoint).add(new THREE.Vector3(0, .3, 4.9)); target.current.copy(focusedPoint); }
    pointer.current.lerp(pointerTarget.current, 1 - Math.exp(-delta * 8));
    const intensity = focusedPoint ? .045 : progress > .8 ? .035 : .11;
    desired.current.x += pointer.current.x * intensity; desired.current.y -= pointer.current.y * intensity * .55;
    target.current.x += pointer.current.x * intensity * .18; target.current.y -= pointer.current.y * intensity * .1;
    camera.position.lerp(desired.current, 1 - Math.exp(-delta * (focusedPoint ? 4.3 : 3.1))); camera.lookAt(target.current);
  });
  return null;
}

function Portal() { return <group position={[1.55, 0, -1.3]}><mesh position={[-2.25, 0, -.45]}><boxGeometry args={[.42, 4.2, 1.15]} /><meshStandardMaterial color="#171717" metalness={.35} roughness={.82} /></mesh><mesh position={[2.25, 0, -.45]}><boxGeometry args={[.42, 4.2, 1.15]} /><meshStandardMaterial color="#171717" metalness={.35} roughness={.82} /></mesh><mesh position={[0, 1.88, -.45]}><boxGeometry args={[4.9, .38, 1.15]} /><meshStandardMaterial color="#171717" metalness={.35} roughness={.82} /></mesh><mesh><torusGeometry args={[1.32, .07, 20, 96]} /><meshStandardMaterial color="#ff5a1f" emissive="#ff5a1f" emissiveIntensity={1.35} metalness={.78} roughness={.26} /></mesh><mesh position={[0, 0, -.06]}><circleGeometry args={[1.24, 64]} /><meshStandardMaterial color="#0d0d0d" metalness={.55} roughness={.5} /></mesh></group>; }

function ProjectObject({ id, index, focused, hovered, onSelect, onHover }: { id: string; index: number; focused: boolean; hovered: boolean; onSelect: (id: string) => void; onHover: (id: string | null) => void }) {
  const group = useRef<THREE.Group>(null); const material = index === 1 ? "#d0cdc4" : "#727272";
  useFrame(({ clock }) => { if (!group.current) return; group.current.rotation.y = clock.getElapsedTime() * (.025 + index * .006); const scale = focused ? 1.08 : hovered ? 1.028 : 1; group.current.scale.lerp(new THREE.Vector3(scale, scale, scale), .11); group.current.position.y = positions[id][1] + (hovered ? .07 : 0); });
  const choose = (event: ThreeEvent<PointerEvent>) => { event.stopPropagation(); onSelect(id); };
  return <group ref={group} position={positions[id]} onClick={choose} onPointerOver={(event) => { event.stopPropagation(); onHover(id); }} onPointerOut={() => onHover(null)}><mesh position={[0, -.82, 0]}><cylinderGeometry args={[.78, .92, .18, 6]} /><meshStandardMaterial color="#161616" metalness={.65} roughness={.52} /></mesh><mesh castShadow>{index === 0 ? <icosahedronGeometry args={[.58, 2]} /> : index === 1 ? <sphereGeometry args={[.56, 32, 32]} /> : index === 2 ? <octahedronGeometry args={[.66, 1]} /> : <coneGeometry args={[.56, 1.16, 5]} />}<meshStandardMaterial color={material} emissive={focused || hovered ? "#ff5a1f" : "#000000"} emissiveIntensity={focused ? .22 : hovered ? .08 : 0} metalness={.9} roughness={.22} /></mesh><mesh position={[0, 0, -.15]}><boxGeometry args={[1.45, 1.45, .025]} /><meshBasicMaterial color={focused ? "#ff5a1f" : "#858585"} transparent opacity={focused ? .3 : .16} /></mesh></group>;
}

function ProjectUniverse({ focusedProject, hoveredProject, onSelectProject, onHoverProject, visible }: Pick<CosmosCanvasProps, "focusedProject" | "hoveredProject" | "onSelectProject" | "onHoverProject"> & { visible: boolean }) { return <group visible={visible}>{projects.map((project, index) => <ProjectObject key={project.id} id={project.id} index={index} focused={focusedProject === project.id} hovered={hoveredProject === project.id} onSelect={onSelectProject} onHover={onHoverProject} />)}{[-3.45, 3.45].map((x) => <mesh key={x} position={[x, .55, -3.55]}><boxGeometry args={[.18, 3.9, .55]} /><meshStandardMaterial color="#171717" metalness={.5} roughness={.72} /></mesh>)}<mesh position={[0, 2.3, -3.55]}><boxGeometry args={[7.05, .16, .55]} /><meshStandardMaterial color="#171717" metalness={.5} roughness={.72} /></mesh><Line points={[[-3.35, -1.25, -4.6], [0, 1.25, -3.45], [3.35, -1.25, -4.9]]} color="#858585" transparent opacity={.28} lineWidth={.5} /></group>; }

function EngineeringLab() { const nodes = useMemo(() => [[-2.8, 0, -8], [-1.4, .4, -8], [0, 0, -8], [1.4, .4, -8], [2.8, 0, -8]] as [number, number, number][], []); return <group>{nodes.map((position, index) => <group key={index} position={position}><mesh><boxGeometry args={[.58, .58, .14]} /><meshStandardMaterial color={index === 2 ? "#ff5a1f" : "#303030"} emissive={index === 2 ? "#ff5a1f" : "#000000"} emissiveIntensity={.32} metalness={.65} /></mesh>{index < nodes.length - 1 && <Line points={[[.35, 0, 0], [1.05, index % 2 ? -.38 : .38, 0]]} color="#f2f0e8" transparent opacity={.42} />}</group>)}<mesh position={[0, -1.45, -8.55]}><boxGeometry args={[8.4, .18, .8]} /><meshStandardMaterial color="#252525" metalness={.4} roughness={.85} /></mesh></group>; }
function Workstation() { return <group position={[0, 0, -14]}><mesh position={[0, -1.05, 0]}><boxGeometry args={[6.8, .3, 2.1]} /><meshStandardMaterial color="#1a1a1a" metalness={.6} roughness={.45} /></mesh><mesh position={[0, .35, -.35]}><boxGeometry args={[2.9, 1.75, .16]} /><meshStandardMaterial color="#0d0d0d" metalness={.85} roughness={.18} /></mesh><mesh position={[0, .35, -.24]}><planeGeometry args={[2.55, 1.4]} /><meshBasicMaterial color="#ff5a1f" transparent opacity={.42} /></mesh><mesh position={[0, -.45, -.1]}><boxGeometry args={[.18, 1, .18]} /><meshStandardMaterial color="#858585" metalness={.9} /></mesh></group>; }

function Scene(props: Omit<CosmosCanvasProps, "onCanvasError">) { const portalVisible = props.progress < .24; const universeVisible = props.progress > .08 && props.progress < .58; const labVisible = props.progress > .39 && props.progress < .85; const workstationVisible = props.progress > .61; return <><color attach="background" args={["#080808"]} /><fog attach="fog" args={["#080808", 5, 23]} /><ambientLight intensity={.24} /><pointLight color="#ff5a1f" intensity={16} distance={9} position={[1.5, 1, 1]} /><pointLight color="#ff5a1f" intensity={8} distance={7} position={[0, 1, -13]} /><directionalLight color="#f2f0e8" intensity={1.1} position={[3, 5, 4]} /><Stars radius={25} depth={18} count={180} factor={.72} saturation={0} fade speed={.12} /><CameraRig progress={props.progress} focusedProject={props.focusedProject} />{portalVisible && <Portal />}<ProjectUniverse visible={universeVisible} focusedProject={props.focusedProject} hoveredProject={props.hoveredProject} onSelectProject={props.onSelectProject} onHoverProject={props.onHoverProject} /><group visible={labVisible}><EngineeringLab /></group><group visible={workstationVisible}><Workstation /></group></>; }
export default function CosmosCanvas(props: CosmosCanvasProps) { return <div className="canvas-wrap" aria-hidden="true"><SceneBoundary onError={props.onCanvasError}><Canvas dpr={[1, 1.5]} camera={{ position: [0, .1, 6.8], fov: 42 }} gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }} fallback={null}><Scene {...props} /></Canvas></SceneBoundary></div>; }
