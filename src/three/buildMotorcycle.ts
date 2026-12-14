import * as THREE from 'three';
import { TeamConfig } from '../data/questions';
import { createContactShadowTexture } from './textures';

export interface MotorcycleRig {
  root: THREE.Group;
  leanGroup: THREE.Group;
  frontWheel: THREE.Group;
  rearWheel: THREE.Group;
  exhaustFlame: THREE.Mesh;
  nitroRing: THREE.Mesh;
  headlightGlow: THREE.Mesh;
  riderTorso: THREE.Group;
  markerSprite: THREE.Sprite;
}

function createTeamMarkerSprite(team: TeamConfig): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 96;
  const ctx = canvas.getContext('2d')!;

  // Badge background
  ctx.fillStyle = 'rgba(9, 14, 26, 0.9)';
  ctx.strokeStyle = team.primaryHex;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(14, 8, 228, 56, 14);
  ctx.fill();
  ctx.stroke();

  // Downward pointer arrow
  ctx.fillStyle = team.primaryHex;
  ctx.beginPath();
  ctx.moveTo(116, 66);
  ctx.lineTo(140, 66);
  ctx.lineTo(128, 86);
  ctx.closePath();
  ctx.fill();

  // Team label
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 28px "Chakra Petch", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const label = team.id === 'red' ? 'MERAH #01' : 'BIRU #02';
  ctx.fillText(label, 128, 37);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.position.set(0, 2.55, 0);
  sprite.scale.set(2.8, 1.05, 1);
  return sprite;
}

function createWheel(teamColor: number, rimMat: THREE.Material): THREE.Group {
  const wheelGroup = new THREE.Group();

  // Tire rubber
  const tireGeo = new THREE.TorusGeometry(0.42, 0.14, 16, 32);
  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x111827,
    roughness: 0.88,
    metalness: 0.05,
  });
  const tire = new THREE.Mesh(tireGeo, tireMat);
  tire.rotation.y = Math.PI / 2;
  tire.castShadow = true;
  wheelGroup.add(tire);

  // Inner alloy rim drum
  const rimGeo = new THREE.CylinderGeometry(0.30, 0.30, 0.18, 20);
  const rim = new THREE.Mesh(rimGeo, rimMat);
  rim.rotation.z = Math.PI / 2;
  wheelGroup.add(rim);

  // Team rim stripe ring
  const stripeGeo = new THREE.TorusGeometry(0.31, 0.018, 8, 28);
  const stripeMat = new THREE.MeshStandardMaterial({
    color: teamColor,
    roughness: 0.3,
    metalness: 0.5,
  });
  const stripeL = new THREE.Mesh(stripeGeo, stripeMat);
  stripeL.rotation.y = Math.PI / 2;
  stripeL.position.x = 0.08;
  const stripeR = stripeL.clone();
  stripeR.position.x = -0.08;
  wheelGroup.add(stripeL, stripeR);

  // 5 spoke bars
  const spokeGeo = new THREE.BoxGeometry(0.16, 0.56, 0.045);
  for (let i = 0; i < 3; i++) {
    const spoke = new THREE.Mesh(spokeGeo, rimMat);
    spoke.rotation.x = (i * Math.PI) / 3;
    wheelGroup.add(spoke);
  }

  // Brake rotor disc
  const rotorGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.02, 20);
  const rotorMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    metalness: 0.92,
    roughness: 0.25,
  });
  const rotor = new THREE.Mesh(rotorGeo, rotorMat);
  rotor.rotation.z = Math.PI / 2;
  rotor.position.x = 0.11;
  wheelGroup.add(rotor);

  return wheelGroup;
}

