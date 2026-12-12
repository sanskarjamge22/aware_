import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Html, OrbitControls, Stars } from '@react-three/drei';
import * as THREE from 'three';
import { Globe, Layers, RotateCcw } from 'lucide-react';
import { CityAirQualityData, CityMetadata } from '../types/airAware';
import { getCategoryMeta } from '../utils/cpcb';
import { useApp } from '../context/AppContext';

interface EarthGlobe3DProps {
  cities: CityMetadata[];
  snapshots: CityAirQualityData[];
  selectedCityId: string;
  onSelectCity: (cityId: string) => void;
  heightClass?: string;
}

function latLonToVector3(lat: number, lon: number, radius: number): THREE.Vector3 {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lon + 180) * (Math.PI / 180);
  const x = -(radius * Math.sin(phi) * Math.cos(theta));
  const z = radius * Math.sin(phi) * Math.sin(theta);
  const y = radius * Math.cos(phi);
  return new THREE.Vector3(x, y, z);
}

/**
 * Generates an equirectangular procedural Earth canvas texture highlighting India & Maharashtra
 * without relying on external image hosts that might fail or block CORS.
 */
function createEarthTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Deep ocean gradient
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#06152b');
  grad.addColorStop(0.5, '#071b36');
  grad.addColorStop(1, '#040d1d');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 512);

  // Subtle lat/lon graticule
  ctx.strokeStyle = 'rgba(34, 211, 238, 0.12)';
  ctx.lineWidth = 1;
  for (let lon = -180; lon <= 180; lon += 15) {
    const x = ((lon + 180) / 360) * 1024;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 512);
    ctx.stroke();
  }
  for (let lat = -75; lat <= 75; lat += 15) {
    const y = ((90 - lat) / 180) * 512;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(1024, y);
    ctx.stroke();
  }

  const drawPoly = (coords: Array<[number, number]>, fill: string, stroke: string) => {
    ctx.beginPath();
    coords.forEach(([lon, lat], idx) => {
      const x = ((lon + 180) / 360) * 1024;
      const y = ((90 - lat) / 180) * 512;
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.2;
    ctx.stroke();
  };

  // Simplified continental outlines for geographic orientation
  // Eurasia / Asia
  drawPoly(
    [
      [10, 36], [30, 42], [45, 42], [60, 55], [90, 70], [140, 65], [170, 62],
      [142, 42], [122, 32], [108, 20], [100, 10], [88, 22], [77, 8], [68, 23],
      [55, 25], [40, 15], [32, 30], [10, 36],
    ],
    'rgba(15, 36, 62, 0.9)',
    'rgba(56, 189, 248, 0.35)',
  );
  // Africa
  drawPoly(
    [[-16, 16], [10, 35], [32, 31], [49, 11], [40, -10], [28, -33], [15, -30], [9, 4], [-12, 6]],
    'rgba(15, 36, 62, 0.85)',
    'rgba(56, 189, 248, 0.3)',
  );
  // Americas & Australia
  drawPoly(
    [[-165, 65], [-130, 68], [-65, 48], [-80, 25], [-98, 18], [-115, 32], [-125, 48]],
    'rgba(15, 36, 62, 0.82)',
    'rgba(56, 189, 248, 0.28)',
  );
  drawPoly(
    [[-78, 9], [-50, 2], [-36, -8], [-55, -35], [-70, -52], [-80, -18]],
    'rgba(15, 36, 62, 0.82)',
    'rgba(56, 189, 248, 0.28)',
  );
  drawPoly(
    [[114, -22], [132, -12], [152, -26], [145, -38], [116, -34]],
    'rgba(15, 36, 62, 0.82)',
    'rgba(56, 189, 248, 0.28)',
  );

  // India highlighted prominently in emerald/cyan intelligence tint
  drawPoly(
    [
      [68.2, 23.7], [70.5, 27.5], [74.5, 32.5], [77.5, 35.2], [79.5, 31.2],
      [84.5, 27.5], [88.5, 27.2], [95.0, 28.0], [93.0, 22.0], [88.3, 21.8],
      [84.8, 19.2], [80.3, 13.0], [77.5, 8.1], [75.8, 11.2], [73.0, 18.8], [70.0, 20.8],
    ],
    'rgba(16, 185, 129, 0.32)',
    'rgba(52, 211, 153, 0.95)',
  );

  // Maharashtra region highlight inside India
  drawPoly(
    [
      [72.7, 20.1], [74.5, 21.6], [78.5, 21.5], [80.6, 20.8], [79.5, 18.9],
      [76.8, 17.5], [74.1, 15.9], [73.1, 18.2],
    ],
    'rgba(6, 182, 212, 0.42)',
    'rgba(34, 211, 238, 1)',
  );

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const GlobeScene: React.FC<{
  cities: CityMetadata[];
  snapshotMap: Map<string, CityAirQualityData>;
  selectedCityId: string;
  onSelectCity: (id: string) => void;
  showParticles: boolean;
  showPollutionShell: boolean;
  reducedMotion: boolean;
  autoRotate: boolean;
}> = ({
  cities,
  snapshotMap,
  selectedCityId,
  onSelectCity,
  showParticles,
  showPollutionShell,
  reducedMotion,
  autoRotate,
}) => {
  const globeGroupRef = useRef<THREE.Group>(null);
  const particlesRef = useRef<THREE.Points>(null);

  const earthTexture = useMemo(() => createEarthTexture(), []);

  // Rotate globe initially so India (lon ~78.9E, lat ~21N) faces the camera
  const initialRotY = useMemo(() => -((78 + 180) * (Math.PI / 180)) + Math.PI / 2, []);

  const particlePositions = useMemo(() => {
    const count = 420;
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const r = 2.24 + (i % 7) * 0.035;
      const lat = 6 + ((i * 37) % 30);
      const lon = 68 + ((i * 53) % 28);
      const v = latLonToVector3(lat, lon, r);
      arr[i * 3] = v.x;
      arr[i * 3 + 1] = v.y;
      arr[i * 3 + 2] = v.z;
    }
    return arr;
  }, []);

  useFrame((_state, delta) => {
    if (!reducedMotion && autoRotate && globeGroupRef.current) {
      globeGroupRef.current.rotation.y += delta * 0.06;
    }
    if (!reducedMotion && particlesRef.current) {
      particlesRef.current.rotation.y += delta * 0.03;
    }
  });

  const radius = 2.05;

  return (
    <>
      <ambientLight intensity={0.85} />
      <directionalLight position={[5, 3, 5]} intensity={1.6} color="#e0f2fe" />
      <pointLight position={[-5, -3, 4]} intensity={0.7} color="#10b981" />

      {!reducedMotion && <Stars radius={40} depth={25} count={1400} factor={2.5} fade />}

      <group ref={globeGroupRef} rotation={[0.32, initialRotY, 0]}>
        {/* Earth Sphere */}
        <mesh>
          <sphereGeometry args={[radius, 64, 64]} />
          <meshStandardMaterial map={earthTexture} roughness={0.65} metalness={0.18} />
        </mesh>

        {/* Atmospheric Fresnel-like Glow Shell */}
        <mesh>
          <sphereGeometry args={[radius * 1.035, 48, 48]} />
          <meshBasicMaterial color="#22d3ee" transparent opacity={0.09} side={THREE.BackSide} />
        </mesh>

        {/* Optional Pollution Aerosol Layer */}
        {showPollutionShell && (
          <mesh>
            <sphereGeometry args={[radius * 1.06, 48, 48]} />
            <meshBasicMaterial color="#f59e0b" transparent opacity={0.07} wireframe />
          </mesh>
        )}

        {/* Atmospheric particles over India */}
        {showParticles && (
          <points ref={particlesRef}>
            <bufferGeometry>
              <bufferAttribute
                attach="attributes-position"
                args={[particlePositions, 3]}
              />
            </bufferGeometry>
            <pointsMaterial size={0.035} color="#34d399" transparent opacity={0.75} />
          </points>
        )}

        {/* 21 Selectable City Markers */}
        {cities.map((city) => {
          const snap = snapshotMap.get(city.id);
          const aqi = snap?.cpcbAqi.aqi ?? null;
          const meta = getCategoryMeta(snap?.cpcbAqi.category);
          const isSelected = city.id === selectedCityId;
          const pos = latLonToVector3(city.latitude, city.longitude, radius + 0.03);
          const markerColor = aqi !== null ? meta.colorHex : '#38bdf8';

          return (
            <group key={city.id} position={pos}>
              <mesh
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectCity(city.id);
                }}
              >
                <sphereGeometry args={[isSelected ? 0.055 : city.isMaharashtra ? 0.038 : 0.032, 16, 16]} />
                <meshBasicMaterial color={markerColor} />
              </mesh>
              {isSelected && (
                <Html distanceFactor={6} position={[0, 0.09, 0]} center>
                  <div className="px-2.5 py-1 rounded-lg bg-slate-950/90 border border-cyan-400/60 text-[11px] font-medium text-white whitespace-nowrap shadow-xl pointer-events-none">
                    {city.name} • {aqi !== null ? `AQI ${aqi}` : 'Live'}
                  </div>
                </Html>
              )}
            </group>
          );
        })}
      </group>

      <OrbitControls enablePan={false} minDistance={2.8} maxDistance={6.5} enableDamping />
    </>
  );
};

