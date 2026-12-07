import React, { Component, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { ContactShadows, Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import gsap from 'gsap';
import { BurgerHeroFallback } from './BurgerHeroFallback';

interface BurgerHero3DProps {
  exploded: boolean;
  scrollProgress: number;
  activeHighlight?: string | null;
}

// Procedural Canvas Textures (100% offline, zero external URLs)
function createBriocheTopTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0.0, '#9c5218');
  grad.addColorStop(0.25, '#c46f21');
  grad.addColorStop(0.55, '#df8f34');
  grad.addColorStop(0.85, '#e8a852');
  grad.addColorStop(1.0, '#f3cb85');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle baked pore texture
  for (let i = 0; i < 1800; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = Math.random() * 2.2;
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(95, 42, 8, 0.14)' : 'rgba(255, 224, 165, 0.12)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createPattyTexture(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#472415';
  ctx.fillRect(0, 0, 512, 512);

  // Savory meat grain speckles
  for (let i = 0; i < 4500; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = 1 + Math.random() * 3.5;
    const palette = ['#2d140a', '#5e311d', '#733e24', '#381b0f'];
    ctx.fillStyle = palette[Math.floor(Math.random() * palette.length)];
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Diagonal char grill marks
  ctx.strokeStyle = 'rgba(18, 7, 4, 0.72)';
  ctx.lineWidth = 18;
  for (let i = -512; i < 1024; i += 88) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 512, 512);
    ctx.stroke();
  }

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const bumpMap = new THREE.CanvasTexture(canvas);
  return { map, bumpMap };
}

function createTomatoTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  const cx = 256;
  const cy = 256;

  const rad = ctx.createRadialGradient(cx, cy, 20, cx, cy, 256);
  rad.addColorStop(0, '#e85d4a');
  rad.addColorStop(0.35, '#c92a22');
  rad.addColorStop(0.85, '#b11f18');
  rad.addColorStop(1, '#851510');
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, 512, 512);

  // Seed pockets
  for (let s = 0; s < 6; s++) {
    const angle = (s * Math.PI * 2) / 6;
    const px = cx + Math.cos(angle) * 115;
    const py = cy + Math.sin(angle) * 115;
    ctx.fillStyle = 'rgba(150, 20, 14, 0.75)';
    ctx.beginPath();
    ctx.ellipse(px, py, 52, 34, angle, 0, Math.PI * 2);
    ctx.fill();

    // Seeds
    ctx.fillStyle = '#f6d67a';
    for (let k = 0; k < 5; k++) {
      const sx = px + (Math.random() - 0.5) * 44;
      const sy = py + (Math.random() - 0.5) * 28;
      ctx.beginPath();
      ctx.ellipse(sx, sy, 6, 3.5, angle + k * 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const SesameSeeds: React.FC<{ count?: number }> = ({ count = 78 }) => {
  const meshRef = useRef<THREE.InstancedMesh>(null);

  const transforms = useMemo(() => {
    const arr: { pos: THREE.Vector3; quat: THREE.Quaternion; scale: THREE.Vector3 }[] = [];
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    const up = new THREE.Vector3(0, 1, 0);

    for (let i = 0; i < count; i++) {
      const t = (i + 0.5) / count;
      const phi = Math.acos(1 - t * 0.68); // Upper dome distribution
      const theta = goldenAngle * i;

      const rx = 1.62;
      const ry = 0.88;
      const x = rx * Math.sin(phi) * Math.cos(theta);
      const z = rx * Math.sin(phi) * Math.sin(theta);
      const y = ry * Math.cos(phi) - 0.06;

      const normal = new THREE.Vector3(x / (rx * rx), y / (ry * ry), z / (rx * rx)).normalize();
      const quat = new THREE.Quaternion().setFromUnitVectors(up, normal);
      const spin = new THREE.Quaternion().setFromAxisAngle(normal, theta * 1.7);
      quat.premultiply(spin);

      arr.push({
        pos: new THREE.Vector3(x, y, z).addScaledVector(normal, 0.02),
        quat,
        scale: new THREE.Vector3(0.055, 0.022, 0.032),
      });
    }
    return arr;
  }, [count]);

  useEffect(() => {
    const inst = meshRef.current;
    if (!inst) return;
    const dummy = new THREE.Object3D();
    transforms.forEach((tr, idx) => {
      dummy.position.copy(tr.pos);
      dummy.quaternion.copy(tr.quat);
      dummy.scale.copy(tr.scale);
      dummy.updateMatrix();
      inst.setMatrixAt(idx, dummy.matrix);
    });
    inst.instanceMatrix.needsUpdate = true;
  }, [transforms]);

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, count]} castShadow>
      <sphereGeometry args={[1, 10, 8]} />
      <meshStandardMaterial color="#f7e5b7" roughness={0.42} metalness={0.02} />
    </instancedMesh>
  );
};

