import * as THREE from 'three';

export interface JumbotronData {
  redTeamName: string;
  blueTeamName: string;
  redRoleLabel: string;
  blueRoleLabel: string;
  redScore: number;
  blueScore: number;
  totalQuestions: number;
  redSpeedKmh: number;
  blueSpeedKmh: number;
  statusLabel: string;
  judgeNotice: string;
  judgeTone: 'neutral' | 'red' | 'blue' | 'warn';
}

export interface StadiumJumbotrons {
  update: (data: JumbotronData) => void;
  dispose: () => void;
}

export function buildStadiumJumbotrons(
  scene: THREE.Scene,
  maxAnisotropy: number
): StadiumJumbotrons {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const screenTex = new THREE.CanvasTexture(canvas);
  screenTex.colorSpace = THREE.SRGBColorSpace;
  screenTex.anisotropy = maxAnisotropy;

  const screenMat = new THREE.MeshBasicMaterial({
    map: screenTex,
  });

  const frameMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    metalness: 0.75,
    roughness: 0.35,
  });

  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    metalness: 0.85,
    roughness: 0.28,
  });

  const accentBarMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });

  // Helper to assemble a towering LED Jumbotron above a grandstand
  const createGrandstandScreen = (
    x: number,
    y: number,
    z: number,
    rotY: number,
    w: number,
    h: number
  ) => {
    const group = new THREE.Group();
    group.position.set(x, y, z);
    group.rotation.y = rotY;

    // Steel backing cabinet
    const cabinet = new THREE.Mesh(new THREE.BoxGeometry(w + 1.6, h + 1.6, 1.4), frameMat);
    cabinet.castShadow = true;
    group.add(cabinet);

    // Glowing LED front display
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(w, h), screenMat);
    screen.position.z = 0.75;
    group.add(screen);

    // Top trim light strip
    const topStrip = new THREE.Mesh(new THREE.BoxGeometry(w + 1.4, 0.35, 1.5), accentBarMat);
    topStrip.position.y = h / 2 + 0.9;
    group.add(topStrip);

    // Twin steel support legs down to grandstand roof
    const legGeo = new THREE.CylinderGeometry(0.45, 0.55, 8.5, 8);
    const legL = new THREE.Mesh(legGeo, steelMat);
    legL.position.set(-w * 0.34, -h / 2 - 4.0, 0);
    const legR = legL.clone();
    legR.position.x = w * 0.34;
    group.add(legL, legR);

    scene.add(group);
  };

  // 1. North Grandstand Jumbotron (above Red Stand at Z = -58, facing +Z track)
  createGrandstandScreen(0, 20.5, -58, 0, 32, 15);

  // 2. South Grandstand Jumbotron (above Blue Stand at Z = +58, facing -Z track)
  createGrandstandScreen(0, 20.5, 58, Math.PI, 32, 15);

  // 3. Double-sided Infield Center Scoreboard Screen (visible in Chase & Broadcast views)
  const centerTower = new THREE.Group();
  centerTower.position.set(0, 0, 0);
  const centerPillarL = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.5, 9.5, 8), steelMat);
  centerPillarL.position.set(-8.5, 4.75, 0);
  const centerPillarR = centerPillarL.clone();
  centerPillarR.position.x = 8.5;
  const centerCabinet = new THREE.Mesh(new THREE.BoxGeometry(20, 10, 1.2), frameMat);
  centerCabinet.position.set(0, 8.8, 0);
  centerCabinet.castShadow = true;

  const frontScreen = new THREE.Mesh(new THREE.PlaneGeometry(18.6, 8.8), screenMat);
  frontScreen.position.set(0, 8.8, 0.64);
  const backScreen = new THREE.Mesh(new THREE.PlaneGeometry(18.6, 8.8), screenMat);
  backScreen.position.set(0, 8.8, -0.64);
  backScreen.rotation.y = Math.PI;

  centerTower.add(centerPillarL, centerPillarR, centerCabinet, frontScreen, backScreen);
  scene.add(centerTower);

  let lastKey = '';

  const drawScreen = (data: JumbotronData) => {
    const key = [
      data.redTeamName,
      data.blueTeamName,
      data.redRoleLabel,
      data.blueRoleLabel,
      data.redScore,
      data.blueScore,
      data.totalQuestions,
      data.redSpeedKmh,
      data.blueSpeedKmh,
      data.statusLabel,
      data.judgeNotice,
      data.judgeTone,
    ].join('|');
    if (key === lastKey) return;
    lastKey = key;

    const redUpper = (data.redTeamName || 'Garuda Turbo').toUpperCase().slice(0, 18);
    const blueUpper = (data.blueTeamName || 'Siber Kilat').toUpperCase().slice(0, 18);

    // Deep arena screen background
    ctx.fillStyle = '#070b14';
    ctx.fillRect(0, 0, 1024, 512);

    // Top Matchup Header Bar
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 1024, 72);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(0, 68, 1024, 4);

    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 20px "Chakra Petch", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('TIM BERMAIN:', 34, 24);

    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 28px "Chakra Petch", sans-serif';
    ctx.fillText(`${redUpper} (#01)  vs  ${blueUpper} (#02)`, 34, 48);

    ctx.fillStyle = data.statusLabel.includes('JEDA') ? '#fb7185' : '#34d399';
    ctx.font = 'bold 26px "JetBrains Mono", monospace';
    ctx.textAlign = 'right';
    ctx.fillText(data.statusLabel.toUpperCase(), 990, 38);

    const redLeads = data.redScore > data.blueScore;
    const blueLeads = data.blueScore > data.redScore;

    // Left Card: Tim Merah
    ctx.fillStyle = '#190a10';
    ctx.fillRect(32, 92, 446, 282);
    ctx.strokeStyle = redLeads ? '#fbbf24' : '#ef4444';
    ctx.lineWidth = redLeads ? 5 : 4;
    ctx.strokeRect(32, 92, 446, 282);

    // Role tag (PEMAIN / TIM AI)
    ctx.fillStyle = '#7f1d1d';
    ctx.fillRect(54, 110, 190, 32);
    ctx.fillStyle = '#fecaca';
    ctx.font = 'bold 18px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillText(data.redRoleLabel.toUpperCase(), 64, 126);

    // Leader / Speed status on right of card header
    ctx.fillStyle = redLeads ? '#fbbf24' : '#cbd5e1';
    ctx.font = 'bold 22px "JetBrains Mono", monospace';
    ctx.textAlign = 'right';
    ctx.fillText(
      redLeads ? `MEMIMPIN · ${data.redSpeedKmh} km/j` : `${data.redSpeedKmh} km/j`,
      456,
      126
    );

    // Team Name
    ctx.fillStyle = '#f87171';
    ctx.font = 'bold 30px "Chakra Petch", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${redUpper} · #01`, 54, 174);

    // Big Score
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 88px "JetBrains Mono", monospace';
    ctx.fillText(`${data.redScore}/${data.totalQuestions}`, 54, 260);

    // Red Progress Bar
    const redPct = Math.max(0.03, Math.min(1, data.redScore / Math.max(1, data.totalQuestions)));
    ctx.fillStyle = '#334155';
    ctx.fillRect(54, 330, 402, 22);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(54, 330, 402 * redPct, 22);

    // Center VS Emblem
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(486, 198, 52, 56);
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 3;
    ctx.strokeRect(486, 198, 52, 56);
    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 26px "Chakra Petch", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('VS', 512, 227);

    // Right Card: Tim Biru
    ctx.fillStyle = '#081726';
    ctx.fillRect(546, 92, 446, 282);
    ctx.strokeStyle = blueLeads ? '#fbbf24' : '#0ea5e9';
    ctx.lineWidth = blueLeads ? 5 : 4;
    ctx.strokeRect(546, 92, 446, 282);

    // Role tag (PEMAIN / TIM AI)
    ctx.fillStyle = '#0c4a6e';
    ctx.fillRect(568, 110, 190, 32);
    ctx.fillStyle = '#bae6fd';
    ctx.font = 'bold 18px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillText(data.blueRoleLabel.toUpperCase(), 578, 126);

    // Leader / Speed status
    ctx.fillStyle = blueLeads ? '#fbbf24' : '#cbd5e1';
    ctx.font = 'bold 22px "JetBrains Mono", monospace';
    ctx.textAlign = 'right';
    ctx.fillText(
      blueLeads ? `MEMIMPIN · ${data.blueSpeedKmh} km/j` : `${data.blueSpeedKmh} km/j`,
      970,
      126
    );

    // Team Name
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 30px "Chakra Petch", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${blueUpper} · #02`, 568, 174);

    // Big Score
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 88px "JetBrains Mono", monospace';
    ctx.fillText(`${data.blueScore}/${data.totalQuestions}`, 568, 260);

    // Blue Progress Bar
    const bluePct = Math.max(0.03, Math.min(1, data.blueScore / Math.max(1, data.totalQuestions)));
    ctx.fillStyle = '#334155';
    ctx.fillRect(568, 330, 402, 22);
    ctx.fillStyle = '#0ea5e9';
    ctx.fillRect(568, 330, 402 * bluePct, 22);

    // Bottom Referee / Juri Announcement Strip
    const bannerBg =
      data.judgeTone === 'red'
        ? '#7f1d1d'
        : data.judgeTone === 'blue'
          ? '#0c4a6e'
          : data.judgeTone === 'warn'
            ? '#78350f'
            : '#1e293b';
    const bannerAccent =
      data.judgeTone === 'red'
        ? '#ef4444'
        : data.judgeTone === 'blue'
          ? '#38bdf8'
          : '#f59e0b';

    ctx.fillStyle = bannerBg;
    ctx.fillRect(32, 392, 960, 92);
    ctx.strokeStyle = bannerAccent;
    ctx.lineWidth = 3;
    ctx.strokeRect(32, 392, 960, 92);

    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 22px "Chakra Petch", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('INFO JURI ARENA', 56, 420);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 30px "Plus Jakarta Sans", sans-serif';
    const cleanNotice = data.judgeNotice.slice(0, 52);
    ctx.fillText(cleanNotice, 56, 456);

    screenTex.needsUpdate = true;
  };

  // Initial render
  drawScreen({
    redTeamName: 'Garuda Turbo',
    blueTeamName: 'Siber Kilat',
    redRoleLabel: 'PEMAIN (ANDA)',
    blueRoleLabel: 'TIM AI',
    redScore: 0,
    blueScore: 0,
    totalQuestions: 15,
    redSpeedKmh: 0,
    blueSpeedKmh: 0,
    statusLabel: 'SIAP BALAP',
    judgeNotice: 'Selamat datang di MotoQuiz Informatika 3D!',
    judgeTone: 'neutral',
  });

  return {
    update: drawScreen,
    dispose: () => {
      screenTex.dispose();
    },
  };
}
