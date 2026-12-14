import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { TEAMS, TeamId } from '../data/questions';
import { buildStadiumFireworks } from '../three/buildFireworks';
import { buildMotorcycle } from '../three/buildMotorcycle';
import { buildStadium } from '../three/buildStadium';

export type CameraMode = 'chase' | 'broadcast' | 'helicopter';

export interface RaceTelemetry {
  redProgress: number;
  blueProgress: number;
  redSpeedKmh: number;
  blueSpeedKmh: number;
}

export interface RaceVisualState {
  phase: 'lobby' | 'countdown' | 'racing' | 'finished';
  winner: TeamId | null;
  isPaused: boolean;
  cameraMode: CameraMode;
  redTeamName: string;
  blueTeamName: string;
  redRoleLabel: string;
  blueRoleLabel: string;
  redTargetProgress: number;
  blueTargetProgress: number;
  redScore: number;
  blueScore: number;
  totalQuestions: number;
  redCheerBoost: number;
  blueCheerBoost: number;
  redStallPulse: number;
  blueStallPulse: number;
  redNitroPulse: number;
  blueNitroPulse: number;
  judgeNotice: string;
  judgeTone: 'neutral' | 'red' | 'blue' | 'warn';
  judgeVerdictPulse: number;
}

interface RaceViewport3DProps {
  visualState: RaceVisualState;
  onTelemetry?: (telemetry: RaceTelemetry) => void;
  resetSignal: number;
}

// Pre-allocated math helpers (zero GC inside animation loop)
const _pos = new THREE.Vector3();
const _posRed = new THREE.Vector3();
const _posBlue = new THREE.Vector3();
const _midPos = new THREE.Vector3();
const _tan = new THREE.Vector3();
const _tanAhead = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);
const _right = new THREE.Vector3();
const _camDesired = new THREE.Vector3();
const _lookDesired = new THREE.Vector3();
const _camCurrentLook = new THREE.Vector3(0, 1.5, -38);