const BurgerAssembly: React.FC<{
  exploded: boolean;
  scrollProgress: number;
  activeHighlight?: string | null;
}> = ({ exploded, scrollProgress, activeHighlight }) => {
  const rootRef = useRef<THREE.Group>(null);
  const pointerTarget = useRef({ x: 0, y: 0 });
  const animState = useRef({ explode: exploded ? 1 : 0 });

  // Layer refs
  const topBunRef = useRef<THREE.Group>(null);
  const lettuceRef = useRef<THREE.Group>(null);
  const tomatoRef = useRef<THREE.Group>(null);
  const onionRef = useRef<THREE.Group>(null);
  const cheeseRef = useRef<THREE.Mesh>(null);
  const sauceRef = useRef<THREE.Mesh>(null);
  const pattyRef = useRef<THREE.Mesh>(null);
  const bottomBunRef = useRef<THREE.Mesh>(null);

  // Smooth GSAP tween whenever exploded prop toggles
  useEffect(() => {
    gsap.to(animState.current, {
      explode: exploded ? 1 : 0,
      duration: 1.25,
      ease: 'power3.inOut',
    });
  }, [exploded]);

  // Subtle pointer tilt listener across window for smooth desktop feel
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      pointerTarget.current.x = (e.clientX / window.innerWidth - 0.5) * 2;
      pointerTarget.current.y = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, []);

  // Textures & custom geometries
  const topBunTex = useMemo(() => createBriocheTopTexture(), []);
  const pattyTex = useMemo(() => createPattyTexture(), []);
  const tomatoTex = useMemo(() => createTomatoTexture(), []);

  const topBunGeometry = useMemo(() => {
    const pts: THREE.Vector2[] = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(1.56, 0),
      new THREE.Vector2(1.66, 0.08),
      new THREE.Vector2(1.64, 0.25),
      new THREE.Vector2(1.42, 0.52),
      new THREE.Vector2(0.96, 0.74),
      new THREE.Vector2(0.42, 0.84),
      new THREE.Vector2(0, 0.86),
    ];
    return new THREE.LatheGeometry(pts, 48);
  }, []);

  const bottomBunGeometry = useMemo(() => {
    const pts: THREE.Vector2[] = [
      new THREE.Vector2(0, -0.24),
      new THREE.Vector2(1.42, -0.24),
      new THREE.Vector2(1.56, -0.14),
      new THREE.Vector2(1.62, 0.04),
      new THREE.Vector2(1.58, 0.14),
      new THREE.Vector2(0, 0.14),
    ];
    return new THREE.LatheGeometry(pts, 48);
  }, []);

  // Ruffled organic oakleaf lettuce geometry
  const lettuceGeometry = useMemo(() => {
    const geo = new THREE.CylinderGeometry(1.78, 1.72, 0.07, 64, 4);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const r = Math.sqrt(x * x + z * z);
      const angle = Math.atan2(z, x);
      const edgeFactor = Math.max(0, (r - 0.55) / 1.25);
      const wave =
        Math.sin(angle * 9) * 0.14 * edgeFactor +
        Math.cos(angle * 15 + 1.2) * 0.07 * edgeFactor;
      const radNoise = 1 + Math.sin(angle * 7) * 0.08 * edgeFactor;
      pos.setXYZ(i, x * radNoise, y + wave, z * radNoise);
    }
    geo.computeVertexNormals();
    return geo;
  }, []);

  // Melted cheddar slab with drooping draped corners
  const cheeseGeometry = useMemo(() => {
    const geo = new THREE.BoxGeometry(2.55, 0.11, 2.55, 22, 2, 22);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const cornerDist = Math.max(0, (Math.abs(x) + Math.abs(z) - 1.35) * 0.55);
      const droop = Math.pow(cornerDist, 1.8) * 0.34;
      const gentleRipple = Math.sin(x * 3.1) * Math.cos(z * 2.9) * 0.02;
      pos.setY(i, y - droop + gentleRipple);
    }
    geo.computeVertexNormals();
    return geo;
  }, []);

  // Organic thick flame-seared patty
  const pattyGeometry = useMemo(() => {
    const geo = new THREE.CylinderGeometry(1.62, 1.58, 0.44, 56, 6);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const angle = Math.atan2(z, x);
      const r = Math.sqrt(x * x + z * z);
      const bump =
        Math.sin(angle * 11 + y * 5) * 0.032 +
        Math.cos(angle * 17) * 0.022;
      const scale = r > 0.3 ? 1 + bump : 1;
      pos.setXYZ(i, x * scale, y + Math.sin(r * 4) * 0.014, z * scale);
    }
    geo.computeVertexNormals();
    return geo;
  }, []);

  // Golden Truffle Sauce swirl ribbon
  const sauceGeometry = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    const steps = 48;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const angle = t * Math.PI * 4.4;
      const radius = 0.22 + t * 1.1;
      pts.push(
        new THREE.Vector3(
          Math.cos(angle) * radius,
          Math.sin(t * Math.PI * 6) * 0.025,
          Math.sin(angle) * radius,
        ),
      );
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    return new THREE.TubeGeometry(curve, 72, 0.075, 12, false);
  }, []);

  useFrame((state, delta) => {
    const t = state.clock.getElapsedTime();
    // Combine user toggle + subtle scroll compression as you scroll down
    const scrollCompress = Math.min(1, scrollProgress * 1.4);
    const effectiveExplode = Math.max(0.05, animState.current.explode * (1 - scrollCompress * 0.72));

    // Root rotation: gentle auto-turntable + smooth pointer parallax
    if (rootRef.current) {
      const targetRotY = t * 0.22 + pointerTarget.current.x * 0.42;
      const targetRotX = 0.14 + pointerTarget.current.y * 0.22 - scrollProgress * 0.15;
      rootRef.current.rotation.y = THREE.MathUtils.lerp(rootRef.current.rotation.y, targetRotY, delta * 3.2);
      rootRef.current.rotation.x = THREE.MathUtils.lerp(rootRef.current.rotation.x, targetRotX, delta * 3.2);
      rootRef.current.position.y = Math.sin(t * 1.2) * 0.09 - scrollProgress * 0.35;
    }

    // Layer Y coordinates: assembled vs exploded
    const e = effectiveExplode;
    const bob = (phase: number) => Math.sin(t * 1.6 + phase) * 0.035 * e;

    if (topBunRef.current) {
      topBunRef.current.position.y = THREE.MathUtils.lerp(0.56, 1.52, e) + bob(0);
      topBunRef.current.rotation.z = Math.sin(t * 0.8) * 0.03 * e;
    }
    if (lettuceRef.current) {
      lettuceRef.current.position.y = THREE.MathUtils.lerp(0.46, 1.04, e) + bob(0.7);
      lettuceRef.current.rotation.y = t * 0.08 * e;
    }
    if (tomatoRef.current) {
      tomatoRef.current.position.y = THREE.MathUtils.lerp(0.34, 0.68, e) + bob(1.3);
    }
    if (onionRef.current) {
      onionRef.current.position.y = THREE.MathUtils.lerp(0.24, 0.36, e) + bob(1.9);
    }
    if (cheeseRef.current) {
      cheeseRef.current.position.y = THREE.MathUtils.lerp(0.14, 0.08, e) + bob(2.4);
      cheeseRef.current.rotation.y = Math.PI / 4 + Math.sin(t * 0.5) * 0.04 * e;
    }
    if (sauceRef.current) {
      sauceRef.current.position.y = THREE.MathUtils.lerp(0.05, -0.22, e) + bob(2.9);
    }
    if (pattyRef.current) {
      pattyRef.current.position.y = THREE.MathUtils.lerp(-0.18, -0.62, e) + bob(3.3);
    }
    if (bottomBunRef.current) {
      bottomBunRef.current.position.y = THREE.MathUtils.lerp(-0.56, -1.16, e) + bob(3.8);
    }
  });

  const highlightBoost = (name: string) => (activeHighlight === name ? 0.28 : 0);

  return (
    <group ref={rootRef} scale={0.96}>
      {/* 1. Top Brioche Bun + Sesame Seeds */}
      <group ref={topBunRef}>
        <mesh geometry={topBunGeometry} castShadow receiveShadow>
          <meshPhysicalMaterial
            map={topBunTex}
            roughness={0.28}
            clearcoat={0.48}
            clearcoatRoughness={0.22}
            emissive="#f59e0b"
            emissiveIntensity={highlightBoost('bun')}
          />
        </mesh>
        <SesameSeeds count={78} />
      </group>

      {/* 2. Crisp Ruffled Oakleaf Lettuce */}
      <group ref={lettuceRef}>
        <mesh geometry={lettuceGeometry} castShadow receiveShadow>
          <meshPhysicalMaterial
            color="#58b93a"
            roughness={0.38}
            clearcoat={0.18}
            emissive="#4ade80"
            emissiveIntensity={highlightBoost('lettuce')}
          />
        </mesh>
        <mesh geometry={lettuceGeometry} rotation={[0.04, 0.65, -0.03]} scale={[0.94, 1, 0.94]} position={[0, -0.04, 0]} castShadow>
          <meshPhysicalMaterial color="#3c9624" roughness={0.42} />
        </mesh>
      </group>

      {/* 3. Juicy Heirloom Tomato Slices */}
      <group ref={tomatoRef}>
        <mesh position={[-0.45, 0.02, 0.22]} rotation={[0.05, 0.2, -0.04]} castShadow receiveShadow>
          <cylinderGeometry args={[0.92, 0.92, 0.13, 36]} />
          <meshPhysicalMaterial
            map={tomatoTex}
            roughness={0.14}
            clearcoat={0.82}
            clearcoatRoughness={0.1}
            emissive="#ef4444"
            emissiveIntensity={highlightBoost('tomato')}
          />
        </mesh>
        <mesh position={[0.48, -0.02, -0.22]} rotation={[-0.04, -0.4, 0.05]} castShadow receiveShadow>
          <cylinderGeometry args={[0.88, 0.88, 0.13, 36]} />
          <meshPhysicalMaterial
            map={tomatoTex}
            roughness={0.14}
            clearcoat={0.82}
            clearcoatRoughness={0.1}
            emissive="#ef4444"
            emissiveIntensity={highlightBoost('tomato')}
          />
        </mesh>
      </group>

      {/* 4. Crisp Red Onion Rings */}
      <group ref={onionRef}>
        <mesh position={[-0.36, 0, 0.14]} rotation={[Math.PI / 2 + 0.05, 0, 0]} castShadow>
          <torusGeometry args={[0.68, 0.065, 16, 40]} />
          <meshPhysicalMaterial color="#a83279" roughness={0.22} clearcoat={0.55} />
        </mesh>
        <mesh position={[0.38, 0.03, -0.18]} rotation={[Math.PI / 2 - 0.06, 0.04, 0]} castShadow>
          <torusGeometry args={[0.56, 0.058, 16, 36]} />
          <meshPhysicalMaterial color="#c44d94" roughness={0.22} clearcoat={0.55} />
        </mesh>
        <mesh position={[0.05, -0.02, 0.32]} rotation={[Math.PI / 2, -0.05, 0]} castShadow>
          <torusGeometry args={[0.44, 0.05, 14, 32]} />
          <meshPhysicalMaterial color="#b23b82" roughness={0.22} clearcoat={0.55} />
        </mesh>
      </group>

      {/* 5. Melted Aged Cheddar Cheese */}
      <mesh ref={cheeseRef} geometry={cheeseGeometry} rotation={[0, Math.PI / 4, 0]} castShadow receiveShadow>
        <meshPhysicalMaterial
          color="#f7a81b"
          roughness={0.2}
          clearcoat={0.45}
          clearcoatRoughness={0.18}
          emissive="#f59e0b"
          emissiveIntensity={highlightBoost('cheese')}
        />
      </mesh>

      {/* 6. House Truffle Aioli Swirl */}
      <mesh ref={sauceRef} geometry={sauceGeometry} castShadow>
        <meshPhysicalMaterial
          color="#f5d59c"
          roughness={0.12}
          clearcoat={0.85}
          clearcoatRoughness={0.08}
          emissive="#fbbf24"
          emissiveIntensity={highlightBoost('sauce')}
        />
      </mesh>

      {/* 7. Flame-Seared Thick Patty */}
      <mesh ref={pattyRef} geometry={pattyGeometry} castShadow receiveShadow>
        <meshStandardMaterial
          map={pattyTex.map}
          bumpMap={pattyTex.bumpMap}
          bumpScale={0.05}
          roughness={0.55}
          metalness={0.05}
          emissive="#ea580c"
          emissiveIntensity={highlightBoost('patty')}
        />
      </mesh>

      {/* 8. Bottom Toasted Brioche Bun */}
      <mesh ref={bottomBunRef} geometry={bottomBunGeometry} castShadow receiveShadow>
        <meshPhysicalMaterial
          map={topBunTex}
          roughness={0.38}
          clearcoat={0.22}
          emissive="#f59e0b"
          emissiveIntensity={highlightBoost('bun')}
        />
      </mesh>
    </group>
  );
};

