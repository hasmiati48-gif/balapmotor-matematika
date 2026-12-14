import * as THREE from 'three';
import { buildStadiumJumbotrons, StadiumJumbotrons } from './buildJumbotron';
import {
  createAsphaltTexture,
  createBannerTexture,
  createCheckeredTexture,
  createCurbTexture,
  createGrassTexture,
} from './textures';

export interface SupporterCrowd {
  bodyMesh: THREE.InstancedMesh;
  headMesh: THREE.InstancedMesh;
  flagMesh: THREE.InstancedMesh;
  basePositions: {
    x: number;
    y: number;
    z: number;
    phase: number;
    rotY: number;
    team: 'red' | 'blue';
    scale: number;
  }[];
  update: (elapsed: number, redCheer: number, blueCheer: number) => void;
}

export interface RefereeTower {
  update: (elapsed: number, verdictWave: number, tone: 'neutral' | 'red' | 'blue' | 'warn', isPaused: boolean) => void;
}

export interface StadiumTrack {
  curve: THREE.CatmullRomCurve3;
  trackLength: number;
  crowd: SupporterCrowd;
  jumbotrons: StadiumJumbotrons;
  referee: RefereeTower;
}

const _dummy = new THREE.Object3D();

/**
 * Generates an oval stadium circuit centered at (0, 0, 0):
 * Straightaways along X ([-52, +52]), wide sweeping curves at both ends (radius ~38).
 */
export function createStadiumCurve(): THREE.CatmullRomCurve3 {
  const pts: THREE.Vector3[] = [];
  const straightHalf = 54;
  const radius = 38;
  const curveSteps = 16;

  // Right semicircle (X = +straightHalf .. +straightHalf + radius)
  for (let i = 0; i <= curveSteps; i++) {
    const a = -Math.PI / 2 + (i / curveSteps) * Math.PI;
    pts.push(
      new THREE.Vector3(
        straightHalf + Math.cos(a) * radius,
        0,
        Math.sin(a) * radius
      )
    );
  }

  // Left semicircle (X = -straightHalf .. -straightHalf - radius)
  for (let i = 0; i <= curveSteps; i++) {
    const a = Math.PI / 2 + (i / curveSteps) * Math.PI;
    pts.push(
      new THREE.Vector3(
        -straightHalf + Math.cos(a) * radius,
        0,
        Math.sin(a) * radius
      )
    );
  }

  // Close loop cleanly
  return new THREE.CatmullRomCurve3(pts, true, 'catmullrom', 0.25);
}

function buildTrackRibbon(
  curve: THREE.CatmullRomCurve3,
  width: number,
  segments: number,
  yOffset: number
): THREE.BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const up = new THREE.Vector3(0, 1, 0);

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const p = curve.getPointAt(t);
    const tan = curve.getTangentAt(t).normalize();
    const right = new THREE.Vector3().crossVectors(tan, up).normalize();

    const leftPt = p.clone().addScaledVector(right, -width / 2);
    const rightPt = p.clone().addScaledVector(right, width / 2);

    positions.push(leftPt.x, yOffset, leftPt.z);
    positions.push(rightPt.x, yOffset, rightPt.z);

    normals.push(0, 1, 0, 0, 1, 0);
    uvs.push(0, t);
    uvs.push(1, t);

    if (i < segments) {
      const base = i * 2;
      indices.push(base, base + 1, base + 2);
      indices.push(base + 1, base + 3, base + 2);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}