export function RaceViewport3D({
  visualState,
  onTelemetry,
  resetSignal,
}: RaceViewport3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef<RaceVisualState>(visualState);
  const telemetryCbRef = useRef(onTelemetry);
  const [webglError, setWebglError] = useState(false);

  // Sync latest props to ref without re-creating WebGL context
  useEffect(() => {
    stateRef.current = visualState;
  }, [visualState]);

  useEffect(() => {
    telemetryCbRef.current = onTelemetry;
  }, [onTelemetry]);

  // Physics state ref resettable on new race
  const simRef = useRef({
    redVisual: 0,
    blueVisual: 0,
    redVel: 0,
    blueVel: 0,
    redCheer: 0.15,
    blueCheer: 0.15,
    lastRedCheerPulse: 0,
    lastBlueCheerPulse: 0,
    lastRedStallPulse: 0,
    lastBlueStallPulse: 0,
    lastRedNitroPulse: 0,
    lastBlueNitroPulse: 0,
    redNitro: 0,
    blueNitro: 0,
    lastJudgeVerdictPulse: 0,
    refereeWave: 0,
    redStallShake: 0,
    blueStallShake: 0,
    lastTelemetrySent: 0,
  });

  useEffect(() => {
    simRef.current.redVisual = 0;
    simRef.current.blueVisual = 0;
    simRef.current.redVel = 0;
    simRef.current.blueVel = 0;
    simRef.current.redCheer = 0.2;
    simRef.current.blueCheer = 0.2;
    simRef.current.redNitro = 0;
    simRef.current.blueNitro = 0;
    simRef.current.refereeWave = 0;
    simRef.current.redStallShake = 0;
    simRef.current.blueStallShake = 0;
  }, [resetSignal]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // Detect software WebGL (SwiftShader, llvmpipe, WARP) purely for rendering cost
    const isSoftwareGl = (() => {
      try {
        const probeCanvas = document.createElement('canvas');
        const gl = probeCanvas.getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError(true);
    };
    const handleContextRestored = () => {
      setWebglError(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    // Scene & Dusk Stadium Horizon Fog
    const scene = new THREE.Scene();
    const skyColor = new THREE.Color(0x0b1326);
    scene.background = skyColor;
    scene.fog = new THREE.FogExp2(0x0b1326, 0.0042);

    // Procedural Studio Environment Map for metallic rims, chrome exhausts & clearcoat
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    // Camera
    const camera = new THREE.PerspectiveCamera(
      58,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.2,
      600
    );
    camera.position.set(-14, 7.5, -48);
    camera.lookAt(8, 1.5, -38);

    // 3-Point Stadium Lighting Rig (warm key sun + cool sky hemisphere + rim backlight)
    const hemiLight = new THREE.HemisphereLight(0x93c5fd, 0x1e293b, 0.85);
    hemiLight.position.set(0, 80, 0);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff1d6, 2.2);
    keyLight.position.set(60, 85, -40);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.near = 10;
    keyLight.shadow.camera.far = 260;
    const d = 105;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.9);
    rimLight.position.set(-70, 45, 70);
    scene.add(rimLight);

    // Build Stadium, Track, Supporters & Victory Fireworks
    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();
    const stadium = buildStadium(scene, maxAnisotropy);
    const fireworks = buildStadiumFireworks(scene);

    // Build 2 Team Motorcycles
    const redBike = buildMotorcycle(TEAMS.red);
    const blueBike = buildMotorcycle(TEAMS.blue);
    scene.add(redBike.root, blueBike.root);

    // Pre-compile shaders on hardware WebGL
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const handleResize = () => {
      if (!container) return;
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    // Helper: position a bike cleanly on track curve at progress [0..1]
    // Start line is at curve t = 0.75, moving forward (+t wraps modulo 1)
    const placeBikeOnTrack = (
      rig: ReturnType<typeof buildMotorcycle>,
      lapProgress: number,
      laneOffset: number,
      velocity: number,
      stallShake: number,
      nitroBoost: number,
      elapsed: number,
      dt: number
    ) => {
      const t = (0.75 + lapProgress) % 1;
      const tAhead = (t + 0.012) % 1;

      stadium.curve.getPointAt(t, _pos);
      stadium.curve.getTangentAt(t, _tan).normalize();
      stadium.curve.getTangentAt(tAhead, _tanAhead).normalize();

      _right.crossVectors(_tan, _up).normalize();
      _pos.addScaledVector(_right, laneOffset);

      // Subtle engine idle vibration when stopped, smoother glide when moving
      const idleBuzz = velocity < 0.002 ? Math.sin(elapsed * 38) * 0.008 : 0;
      const stallPitch = stallShake * Math.sin(elapsed * 45) * 0.06;

      rig.root.position.set(_pos.x, idleBuzz, _pos.z);

      // Face along track tangent (+Z is forward in motorcycle local coords)
      const yaw = Math.atan2(_tan.x, _tan.z);
      rig.root.rotation.set(stallPitch, yaw, 0);

      // Cornering lean angle based on curvature cross product
      const turnCross = _tan.x * _tanAhead.z - _tan.z * _tanAhead.x;
      const speedFactor = Math.min(1, velocity / 0.08);
      const targetLean = THREE.MathUtils.clamp(turnCross * 18 * speedFactor, -0.48, 0.48);
      rig.leanGroup.rotation.z = THREE.MathUtils.damp(
        rig.leanGroup.rotation.z,
        targetLean,
        8,
        dt
      );
      // Slight wheelie pitch when accelerating hard
      rig.leanGroup.rotation.x = THREE.MathUtils.damp(
        rig.leanGroup.rotation.x,
        -(speedFactor * 0.055 + nitroBoost * 0.045),
        8,
        dt
      );

      // Spin wheels proportionally to speed
      const wheelRot = velocity * stadium.trackLength * 2.2 * dt;
      rig.frontWheel.rotation.x += wheelRot;
      rig.rearWheel.rotation.x += wheelRot;

      // Exhaust turbo flame + Nitro boost intensity
      const flameMat = rig.exhaustFlame.material as THREE.MeshBasicMaterial;
      const flameOpacity =
        nitroBoost > 0.08
          ? 0.92
          : speedFactor > 0.15
            ? 0.55 + Math.sin(elapsed * 60) * 0.35
            : 0;
      flameMat.opacity = flameOpacity;
      rig.exhaustFlame.scale.set(
        0.8 + speedFactor * 0.6 + nitroBoost * 0.8,
        0.8 + speedFactor * 0.6 + nitroBoost * 0.8,
        0.6 + speedFactor * 1.4 + nitroBoost * 1.6
      );

      const nitroMat = rig.nitroRing.material as THREE.MeshBasicMaterial;
      nitroMat.opacity = Math.min(0.95, nitroBoost);
      const ringScale = 0.7 + (1 - nitroBoost) * 1.7;
      rig.nitroRing.scale.setScalar(nitroBoost > 0.03 ? ringScale : 0.01);
    };

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (disposed) return;
      const dt = Math.min(clock.getDelta(), 0.08);
      const elapsed = clock.getElapsedTime();
      const st = stateRef.current;
      const sim = simRef.current;

      // Trigger cheer spikes when pulses increment
      if (st.redCheerBoost !== sim.lastRedCheerPulse) {
        sim.lastRedCheerPulse = st.redCheerBoost;
        sim.redCheer = 1.0;
      }
      if (st.blueCheerBoost !== sim.lastBlueCheerPulse) {
        sim.lastBlueCheerPulse = st.blueCheerBoost;
        sim.blueCheer = 1.0;
      }
      if (st.redStallPulse !== sim.lastRedStallPulse) {
        sim.lastRedStallPulse = st.redStallPulse;
        sim.redStallShake = 1.0;
      }
      if (st.blueStallPulse !== sim.lastBlueStallPulse) {
        sim.lastBlueStallPulse = st.blueStallPulse;
        sim.blueStallShake = 1.0;
      }
      if (st.redNitroPulse !== sim.lastRedNitroPulse) {
        sim.lastRedNitroPulse = st.redNitroPulse;
        sim.redNitro = 1.0;
      }
      if (st.blueNitroPulse !== sim.lastBlueNitroPulse) {
        sim.lastBlueNitroPulse = st.blueNitroPulse;
        sim.blueNitro = 1.0;
      }
      if (st.judgeVerdictPulse !== sim.lastJudgeVerdictPulse) {
        sim.lastJudgeVerdictPulse = st.judgeVerdictPulse;
        sim.refereeWave = 1.0;
      }

      sim.redCheer = THREE.MathUtils.damp(sim.redCheer, 0.12, 1.4, dt);
      sim.blueCheer = THREE.MathUtils.damp(sim.blueCheer, 0.12, 1.4, dt);
      sim.redNitro = THREE.MathUtils.damp(sim.redNitro, 0, 2.2, dt);
      sim.blueNitro = THREE.MathUtils.damp(sim.blueNitro, 0, 2.2, dt);
      sim.refereeWave = THREE.MathUtils.damp(sim.refereeWave, 0, 1.8, dt);
      sim.redStallShake = THREE.MathUtils.damp(sim.redStallShake, 0, 5, dt);
      sim.blueStallShake = THREE.MathUtils.damp(sim.blueStallShake, 0, 5, dt);

      // Update bike forward movement ONLY toward targetProgress (which advances ONLY on right answers)
      const updateBikePhysics = (
        current: number,
        target: number,
        vel: number
      ): { pos: number; vel: number } => {
        if (st.isPaused) {
          const stopVel = THREE.MathUtils.damp(vel, 0, 12, dt);
          return { pos: current, vel: stopVel < 0.0005 ? 0 : stopVel };
        }
        const diff = target - current;
        if (diff > 0.0004) {
          // Smooth turbo surge proportional to remaining segment
          const desiredVel = Math.min(0.11, Math.max(0.025, diff * 1.65));
          const nextVel = THREE.MathUtils.damp(vel, desiredVel, 6.5, dt);
          const nextPos = Math.min(target, current + nextVel * dt);
          return { pos: nextPos, vel: nextVel };
        }
        if (diff < -0.0004) {
          // Smooth rollback when referee issues a -1 penalty
          const backPos = Math.max(target, current + Math.max(-0.08, diff * 2.4) * dt);
          const stopVel = THREE.MathUtils.damp(vel, 0, 10, dt);
          return { pos: backPos, vel: stopVel < 0.0005 ? 0 : stopVel };
        }
        const stopVel = THREE.MathUtils.damp(vel, 0, 10, dt);
        return { pos: current, vel: stopVel < 0.0005 ? 0 : stopVel };
      };

      const rNext = updateBikePhysics(sim.redVisual, st.redTargetProgress, sim.redVel);
      sim.redVisual = rNext.pos;
      sim.redVel = rNext.vel;

      const bNext = updateBikePhysics(sim.blueVisual, st.blueTargetProgress, sim.blueVel);
      sim.blueVisual = bNext.pos;
      sim.blueVel = bNext.vel;

      // Place bikes in parallel lanes (Red inside/left -2.4, Blue outside/right +2.4)
      placeBikeOnTrack(
        redBike,
        sim.redVisual,
        -2.35,
        sim.redVel,
        sim.redStallShake,
        sim.redNitro,
        elapsed,
        dt
      );
      placeBikeOnTrack(
        blueBike,
        sim.blueVisual,
        2.35,
        sim.blueVel,
        sim.blueStallShake,
        sim.blueNitro,
        elapsed,
        dt
      );

      // Floating 3D team beacons clearly visible for both motorcycles
      const redMat = redBike.markerSprite.material as THREE.SpriteMaterial;
      const blueMat = blueBike.markerSprite.material as THREE.SpriteMaterial;
      redMat.opacity = 0.96;
      blueMat.opacity = 0.96;

      // Update ~860 stadium supporters, 3D Referee Tower, Grandstand Jumbotrons & Finish Fireworks
      stadium.crowd.update(elapsed, sim.redCheer, sim.blueCheer);
      stadium.referee.update(elapsed, sim.refereeWave, st.judgeTone, st.isPaused);
      fireworks.update(elapsed, dt, st.phase === 'finished', st.winner);
      const statusLabel =
        st.phase === 'lobby'
          ? 'SIAP BALAP'
          : st.phase === 'countdown'
            ? 'BERSIAP'
            : st.phase === 'finished'
              ? 'SELESAI'
              : st.isPaused
                ? 'DIJEDA JURI'
                : 'BALAPAN';
      stadium.jumbotrons.update({
        redTeamName: st.redTeamName,
        blueTeamName: st.blueTeamName,
        redRoleLabel: st.redRoleLabel,
        blueRoleLabel: st.blueRoleLabel,
        redScore: st.redScore,
        blueScore: st.blueScore,
        totalQuestions: st.totalQuestions,
        redSpeedKmh: Math.round(sim.redVel * 2100),
        blueSpeedKmh: Math.round(sim.blueVel * 2100),
        statusLabel,
        judgeNotice: st.judgeNotice,
        judgeTone: st.judgeTone,
      });

      // Helper to compute midpoint & separation of both bikes for 'all' camera focus
      const computeBothBikesFrame = () => {
        const tR = (0.75 + sim.redVisual) % 1;
        const tB = (0.75 + sim.blueVisual) % 1;
        stadium.curve.getPointAt(tR, _posRed);
        stadium.curve.getTangentAt(tR, _tan).normalize();
        _right.crossVectors(_tan, _up).normalize();
        _posRed.addScaledVector(_right, -2.35);

        stadium.curve.getPointAt(tB, _posBlue);
        stadium.curve.getTangentAt(tB, _tan).normalize();
        _right.crossVectors(_tan, _up).normalize();
        _posBlue.addScaledVector(_right, 2.35);

        _midPos.addVectors(_posRed, _posBlue).multiplyScalar(0.5);
        const midProg = (sim.redVisual + sim.blueVisual) * 0.5;
        const midT = (0.75 + midProg) % 1;
        stadium.curve.getTangentAt(midT, _tan).normalize();
        _right.crossVectors(_tan, _up).normalize();
        return _posRed.distanceTo(_posBlue);
      };

      // Camera Choreography (always frames both competing motorcycles cleanly)
      if (st.phase === 'lobby') {
        // Sweeping stadium showcase orbit overlooking start line & grandstands
        const orbitAngle = elapsed * 0.22;
        _camDesired.set(
          Math.cos(orbitAngle) * 42,
          20 + Math.sin(elapsed * 0.3) * 3,
          -34 + Math.sin(orbitAngle) * 28
        );
        _lookDesired.set(0, 2.5, -28);
        camera.fov = THREE.MathUtils.damp(camera.fov, 54, 4, dt);
      } else if (st.cameraMode === 'helicopter') {
        const bikeDist = computeBothBikesFrame();
        _camDesired.set(
          _midPos.x * 0.45,
          46 + Math.min(44, bikeDist * 0.58),
          _midPos.z * 0.45 + 38 + Math.min(26, bikeDist * 0.32)
        );
        _lookDesired.copy(_midPos);
        _lookDesired.y = 1.5;
        camera.fov = THREE.MathUtils.damp(camera.fov, 60, 4, dt);
      } else if (st.cameraMode === 'broadcast') {
        const bikeDist = computeBothBikesFrame();
        // Pull smoothly toward high stadium bowl center when bikes separate so roofs never occlude
        const spreadT = THREE.MathUtils.clamp((bikeDist - 14) / 55, 0, 1);
        const sideDist = 22 + Math.min(18, bikeDist * 0.3);
        _camDesired
          .copy(_midPos)
          .addScaledVector(_right, -sideDist * (1 - spreadT * 0.85))
          .addScaledVector(_tan, -10 * (1 - spreadT));
        _camDesired.x = THREE.MathUtils.lerp(_camDesired.x, _midPos.x * 0.25, spreadT * 0.75);
        _camDesired.z = THREE.MathUtils.lerp(_camDesired.z, _midPos.z * 0.25 + 16, spreadT * 0.75);
        _camDesired.y = 15 + Math.min(36, bikeDist * 0.45);
        _lookDesired.copy(_midPos).addScaledVector(_tan, 4 * (1 - spreadT));
        _lookDesired.y = 1.6;
        camera.fov = THREE.MathUtils.damp(camera.fov, 56 + spreadT * 6, 4, dt);
      } else {
        // Dynamic Chase Camera: stays behind both bikes when close, rises above stadium canopy when separated
        const bikeDist = computeBothBikesFrame();
        const spreadT = THREE.MathUtils.clamp((bikeDist - 16) / 60, 0, 1);
        const backDist = 13.5 + Math.min(14, bikeDist * 0.35);
        const maxVel = Math.max(sim.redVel, sim.blueVel);

        _camDesired
          .copy(_midPos)
          .addScaledVector(_tan, -backDist * (1 - spreadT * 0.65))
          .addScaledVector(_right, -1.6 * (1 - spreadT));

        // When wide separation occurs, pull smoothly toward elevated infield stadium vantage so roofs never block either bike
        _camDesired.x = THREE.MathUtils.lerp(_camDesired.x, _midPos.x * 0.35, spreadT * 0.7);
        _camDesired.z = THREE.MathUtils.lerp(_camDesired.z, _midPos.z * 0.35 + 12, spreadT * 0.7);
        _camDesired.y = 6.2 + Math.min(44, bikeDist * 0.52);

        _lookDesired.copy(_midPos).addScaledVector(_tan, 4.5 * (1 - spreadT));
        _lookDesired.y = 1.65;

        const targetFov = 60 + Math.min(8, maxVel * 90) + spreadT * 6;
        camera.fov = THREE.MathUtils.damp(camera.fov, targetFov, 5, dt);
      }

      camera.updateProjectionMatrix();
      camera.position.x = THREE.MathUtils.damp(camera.position.x, _camDesired.x, 5.5, dt);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, _camDesired.y, 5.5, dt);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, _camDesired.z, 5.5, dt);

      _camCurrentLook.x = THREE.MathUtils.damp(_camCurrentLook.x, _lookDesired.x, 7.5, dt);
      _camCurrentLook.y = THREE.MathUtils.damp(_camCurrentLook.y, _lookDesired.y, 7.5, dt);
      _camCurrentLook.z = THREE.MathUtils.damp(_camCurrentLook.z, _lookDesired.z, 7.5, dt);
      camera.lookAt(_camCurrentLook);

      renderer.render(scene, camera);

      // Throttled telemetry emission (~10Hz) for HUD speedometer
      if (elapsed - sim.lastTelemetrySent > 0.1 && telemetryCbRef.current) {
        sim.lastTelemetrySent = elapsed;
        telemetryCbRef.current({
          redProgress: sim.redVisual,
          blueProgress: sim.blueVisual,
          redSpeedKmh: Math.round(sim.redVel * 2100),
          blueSpeedKmh: Math.round(sim.blueVel * 2100),
        });
      }

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);

      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.geometry?.dispose();
          if (Array.isArray(m.material)) {
            m.material.forEach((mat) => mat.dispose());
          } else {
            m.material?.dispose();
          }
        }
      });
      stadium.jumbotrons.dispose();
      fireworks.dispose();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  if (webglError) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-slate-950 text-slate-200 p-8">
        <div className="max-w-md border border-slate-800 bg-slate-900 p-6 rounded-xl text-center">
          <h2 className="font-display text-xl font-bold text-white mb-2">
            Tampilan 3D Tidak Tersedia
          </h2>
          <p className="text-sm text-slate-400">
            Peramban Anda menonaktifkan akselerasi WebGL. Aktifkan WebGL untuk menikmati sirkuit balap 3D.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      className="relative w-full h-full overflow-hidden"
      aria-label="Arena Balap Motor 3D MotoQuiz Informatika"
    />
  );
}