class WebGLErrorBoundary extends Component<
  { fallback: React.ReactNode; children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { fallback: React.ReactNode; children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

export const BurgerHero3D: React.FC<BurgerHero3DProps> = ({
  exploded,
  scrollProgress,
  activeHighlight,
}) => {
  const [canUseWebGL] = useState(() => {
    try {
      const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      const canvas = document.createElement('canvas');
      const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
      return !reduced && Boolean(gl);
    } catch {
      return false;
    }
  });

  if (!canUseWebGL) {
    return <BurgerHeroFallback exploded={exploded} />;
  }

  return (
    <WebGLErrorBoundary fallback={<BurgerHeroFallback exploded={exploded} />}>
      <div className="relative h-[390px] w-full sm:h-[480px] lg:h-[540px] cursor-grab active:cursor-grabbing">
        {/* Warm Radial Studio Glow behind 3D burger */}
        <div className="pointer-events-none absolute inset-6 rounded-full bg-[radial-gradient(circle_at_center,rgba(245,176,65,0.28)_0%,rgba(229,154,45,0.10)_42%,transparent_72%)] blur-2xl" />

        <Canvas
          shadows
          dpr={[1, 2]}
          camera={{ position: [0, 0.75, 5.65], fov: 37 }}
          gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        >
          {/* Studio Culinary Lighting */}
          <ambientLight intensity={0.62} color="#fff6e5" />
          <hemisphereLight args={['#ffd28c', '#2b160c', 0.85]} />

          {/* Key Golden Spotlight (upper-left) */}
          <spotLight
            position={[-4.5, 6.5, 4.5]}
            angle={0.48}
            penumbra={0.85}
            intensity={42}
            color="#ffcb77"
            castShadow
            shadow-mapSize-width={1024}
            shadow-mapSize-height={1024}
          />

          {/* Warm Orange Rim Light (carves edges against dark chocolate backdrop) */}
          <spotLight position={[4.5, 3.2, -4.2]} angle={0.6} penumbra={1} intensity={38} color="#ff7f2a" />

          {/* Soft Cream Fill Light */}
          <pointLight position={[3.8, -1.2, 4.2]} intensity={8} color="#fff1d6" />

          <BurgerAssembly
            exploded={exploded}
            scrollProgress={scrollProgress}
            activeHighlight={activeHighlight}
          />

          {/* Floating golden spice/herb motes */}
          <Sparkles count={28} scale={[4.4, 3.8, 3.2]} size={2.1} speed={0.35} opacity={0.55} color="#f5b041" />

          <ContactShadows
            position={[0, -1.78, 0]}
            opacity={0.58}
            scale={6.5}
            blur={2.4}
            far={3.5}
            color="#0c0603"
          />
        </Canvas>
      </div>
    </WebGLErrorBoundary>
  );
};

export default BurgerHero3D;
