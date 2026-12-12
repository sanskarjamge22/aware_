import React, { useEffect, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Float, Html } from '@react-three/drei';
import * as THREE from 'three';
import { Sparkles } from 'lucide-react';
import { useApp } from '../context/AppContext';

interface AeroCharacter3DProps {
  mode?: 'guardian' | 'detective';
  tip?: string;
  compact?: boolean;
  onInteract?: () => void;
}

function canUseWebGL(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl2') || canvas.getContext('webgl') || canvas.getContext('experimental-webgl')),
    );
  } catch {
    return false;
  }
}

const AeroMesh: React.FC<{ mode: 'guardian' | 'detective'; hovered: boolean; reducedMotion: boolean }> = ({
  mode,
  hovered,
  reducedMotion,
}) => {
  const groupRef = useRef<THREE.Group>(null);
  const ringRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    if (reducedMotion || !groupRef.current) return;
    const t = state.clock.getElapsedTime();
    groupRef.current.rotation.y = Math.sin(t * 0.8) * 0.25 + (hovered ? 0.35 : 0);
    groupRef.current.position.y = Math.sin(t * 1.8) * 0.12;
    if (ringRef.current) {
      ringRef.current.rotation.z = t * 0.9;
      ringRef.current.rotation.x = Math.PI / 2.6 + Math.sin(t) * 0.12;
    }
  });

  const coreColor = mode === 'detective' ? '#22d3ee' : '#10b981';

  return (
    <group ref={groupRef}>
      {/* Glowing Emerald/Cyan Body Shell */}
      <mesh position={[0, -0.05, 0]}>
        <sphereGeometry args={[0.72, 32, 32]} />
        <meshStandardMaterial
          color="#0f172a"
          metalness={0.65}
          roughness={0.22}
          emissive={coreColor}
          emissiveIntensity={0.2}
        />
      </mesh>

      {/* Visor */}
      <mesh position={[0, 0.12, 0.56]}>
        <boxGeometry args={[0.78, 0.32, 0.22]} />
        <meshStandardMaterial color="#020617" metalness={0.8} roughness={0.15} />
      </mesh>

      {/* Glowing Eyes */}
      <mesh position={[-0.18, 0.13, 0.68]}>
        <sphereGeometry args={[0.075, 16, 16]} />
        <meshBasicMaterial color="#22d3ee" />
      </mesh>
      <mesh position={[0.18, 0.13, 0.68]}>
        <sphereGeometry args={[0.075, 16, 16]} />
        <meshBasicMaterial color="#10b981" />
      </mesh>

      {/* Antenna */}
      <mesh position={[0, 0.78, 0]}>
        <cylinderGeometry args={[0.03, 0.03, 0.3, 12]} />
        <meshStandardMaterial color="#38bdf8" metalness={0.7} roughness={0.2} />
      </mesh>
      <mesh position={[0, 0.96, 0]}>
        <sphereGeometry args={[0.09, 16, 16]} />
        <meshBasicMaterial color={coreColor} />
      </mesh>

      {/* Orbital Air Sensor Ring */}
      <mesh ref={ringRef} rotation={[Math.PI / 2.6, 0, 0]}>
        <torusGeometry args={[1.05, 0.035, 16, 64]} />
        <meshStandardMaterial color="#06b6d4" emissive="#06b6d4" emissiveIntensity={0.7} />
      </mesh>

      {/* Detective Lens Attachment */}
      {mode === 'detective' && (
        <group position={[0.78, 0.2, 0.52]} rotation={[0, -0.35, 0]}>
          <mesh>
            <torusGeometry args={[0.24, 0.04, 16, 32]} />
            <meshStandardMaterial color="#38bdf8" emissive="#22d3ee" emissiveIntensity={0.8} />
          </mesh>
          <mesh>
            <circleGeometry args={[0.21, 24]} />
            <meshBasicMaterial color="#22d3ee" transparent opacity={0.25} side={THREE.DoubleSide} />
          </mesh>
        </group>
      )}
    </group>
  );
};

export const AeroCharacter3D: React.FC<AeroCharacter3DProps> = ({
  mode = 'guardian',
  tip,
  compact = false,
  onInteract,
}) => {
  const { reducedMotion, lowPower3d } = useApp();
  const [hovered, setHovered] = useState(false);
  const [webglReady, setWebglReady] = useState(false);

  useEffect(() => {
    setWebglReady(canUseWebGL());
  }, []);

  const show3d = webglReady && !lowPower3d;

  return (
    <div
      className={`glass-card rounded-2xl p-4 flex flex-col items-center relative overflow-hidden ${
        compact ? 'min-h-[210px]' : 'min-h-[280px]'
      }`}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <div className="w-full flex items-center justify-between mb-1">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
          <Sparkles className="w-3.5 h-3.5 text-cyan-400" aria-hidden="true" />
          AERO {mode === 'detective' ? '• Pollution Detective' : '• Environmental Guardian'}
        </span>
        <span className="text-[11px] font-mono text-slate-400">
          {show3d ? '3D Interactive' : 'Eco SVG Mode'}
        </span>
      </div>

      <button
        type="button"
        onClick={onInteract}
        aria-label="Interact with AERO environmental assistant"
        className={`w-full ${compact ? 'h-36' : 'h-48'} cursor-pointer rounded-xl focus-visible:ring-2 focus-visible:ring-cyan-400`}
      >
        {show3d ? (
          <Canvas camera={{ position: [0, 0.2, 3.1], fov: 42 }} dpr={[1, 1.5]}>
            <ambientLight intensity={0.75} />
            <pointLight position={[3, 4, 4]} intensity={1.8} color="#22d3ee" />
            <pointLight position={[-3, -2, 3]} intensity={1.2} color="#10b981" />
            <Float speed={reducedMotion ? 0 : 2} rotationIntensity={0.15} floatIntensity={0.25}>
              <AeroMesh mode={mode} hovered={hovered} reducedMotion={reducedMotion} />
              <Html position={[0, -1.25, 0]} center>
                <span className="sr-only">AERO 3D Guardian</span>
              </Html>
            </Float>
          </Canvas>
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <svg viewBox="0 0 140 140" className="w-32 h-32" aria-label="AERO environmental guardian illustration">
              <defs>
                <radialGradient id="aeroGlow" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.45" />
                  <stop offset="100%" stopColor="#10b981" stopOpacity="0" />
                </radialGradient>
              </defs>
              <circle cx="70" cy="70" r="62" fill="url(#aeroGlow)" />
              <ellipse cx="70" cy="76" rx="46" ry="12" fill="none" stroke="#06b6d4" strokeWidth="2.5" />
              <circle cx="70" cy="70" r="30" fill="#0f172a" stroke="#10b981" strokeWidth="2.5" />
              <rect x="49" y="59" width="42" height="16" rx="8" fill="#020617" />
              <circle cx="60" cy="67" r="4.5" fill="#22d3ee" />
              <circle cx="80" cy="67" r="4.5" fill="#10b981" />
              <line x1="70" y1="40" x2="70" y2="26" stroke="#38bdf8" strokeWidth="3" />
              <circle cx="70" cy="23" r="5" fill="#10b981" />
            </svg>
          </div>
        )}
      </button>

      {tip && (
        <p className="mt-2 text-xs text-slate-200 bg-slate-900/80 border border-cyan-500/20 rounded-xl px-3 py-2 text-center leading-relaxed">
          {tip}
        </p>
      )}
    </div>
  );
};