export const EarthGlobe3D: React.FC<EarthGlobe3DProps> = ({
  cities,
  snapshots,
  selectedCityId,
  onSelectCity,
  heightClass = 'h-[420px]',
}) => {
  const { reducedMotion, lowPower3d } = useApp();
  const [showParticles, setShowParticles] = useState(true);
  const [showPollutionShell, setShowPollutionShell] = useState(false);
  const [autoRotate, setAutoRotate] = useState(true);
  const [webglReady, setWebglReady] = useState(false);

  useEffect(() => {
    try {
      const c = document.createElement('canvas');
      setWebglReady(Boolean(c.getContext('webgl2') || c.getContext('webgl')));
    } catch {
      setWebglReady(false);
    }
  }, []);

  const snapshotMap = useMemo(() => {
    const map = new Map<string, CityAirQualityData>();
    snapshots.forEach((s) => map.set(s.city.id, s));
    return map;
  }, [snapshots]);

  const use3d = webglReady && !lowPower3d;

  return (
    <div className="glass-card rounded-2xl overflow-hidden flex flex-col">
      <div className="px-4 py-3 border-b border-slate-800/80 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Globe className="w-4 h-4 text-cyan-400" aria-hidden="true" />
          <span className="text-sm font-semibold text-slate-100">
            Interactive 3D Earth • India & Maharashtra Intelligence
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowParticles((v) => !v)}
            className={`px-2.5 py-1 rounded-lg text-xs border transition-colors ${
              showParticles
                ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                : 'bg-slate-900 border-slate-700 text-slate-300'
            }`}
          >
            Atmospheric Particles
          </button>
          <button
            type="button"
            onClick={() => setShowPollutionShell((v) => !v)}
            className={`px-2.5 py-1 rounded-lg text-xs border transition-colors inline-flex items-center gap-1 ${
              showPollutionShell
                ? 'bg-amber-500/20 border-amber-400/50 text-amber-200'
                : 'bg-slate-900 border-slate-700 text-slate-300'
            }`}
          >
            <Layers className="w-3 h-3" aria-hidden="true" />
            Aerosol Grid Layer
          </button>
          <button
            type="button"
            onClick={() => setAutoRotate((v) => !v)}
            className="px-2.5 py-1 rounded-lg text-xs bg-slate-900 border border-slate-700 text-slate-300 hover:border-cyan-400 inline-flex items-center gap-1"
          >
            <RotateCcw className="w-3 h-3" aria-hidden="true" />
            {autoRotate ? 'Pause Spin' : 'Auto Spin'}
          </button>
        </div>
      </div>

      <div className={`relative w-full ${heightClass} bg-[#030712]`}>
        {use3d ? (
          <Canvas camera={{ position: [0, 0.3, 4.1], fov: 42 }} dpr={[1, 1.5]}>
            <GlobeScene
              cities={cities}
              snapshotMap={snapshotMap}
              selectedCityId={selectedCityId}
              onSelectCity={onSelectCity}
              showParticles={showParticles}
              showPollutionShell={showPollutionShell}
              reducedMotion={reducedMotion}
              autoRotate={autoRotate}
            />
          </Canvas>
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center">
            <p className="text-sm text-cyan-300 font-medium mb-3">
              Low-Power / Accessible Globe View (Select any city marker below)
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 max-h-72 overflow-y-auto w-full">
              {cities.map((c) => {
                const snap = snapshotMap.get(c.id);
                const aqi = snap?.cpcbAqi.aqi;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => onSelectCity(c.id)}
                    className={`px-3 py-2 rounded-xl text-left border text-xs ${
                      c.id === selectedCityId
                        ? 'bg-cyan-500/20 border-cyan-400 text-white'
                        : 'bg-slate-900/80 border-slate-800 text-slate-300'
                    }`}
                  >
                    <div className="font-semibold">{c.name}</div>
                    <div className="text-[11px] text-slate-400">
                      {c.state} • {aqi !== null && aqi !== undefined ? `AQI ${aqi}` : 'Select'}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
          <div className="px-3 py-1.5 rounded-xl bg-slate-950/80 border border-slate-800 text-[11px] text-slate-300 backdrop-blur">
            Drag to rotate • Scroll/Pinch to zoom • Click a glowing city dot to inspect
          </div>
          <div className="flex flex-wrap gap-1.5 pointer-events-auto">
            {['pune', 'mumbai', 'delhi', 'nagpur', 'bengaluru'].map((quickId) => {
              const city = cities.find((c) => c.id === quickId);
              if (!city) return null;
              return (
                <button
                  key={quickId}
                  type="button"
                  onClick={() => onSelectCity(quickId)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-colors ${
                    selectedCityId === quickId
                      ? 'bg-cyan-500/25 border-cyan-400 text-cyan-100'
                      : 'bg-slate-950/80 border-slate-700 text-slate-300 hover:border-cyan-400/60'
                  }`}
                >
                  {city.name}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