export function buildMotorcycle(team: TeamConfig): MotorcycleRig {
  // Bottom-center grounded root (y = 0 is asphalt)
  const root = new THREE.Group();
  const leanGroup = new THREE.Group();
  root.add(leanGroup);

  // Ground contact shadow plane
  const shadowTex = createContactShadowTexture();
  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(1.6, 3.6),
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.55,
    })
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.025;
  root.add(shadowPlane);

  // Calibrated PBR Materials (varied roughness >= 0.25 across adjacent parts)
  const paintMat = new THREE.MeshPhysicalMaterial({
    color: team.colorNum,
    metalness: 0.35,
    roughness: 0.2,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
  });

  const accentMat = new THREE.MeshStandardMaterial({
    color: team.accentNum,
    metalness: 0.4,
    roughness: 0.28,
  });

  const carbonMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    metalness: 0.15,
    roughness: 0.65,
  });

  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    metalness: 0.95,
    roughness: 0.14,
  });

  const rimMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    metalness: 0.85,
    roughness: 0.25,
  });

  const leatherMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    metalness: 0.05,
    roughness: 0.82,
  });

  const visorMat = new THREE.MeshPhysicalMaterial({
    color: 0x090d16,
    metalness: 0.25,
    roughness: 0.06,
    clearcoat: 1.0,
  });

  // 1. Rear & Front Wheels (axle center at y = 0.54 so tire bottom touches y = 0)
  const rearWheel = createWheel(team.colorNum, rimMat);
  rearWheel.position.set(0, 0.54, -1.05);
  leanGroup.add(rearWheel);

  const frontWheel = createWheel(team.colorNum, rimMat);
  frontWheel.position.set(0, 0.54, 1.08);
  leanGroup.add(frontWheel);

  // 2. Swingarm & Engine Block Chassis
  const chassisGeo = new THREE.BoxGeometry(0.46, 0.44, 1.45);
  const chassis = new THREE.Mesh(chassisGeo, carbonMat);
  chassis.position.set(0, 0.66, -0.15);
  chassis.castShadow = true;
  leanGroup.add(chassis);

  // Engine cylinder fins
  const engineCore = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.24, 0.52, 12),
    chromeMat
  );
  engineCore.rotation.z = Math.PI / 2;
  engineCore.position.set(0, 0.58, 0.05);
  leanGroup.add(engineCore);

  // 3. Sculpted Aerodynamic Side Fairing & Nose (ExtrudeGeometry)
  const fairingShape = new THREE.Shape();
  fairingShape.moveTo(-0.4, 0.35);
  fairingShape.lineTo(0.85, 0.48);
  fairingShape.quadraticCurveTo(1.22, 0.72, 1.05, 1.06);
  fairingShape.lineTo(0.35, 1.15);
  fairingShape.quadraticCurveTo(0.05, 1.18, -0.32, 0.92);
  fairingShape.closePath();

  const fairingGeo = new THREE.ExtrudeGeometry(fairingShape, {
    depth: 0.54,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.05,
    bevelSegments: 3,
  });
  fairingGeo.center();
  // Rotate so X-Y profile sits along Z-Y length
  fairingGeo.rotateY(-Math.PI / 2);
  const fairing = new THREE.Mesh(fairingGeo, paintMat);
  fairing.position.set(0, 0.86, 0.32);
  fairing.castShadow = true;
  leanGroup.add(fairing);

  // Front mudguard
  const fender = new THREE.Mesh(
    new THREE.CylinderGeometry(0.46, 0.46, 0.22, 16, 1, false, -Math.PI * 0.3, Math.PI * 0.6),
    paintMat
  );
  fender.rotation.z = Math.PI / 2;
  fender.position.set(0, 0.60, 1.08);
  leanGroup.add(fender);

  // 4. Sculpted Fuel Tank & Tail Section
  const tankGeo = new THREE.BoxGeometry(0.50, 0.30, 0.72);
  const tank = new THREE.Mesh(tankGeo, paintMat);
  tank.position.set(0, 1.05, 0.14);
  tank.rotation.x = -0.14;
  tank.castShadow = true;
  leanGroup.add(tank);

  // Accent racing stripe over tank
  const tankStripe = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.32, 0.74),
    accentMat
  );
  tankStripe.position.set(0, 1.06, 0.14);
  tankStripe.rotation.x = -0.14;
  leanGroup.add(tankStripe);

  // Tail cowling & seat
  const tailGeo = new THREE.BoxGeometry(0.42, 0.22, 0.85);
  const tail = new THREE.Mesh(tailGeo, paintMat);
  tail.position.set(0, 1.02, -0.82);
  tail.rotation.x = 0.24;
  tail.castShadow = true;
  leanGroup.add(tail);

  const seat = new THREE.Mesh(
    new THREE.BoxGeometry(0.36, 0.10, 0.56),
    leatherMat
  );
  seat.position.set(0, 1.03, -0.45);
  leanGroup.add(seat);

  // 5. Front Forks, Handlebars & Smoked Windscreen
  const forkGeo = new THREE.CylinderGeometry(0.042, 0.038, 0.82, 10);
  const forkL = new THREE.Mesh(forkGeo, chromeMat);
  forkL.position.set(0.14, 0.86, 0.90);
  forkL.rotation.x = 0.35;
  const forkR = forkL.clone();
  forkR.position.x = -0.14;
  leanGroup.add(forkL, forkR);

  const handlebar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.024, 0.024, 0.78, 8),
    carbonMat
  );
  handlebar.rotation.z = Math.PI / 2;
  handlebar.position.set(0, 1.18, 0.68);
  leanGroup.add(handlebar);

  const windscreen = new THREE.Mesh(
    new THREE.BoxGeometry(0.36, 0.28, 0.34),
    visorMat
  );
  windscreen.position.set(0, 1.28, 0.82);
  windscreen.rotation.x = 0.65;
  leanGroup.add(windscreen);

  // 6. Chrome Twin Exhaust Muffler & Dynamic Turbo Boost Flame
  const exhaustPipe = new THREE.Mesh(
    new THREE.CylinderGeometry(0.065, 0.052, 0.95, 12),
    chromeMat
  );
  exhaustPipe.rotation.x = Math.PI / 2 - 0.18;
  exhaustPipe.position.set(0.27, 0.68, -0.92);
  exhaustPipe.castShadow = true;
  leanGroup.add(exhaustPipe);

  const flameGeo = new THREE.ConeGeometry(0.09, 0.65, 10);
  flameGeo.rotateX(-Math.PI / 2);
  const flameMat = new THREE.MeshBasicMaterial({
    color: team.accentNum,
    transparent: true,
    opacity: 0.0,
  });
  const exhaustFlame = new THREE.Mesh(flameGeo, flameMat);
  exhaustFlame.position.set(0.27, 0.76, -1.65);
  leanGroup.add(exhaustFlame);

  const nitroRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.55, 0.045, 8, 24),
    new THREE.MeshBasicMaterial({
      color: 0x22d3ee,
      transparent: true,
      opacity: 0.0,
    })
  );
  nitroRing.position.set(0, 0.85, -1.25);
  leanGroup.add(nitroRing);

  // 7. LED Headlight & Rear Taillight
  const headlightGlow = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.09, 0.08),
    new THREE.MeshBasicMaterial({ color: 0xfef08a })
  );
  headlightGlow.position.set(0, 1.04, 1.13);
  leanGroup.add(headlightGlow);

  const taillight = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.07, 0.06),
    new THREE.MeshBasicMaterial({ color: 0xff2222 })
  );
  taillight.position.set(0, 1.11, -1.24);
  leanGroup.add(taillight);

  // 8. Racing Rider in Aerodynamic Tuck
  const riderTorso = new THREE.Group();
  riderTorso.position.set(0, 1.08, -0.35);
  leanGroup.add(riderTorso);

  const suitMat = new THREE.MeshStandardMaterial({
    color: team.colorNum,
    roughness: 0.68,
    metalness: 0.08,
  });

  // Torso leaning forward over tank
  const torsoMesh = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.20, 0.44, 6, 12),
    suitMat
  );
  torsoMesh.position.set(0, 0.28, 0.22);
  torsoMesh.rotation.x = Math.PI * 0.34;
  torsoMesh.castShadow = true;
  riderTorso.add(torsoMesh);

  // Shoulder racing stripe
  const chestStripe = new THREE.Mesh(
    new THREE.BoxGeometry(0.34, 0.16, 0.32),
    accentMat
  );
  chestStripe.position.set(0, 0.32, 0.24);
  chestStripe.rotation.x = Math.PI * 0.34;
  riderTorso.add(chestStripe);

  // Arms gripping handlebars
  const armGeo = new THREE.CapsuleGeometry(0.065, 0.42, 4, 8);
  const armL = new THREE.Mesh(armGeo, leatherMat);
  armL.position.set(0.26, 0.24, 0.62);
  armL.rotation.x = Math.PI * 0.42;
  armL.rotation.z = -0.2;
  const armR = armL.clone();
  armR.position.x = -0.26;
  armR.rotation.z = 0.2;
  riderTorso.add(armL, armR);

  // Legs tucked on footpegs
  const legGeo = new THREE.CapsuleGeometry(0.085, 0.42, 4, 8);
  const legL = new THREE.Mesh(legGeo, leatherMat);
  legL.position.set(0.24, -0.14, 0.14);
  legL.rotation.x = -0.45;
  const legR = legL.clone();
  legR.position.x = -0.24;
  riderTorso.add(legL, legR);

  // Racing Helmet + Glossy Visor
  const helmet = new THREE.Mesh(
    new THREE.SphereGeometry(0.20, 18, 16),
    paintMat
  );
  helmet.position.set(0, 0.54, 0.56);
  helmet.castShadow = true;
  riderTorso.add(helmet);

  const helmetVisor = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.13, 0.16),
    visorMat
  );
  helmetVisor.position.set(0, 0.53, 0.70);
  riderTorso.add(helmetVisor);

  // Floating 3D team identification beacon
  const markerSprite = createTeamMarkerSprite(team);
  root.add(markerSprite);

  return {
    root,
    leanGroup,
    frontWheel,
    rearWheel,
    exhaustFlame,
    nitroRing,
    headlightGlow,
    riderTorso,
    markerSprite,
  };
}
