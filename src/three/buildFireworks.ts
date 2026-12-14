import * as THREE from 'three';
import { TeamId } from '../data/questions';

export interface StadiumFireworks {
  update: (elapsed: number, dt: number, active: boolean, winner: TeamId | null) => void;
  dispose: () => void;
}

interface BurstState {
  origin: THREE.Vector3;
  age: number;
  maxAge: number;
  delay: number;
  velocities: Float32Array;
}

export function buildStadiumFireworks(scene: THREE.Scene): StadiumFireworks {
  const burstOrigins = [
    new THREE.Vector3(-24, 24, -46),
    new THREE.Vector3(24, 26, -46),
    new THREE.Vector3(0, 29, -38),
    new THREE.Vector3(-20, 25, 46),
    new THREE.Vector3(20, 27, 46),
  ];

  const particlesPerBurst = 48;
  const totalParticles = burstOrigins.length * particlesPerBurst;

  const positions = new Float32Array(totalParticles * 3);
  const colors = new Float32Array(totalParticles * 3);

  const geo = new THREE.BufferGeometry();
  const posAttr = new THREE.BufferAttribute(positions, 3);
  const colAttr = new THREE.BufferAttribute(colors, 3);
  posAttr.setUsage(THREE.DynamicDrawUsage);
  colAttr.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('position', posAttr);
  geo.setAttribute('color', colAttr);

  const mat = new THREE.PointsMaterial({
    size: 1.35,
    vertexColors: true,
    transparent: true,
    opacity: 0.95,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const points = new THREE.Points(geo, mat);
  points.visible = false;
  points.frustumCulled = false;
  scene.add(points);

  const bursts: BurstState[] = burstOrigins.map((origin, idx) => {
    const velocities = new Float32Array(particlesPerBurst * 3);
    for (let i = 0; i < particlesPerBurst; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const speed = 7 + Math.random() * 9;
      velocities[i * 3] = Math.sin(phi) * Math.cos(theta) * speed;
      velocities[i * 3 + 1] = Math.cos(phi) * speed + 2.5;
      velocities[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * speed;
    }
    return {
      origin,
      age: -idx * 0.45,
      maxAge: 2.1,
      delay: idx * 0.45,
      velocities,
    };
  });

  const cGold = new THREE.Color(0xfbbf24);
  const cWhite = new THREE.Color(0xf8fafc);
  const cRed = new THREE.Color(0xef4444);
  const cBlue = new THREE.Color(0x38bdf8);

  const update = (_elapsed: number, dt: number, active: boolean, winner: TeamId | null) => {
    if (!active) {
      points.visible = false;
      return;
    }
    points.visible = true;
    const teamColor = winner === 'blue' ? cBlue : cRed;

    for (let b = 0; b < bursts.length; b++) {
      const burst = bursts[b];
      burst.age += dt;
      if (burst.age > burst.maxAge) {
        burst.age = 0;
      }

      const t = burst.age;
      const baseIdx = b * particlesPerBurst;

      if (t < 0) {
        for (let i = 0; i < particlesPerBurst; i++) {
          const pIdx = (baseIdx + i) * 3;
          positions[pIdx] = 0;
          positions[pIdx + 1] = -50;
          positions[pIdx + 2] = 0;
        }
        continue;
      }

      const fade = Math.max(0, 1 - t / burst.maxAge);
      const drag = 1 - Math.min(0.65, t * 0.3);

      for (let i = 0; i < particlesPerBurst; i++) {
        const idx3 = i * 3;
        const pIdx = (baseIdx + i) * 3;

        positions[pIdx] = burst.origin.x + burst.velocities[idx3] * t * drag;
        positions[pIdx + 1] =
          burst.origin.y + burst.velocities[idx3 + 1] * t * drag - 4.2 * t * t;
        positions[pIdx + 2] = burst.origin.z + burst.velocities[idx3 + 2] * t * drag;

        const c = i % 3 === 0 ? cGold : i % 3 === 1 ? teamColor : cWhite;
        colors[pIdx] = c.r * fade;
        colors[pIdx + 1] = c.g * fade;
        colors[pIdx + 2] = c.b * fade;
      }
    }

    posAttr.needsUpdate = true;
    colAttr.needsUpdate = true;
  };

  return {
    update,
    dispose: () => {
      geo.dispose();
      mat.dispose();
    },
  };
}