function buildOffsetCurbRibbon(
  curve: THREE.CatmullRomCurve3,
  lateralOffset: number,
  curbWidth: number,
  segments: number,
  yOffset: number
): THREE.BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const up = new THREE.Vector3(0, 1, 0);

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const p = curve.getPointAt(t);
    const tan = curve.getTangentAt(t).normalize();
    const right = new THREE.Vector3().crossVectors(tan, up).normalize();

    const innerPt = p.clone().addScaledVector(right, lateralOffset - curbWidth / 2);
    const outerPt = p.clone().addScaledVector(right, lateralOffset + curbWidth / 2);

    positions.push(innerPt.x, yOffset, innerPt.z);
    positions.push(outerPt.x, yOffset, outerPt.z);

    normals.push(0, 1, 0, 0, 1, 0);
    uvs.push(0, t);
    uvs.push(1, t);

    if (i < segments) {
      const base = i * 2;
      indices.push(base, base + 1, base + 2);
      indices.push(base + 1, base + 3, base + 2);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}

export function buildStadium(scene: THREE.Scene, maxAnisotropy: number): StadiumTrack {
  const curve = createStadiumCurve();
  const trackLength = curve.getLength();

  // 1. Expansive Ground Terrain extending far to horizon fog (no boxed void)
  const grassTex = createGrassTexture(maxAnisotropy);
  const groundMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(900, 900),
    new THREE.MeshStandardMaterial({
      map: grassTex,
      roughness: 0.92,
      metalness: 0.02,
    })
  );
  groundMesh.rotation.x = -Math.PI / 2;
  groundMesh.position.y = -0.02;
  groundMesh.receiveShadow = true;
  scene.add(groundMesh);

  // Subtle infield plaza emblem pad
  const infieldPad = new THREE.Mesh(
    new THREE.BoxGeometry(92, 0.14, 54),
    new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.8,
      metalness: 0.1,
    })
  );
  infieldPad.position.set(0, 0.05, 0);
  infieldPad.receiveShadow = true;
  scene.add(infieldPad);

  // Central stadium banner billboard in infield
  const centerBannerTex = createBannerTexture(
    'INFORMATIKA GP',
    'PERANGKAT KERAS KOMPUTER',
    '#0f172a',
    '#f59e0b',
    maxAnisotropy
  );
  const centerBoard = new THREE.Mesh(
    new THREE.PlaneGeometry(54, 13.5),
    new THREE.MeshStandardMaterial({ map: centerBannerTex, roughness: 0.5 })
  );
  centerBoard.rotation.x = -Math.PI / 2;
  centerBoard.position.set(0, 0.14, 0);
  scene.add(centerBoard);

  // 2. Asphalt Track Ribbon + Red/Blue Curbing
  const trackWidth = 14.5;
  const asphaltTex = createAsphaltTexture(maxAnisotropy);
  const trackMat = new THREE.MeshStandardMaterial({
    map: asphaltTex,
    roughness: 0.78,
    metalness: 0.05,
  });
  const trackMesh = new THREE.Mesh(buildTrackRibbon(curve, trackWidth, 260, 0.02), trackMat);
  trackMesh.receiveShadow = true;
  scene.add(trackMesh);

  const redCurbTex = createCurbTexture(maxAnisotropy, '#ef4444');
  const blueCurbTex = createCurbTexture(maxAnisotropy, '#0ea5e9');
  const outerCurb = new THREE.Mesh(
    buildOffsetCurbRibbon(curve, trackWidth / 2 + 0.65, 1.3, 260, 0.03),
    new THREE.MeshStandardMaterial({ map: redCurbTex, roughness: 0.65 })
  );
  const innerCurb = new THREE.Mesh(
    buildOffsetCurbRibbon(curve, -(trackWidth / 2 + 0.65), 1.3, 260, 0.03),
    new THREE.MeshStandardMaterial({ map: blueCurbTex, roughness: 0.65 })
  );
  outerCurb.receiveShadow = true;
  innerCurb.receiveShadow = true;
  scene.add(outerCurb, innerCurb);

  // 3. Start/Finish Line + Overhead Race Gantry at t = 0.75 (South straight, facing +X, or t=0.25 North straight)
  // Let's check tangent at t = 0.25 -> Z = +38 (South straight, going -X) and t = 0.75 -> Z = -38 (North straight, going +X).
  // Placing Start/Finish at t = 0.75 (X = 0, Z = -38, moving +X) makes starting camera view super iconic!
  const startT = 0.75;
  const startPt = curve.getPointAt(startT);
  const startTan = curve.getTangentAt(startT).normalize();
  const startAngle = Math.atan2(startTan.x, startTan.z);

  const gantryGroup = new THREE.Group();
  gantryGroup.position.set(startPt.x, 0, startPt.z);
  gantryGroup.rotation.y = startAngle;
  scene.add(gantryGroup);

  const checkeredTex = createCheckeredTexture(maxAnisotropy);
  const finishStrip = new THREE.Mesh(
    new THREE.PlaneGeometry(trackWidth, 3.2),
    new THREE.MeshStandardMaterial({
      map: checkeredTex,
      roughness: 0.6,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  finishStrip.rotation.x = -Math.PI / 2;
  finishStrip.position.y = 0.04;
  gantryGroup.add(finishStrip);

  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    metalness: 0.85,
    roughness: 0.3,
  });

  const pillarL = new THREE.Mesh(new THREE.BoxGeometry(0.9, 9.2, 0.9), steelMat);
  pillarL.position.set(-trackWidth / 2 - 1.1, 4.6, 0);
  pillarL.castShadow = true;
  const pillarR = pillarL.clone();
  pillarR.position.x = trackWidth / 2 + 1.1;
  gantryGroup.add(pillarL, pillarR);

  const gantryHeaderTex = createBannerTexture(
    'MOTOQUIZ INFORMATIKA',
    'START · FINISH LINE',
    '#0f172a',
    '#22d3ee',
    maxAnisotropy
  );
  const gantryBridge = new THREE.Mesh(
    new THREE.BoxGeometry(trackWidth + 3.2, 2.6, 1.1),
    [
      steelMat,
      steelMat,
      steelMat,
      steelMat,
      new THREE.MeshStandardMaterial({ map: gantryHeaderTex, roughness: 0.4 }),
      new THREE.MeshStandardMaterial({ map: gantryHeaderTex, roughness: 0.4 }),
    ]
  );
  gantryBridge.position.set(0, 8.2, 0);
  gantryBridge.castShadow = true;
  gantryGroup.add(gantryBridge);

  // 4. Grandstands (North Stand = Tim Merah, South Stand = Tim Biru, plus East/West curve stands)
  const concreteMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.85,
    metalness: 0.1,
  });
  const redStandMat = new THREE.MeshStandardMaterial({
    color: 0x991b1b,
    roughness: 0.6,
    metalness: 0.15,
  });
  const blueStandMat = new THREE.MeshStandardMaterial({
    color: 0x075985,
    roughness: 0.6,
    metalness: 0.15,
  });

  const spectatorPositions: SupporterCrowd['basePositions'] = [];

  // Helper to build a long tiered grandstand along Z = standZ
  const buildLongGrandstand = (
    standZ: number,
    facingSign: number, // +1 faces +Z, -1 faces -Z
    team: 'red' | 'blue',
    standMat: THREE.Material,
    bannerTitle: string,
    bannerSub: string,
    bannerBg: string,
    bannerAccent: string
  ) => {
    const standWidth = 104;
    const tiers = 6;
    const tierDepth = 2.2;
    const tierHeight = 1.45;

    for (let t = 0; t < tiers; t++) {
      const y = t * tierHeight + tierHeight / 2;
      const z = standZ - facingSign * (t * tierDepth);
      const step = new THREE.Mesh(
        new THREE.BoxGeometry(standWidth, tierHeight, tierDepth),
        t % 2 === 0 ? concreteMat : standMat
      );
      step.position.set(0, y, z);
      step.castShadow = true;
      step.receiveShadow = true;
      scene.add(step);

      // Populate dense rows of supporters on each tier!
      const countPerRow = 48;
      for (let c = 0; c < countPerRow; c++) {
        const x = -standWidth / 2 + 2.2 + (c / (countPerRow - 1)) * (standWidth - 4.4);
        const jitterX = (Math.sin(c * 13.7 + t * 5.1) * 0.35);
        const jitterZ = (Math.cos(c * 7.3 + t * 3.9) * 0.25);
        spectatorPositions.push({
          x: x + jitterX,
          y: (t + 1) * tierHeight,
          z: z + jitterZ,
          phase: Math.random() * Math.PI * 2,
          rotY: facingSign > 0 ? 0 : Math.PI,
          team,
          scale: 0.88 + Math.random() * 0.24,
        });
      }
    }

    // Back wall + Team Canopy Roof
    const backZ = standZ - facingSign * (tiers * tierDepth + 0.6);
    const backWall = new THREE.Mesh(
      new THREE.BoxGeometry(standWidth + 2, tiers * tierHeight + 3.5, 1.2),
      concreteMat
    );
    backWall.position.set(0, (tiers * tierHeight + 3.5) / 2, backZ);
    scene.add(backWall);

    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(standWidth + 3, 0.6, tiers * tierDepth + 4),
      standMat
    );
    roof.position.set(
      0,
      tiers * tierHeight + 3.8,
      standZ - facingSign * ((tiers * tierDepth) / 2)
    );
    roof.rotation.x = facingSign * 0.08;
    scene.add(roof);

    // Giant Team Banner across the stand roof fascia
    const bTex = createBannerTexture(bannerTitle, bannerSub, bannerBg, bannerAccent, maxAnisotropy);
    const fascia = new THREE.Mesh(
      new THREE.PlaneGeometry(standWidth - 8, 3.2),
      new THREE.MeshStandardMaterial({ map: bTex, roughness: 0.4 })
    );
    fascia.position.set(
      0,
      tiers * tierHeight + 3.8,
      standZ + facingSign * 1.9
    );
    fascia.rotation.y = facingSign > 0 ? 0 : Math.PI;
    scene.add(fascia);
  };

  // North Stand (Z = -52, faces +Z toward the track) -> TIM MERAH Supporters
  buildLongGrandstand(
    -52,
    1,
    'red',
    redStandMat,
    'GARUDA TURBO · TIM MERAH',
    'SUPORTER TRIBUN UTARA · #01',
    '#450a0a',
    '#f59e0b'
  );

  // South Stand (Z = +52, faces -Z toward the track) -> TIM BIRU Supporters
  buildLongGrandstand(
    52,
    -1,
    'blue',
    blueStandMat,
    'SIBER KILAT · TIM BIRU',
    'SUPORTER TRIBUN SELATAN · #02',
    '#082f49',
    '#22d3ee'
  );

  // East & West Curved End-Bowl Bleachers with mixed team supporters (Red on North half, Blue on South half)
  const buildCurveStand = (centerX: number, dirSign: number) => {
    const arcRadius = 52;
    const tiers = 5;
    for (let t = 0; t < tiers; t++) {
      const r = arcRadius + t * 2.2;
      const y = t * 1.35 + 0.675;
      const segments = 16;
      for (let s = 0; s < segments; s++) {
        const a0 = -Math.PI / 2 + (s / segments) * Math.PI;
        const a1 = -Math.PI / 2 + ((s + 1) / segments) * Math.PI;
        const aMid = (a0 + a1) / 2;
        const blockX = centerX + dirSign * Math.cos(aMid) * r;
        const blockZ = Math.sin(aMid) * r;
        const arcLen = (Math.PI * r) / segments + 0.4;
        const team: 'red' | 'blue' = blockZ < 0 ? 'red' : 'blue';

        const block = new THREE.Mesh(
          new THREE.BoxGeometry(2.3, 1.35, arcLen),
          t % 2 === 0 ? concreteMat : team === 'red' ? redStandMat : blueStandMat
        );
        block.position.set(blockX, y, blockZ);
        block.rotation.y = dirSign > 0 ? -aMid : Math.PI + aMid;
        block.receiveShadow = true;
        scene.add(block);

        // Add 3 spectators per curve block
        for (let k = -1; k <= 1; k++) {
          const ak = aMid + (k * 0.045);
          const sx = centerX + dirSign * Math.cos(ak) * r;
          const sz = Math.sin(ak) * r;
          spectatorPositions.push({
            x: sx,
            y: (t + 1) * 1.35,
            z: sz,
            phase: Math.random() * Math.PI * 2,
            rotY: Math.atan2(centerX - sx, -sz),
            team,
            scale: 0.88 + Math.random() * 0.22,
          });
        }
      }
    }
  };

  buildCurveStand(54, 1);
  buildCurveStand(-54, -1);

  // 5. Stadium Floodlight Towers at 4 corners
  const towerPositions = [
    [-76, -68],
    [76, -68],
    [-76, 68],
    [76, 68],
  ];
  const poleMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    metalness: 0.8,
    roughness: 0.35,
  });
  const lampMat = new THREE.MeshBasicMaterial({ color: 0xfef9c3 });

  towerPositions.forEach(([tx, tz]) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.85, 26, 8), poleMat);
    pole.position.set(tx, 13, tz);
    scene.add(pole);

    const head = new THREE.Mesh(new THREE.BoxGeometry(6.5, 2.8, 1.2), poleMat);
    head.position.set(tx, 26, tz);
    head.lookAt(0, 0, 0);
    scene.add(head);

    const bulbs = new THREE.Mesh(new THREE.PlaneGeometry(5.8, 2.1), lampMat);
    bulbs.position.set(0, 0, 0.65);
    head.add(bulbs);
  });

  // 6. InstancedMesh Supporters (Torso + Head + Team Flag) — Total ~860 animated spectators!
  const totalSpecs = spectatorPositions.length;
  const bodyGeo = new THREE.CapsuleGeometry(0.28, 0.42, 4, 6);
  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.75,
    metalness: 0.05,
  });
  const bodyMesh = new THREE.InstancedMesh(bodyGeo, bodyMat, totalSpecs);
  bodyMesh.frustumCulled = false;

  const headGeo = new THREE.SphereGeometry(0.18, 8, 8);
  const headMat = new THREE.MeshStandardMaterial({
    color: 0xf1c27d,
    roughness: 0.7,
    metalness: 0.02,
  });
  const headMesh = new THREE.InstancedMesh(headGeo, headMat, totalSpecs);
  headMesh.frustumCulled = false;

  const flagGeo = new THREE.BoxGeometry(0.06, 0.55, 0.36);
  const flagMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.5,
  });
  const flagMesh = new THREE.InstancedMesh(flagGeo, flagMat, totalSpecs);
  flagMesh.frustumCulled = false;

  const redPalette = [new THREE.Color(0xef4444), new THREE.Color(0xdc2626), new THREE.Color(0xf59e0b), new THREE.Color(0xfef2f2)];
  const bluePalette = [new THREE.Color(0x0ea5e9), new THREE.Color(0x0284c7), new THREE.Color(0x22d3ee), new THREE.Color(0xf0f9ff)];
  const skinPalette = [new THREE.Color(0xf5cfa0), new THREE.Color(0xe0ac69), new THREE.Color(0xc68642), new THREE.Color(0x8d5524)];

  spectatorPositions.forEach((spec, idx) => {
    const palette = spec.team === 'red' ? redPalette : bluePalette;
    bodyMesh.setColorAt(idx, palette[idx % palette.length]);
    headMesh.setColorAt(idx, skinPalette[idx % skinPalette.length]);
    flagMesh.setColorAt(idx, spec.team === 'red' ? redPalette[0] : bluePalette[0]);
  });

  if (bodyMesh.instanceColor) bodyMesh.instanceColor.needsUpdate = true;
  if (headMesh.instanceColor) headMesh.instanceColor.needsUpdate = true;
  if (flagMesh.instanceColor) flagMesh.instanceColor.needsUpdate = true;

  scene.add(bodyMesh, headMesh, flagMesh);

  const updateCrowd = (elapsed: number, redCheer: number, blueCheer: number) => {
    for (let i = 0; i < totalSpecs; i++) {
      const s = spectatorPositions[i];
      const cheer = s.team === 'red' ? redCheer : blueCheer;
      const bounceSpeed = 3.2 + cheer * 9.5;
      const bounceAmp = 0.08 + cheer * 0.42;
      const jump = Math.max(0, Math.sin(elapsed * bounceSpeed + s.phase)) * bounceAmp;

      // Body
      _dummy.position.set(s.x, s.y + 0.45 * s.scale + jump, s.z);
      _dummy.rotation.set(0, s.rotY, 0);
      _dummy.scale.setScalar(s.scale);
      _dummy.updateMatrix();
      bodyMesh.setMatrixAt(i, _dummy.matrix);

      // Head
      _dummy.position.set(s.x, s.y + 1.02 * s.scale + jump, s.z);
      _dummy.rotation.set(0, s.rotY, 0);
      _dummy.scale.setScalar(s.scale);
      _dummy.updateMatrix();
      headMesh.setMatrixAt(i, _dummy.matrix);

      // Waving Flag (only ~45% hold flags cleanly, others scale 0 or wave hands)
      if (i % 2 === 0) {
        const wave = Math.sin(elapsed * (5 + cheer * 12) + s.phase) * (0.25 + cheer * 0.6);
        _dummy.position.set(s.x + 0.34, s.y + 1.25 * s.scale + jump, s.z);
        _dummy.rotation.set(wave, s.rotY, wave * 0.5);
        _dummy.scale.setScalar(s.scale);
      } else {
        _dummy.position.set(s.x, s.y, s.z);
        _dummy.scale.setScalar(0.001);
      }
      _dummy.updateMatrix();
      flagMesh.setMatrixAt(i, _dummy.matrix);
    }
    bodyMesh.instanceMatrix.needsUpdate = true;
    headMesh.instanceMatrix.needsUpdate = true;
    flagMesh.instanceMatrix.needsUpdate = true;
  };

  // Initial placement + bounding spheres
  updateCrowd(0, 0.1, 0.1);
  bodyMesh.computeBoundingSphere();
  headMesh.computeBoundingSphere();
  flagMesh.computeBoundingSphere();

  // 7. 3D Layar Besar di Tribun (North & South Grandstand Jumbotrons + Infield Scoreboard)
  const jumbotrons = buildStadiumJumbotrons(scene, maxAnisotropy);

  // 8. 3D Menara & Podium Juri (beside Start/Finish Line at X = 3.5, Z = -26.5)
  const refGroup = new THREE.Group();
  refGroup.position.set(4.5, 0, -26.5);
  scene.add(refGroup);

  const podiumMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.55,
    metalness: 0.45,
  });
  const podiumBase = new THREE.Mesh(new THREE.BoxGeometry(4.4, 3.2, 3.6), podiumMat);
  podiumBase.position.y = 1.6;
  podiumBase.castShadow = true;
  podiumBase.receiveShadow = true;
  refGroup.add(podiumBase);

  const refSignTex = createBannerTexture(
    'POS JURI BALAP',
    'WASIT & PENGAWAS LOMBA',
    '#0f172a',
    '#fbbf24',
    maxAnisotropy
  );
  const refSign = new THREE.Mesh(
    new THREE.PlaneGeometry(4.0, 1.2),
    new THREE.MeshStandardMaterial({ map: refSignTex, roughness: 0.4 })
  );
  refSign.position.set(0, 2.3, -1.83);
  refSign.rotation.y = Math.PI;
  refGroup.add(refSign);

  // Podium safety rails
  const railMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.6, roughness: 0.3 });
  const frontRail = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.12, 0.12), railMat);
  frontRail.position.set(0, 4.1, -1.65);
  refGroup.add(frontRail);

  // Signal Beacon Lamp on Referee Tower
  const beaconMat = new THREE.MeshBasicMaterial({ color: 0x34d399 });
  const beaconMesh = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 14), beaconMat);
  beaconMesh.position.set(-1.7, 4.5, -1.5);
  refGroup.add(beaconMesh);

  const beaconPole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.3, 8), steelMat);
  beaconPole.position.set(-1.7, 3.85, -1.5);
  refGroup.add(beaconPole);

  // 3D Juri / Wasit Character standing on podium (y = 3.2)
  const refBody = new THREE.Group();
  refBody.position.set(0.3, 3.2, -0.4);
  refBody.rotation.y = Math.PI; // Faces track (-Z)
  refGroup.add(refBody);

  const refShirtMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.65 });
  const refVestMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.7 });
  const refSkinMat = new THREE.MeshStandardMaterial({ color: 0xe0ac69, roughness: 0.7 });

  const refLegs = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.9, 0.34), refVestMat);
  refLegs.position.y = 0.45;
  const refTorso = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.85, 0.38), refShirtMat);
  refTorso.position.y = 1.3;
  const refStripe = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.86, 0.40), refVestMat);
  refStripe.position.y = 1.3;
  const refHead = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), refSkinMat);
  refHead.position.y = 1.98;
  const refCap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.25, 0.27, 0.14, 12),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.45 })
  );
  refCap.position.y = 2.16;
  refBody.add(refLegs, refTorso, refStripe, refHead, refCap);

  // Articulated Referee Flag Arm
  const flagArmPivot = new THREE.Group();
  flagArmPivot.position.set(0.44, 1.62, 0);
  refBody.add(flagArmPivot);

  const armMesh = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.65, 0.16), refShirtMat);
  armMesh.position.y = 0.3;
  const flagStick = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.35, 6), steelMat);
  flagStick.position.set(0, 0.95, 0.12);
  flagStick.rotation.x = 0.35;
  const refFlagMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.5 });
  const refFlag = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.65, 0.9), refFlagMat);
  refFlag.position.set(0, 1.32, 0.58);
  refFlag.rotation.x = 0.35;
  flagArmPivot.add(armMesh, flagStick, refFlag);

  const updateReferee = (
    elapsed: number,
    verdictWave: number,
    tone: 'neutral' | 'red' | 'blue' | 'warn',
    isPaused: boolean
  ) => {
    const waveSpeed = 3.5 + verdictWave * 11;
    const waveAmp = 0.12 + verdictWave * 0.65;
    flagArmPivot.rotation.z = -0.35 + Math.sin(elapsed * waveSpeed) * waveAmp;
    flagArmPivot.rotation.x = Math.cos(elapsed * waveSpeed * 0.7) * (0.08 + verdictWave * 0.35);

    if (isPaused || tone === 'warn') {
      beaconMat.color.setHex(0xf43f5e);
      refFlagMat.color.setHex(0xf43f5e);
    } else if (tone === 'red') {
      beaconMat.color.setHex(0xef4444);
      refFlagMat.color.setHex(0x22c55e);
    } else if (tone === 'blue') {
      beaconMat.color.setHex(0x0ea5e9);
      refFlagMat.color.setHex(0x22c55e);
    } else {
      beaconMat.color.setHex(0x34d399);
      refFlagMat.color.setHex(0xfacc15);
    }
  };

  return {
    curve,
    trackLength,
    crowd: {
      bodyMesh,
      headMesh,
      flagMesh,
      basePositions: spectatorPositions,
      update: updateCrowd,
    },
    jumbotrons,
    referee: {
      update: updateReferee,
    },
  };
}
