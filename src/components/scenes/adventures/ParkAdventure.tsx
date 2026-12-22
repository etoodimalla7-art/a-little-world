import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { motion, AnimatePresence } from 'framer-motion';
import { Camera, Eye, Play, RotateCcw, Sparkles } from 'lucide-react';
import { soundEngine } from '../../../audio/soundEngine';

interface ParkAdventureProps {
  onComplete: () => void;
  onFinishAll: () => void;
}

type CourageMode = 'calm' | 'medium' | 'front';
type ViewMode = 'chase' | 'pov';
type RidePhase = 'station' | 'climb' | 'apex' | 'drop' | 'turn' | 'finish';

const COURAGE_OPTIONS: {
  id: CourageMode;
  label: string;
  speedMult: number;
  maxKmh: number;
  quote: string;
}[] = [
  {
    id: 'calm',
    label: 'Tranquille',
    speedMult: 0.72,
    maxKmh: 68,
    quote: 'Version panoramique… mais je garde un œil sur ta tête dans la descente. 😂',
  },
  {
    id: 'medium',
    label: 'Ça va, j’gère',
    speedMult: 1.0,
    maxKmh: 98,
    quote: 'Très bonne attitude. Promis, je crie pas (plus fort que toi).',
  },
  {
    id: 'front',
    label: 'Premier rang',
    speedMult: 1.32,
    maxKmh: 128,
    quote: 'Respect total. Par contre zéro marche arrière une fois la barre fermée !',
  },
];

// Reusable math scratch objects (zero allocations inside render loop)
const _pos = new THREE.Vector3();
const _nextPos = new THREE.Vector3();
const _tangent = new THREE.Vector3();
const _side = new THREE.Vector3();
const _up = new THREE.Vector3();
const _worldUp = new THREE.Vector3(0, 1, 0);
const _lookTarget = new THREE.Vector3();
const _desiredCam = new THREE.Vector3();
const _mat = new THREE.Matrix4();
const _dummy = new THREE.Object3D();
const _color = new THREE.Color();

function detectSoftwareGl(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function buildOffsetRailCurve(
  center: THREE.CatmullRomCurve3,
  lateralOffset: number,
  verticalOffset: number,
  samples = 180,
): THREE.CatmullRomCurve3 {
  const pts: THREE.Vector3[] = [];
  const p = new THREE.Vector3();
  const t = new THREE.Vector3();
  const s = new THREE.Vector3();
  const u = new THREE.Vector3();
  for (let i = 0; i < samples; i++) {
    const f = i / samples;
    center.getPointAt(f, p);
    center.getTangentAt(f, t).normalize();
    s.crossVectors(t, _worldUp).normalize();
    u.crossVectors(s, t).normalize();
    pts.push(
      new THREE.Vector3(
        p.x + s.x * lateralOffset + u.x * verticalOffset,
        p.y + s.y * lateralOffset + u.y * verticalOffset,
        p.z + s.z * lateralOffset + u.z * verticalOffset,
      ),
    );
  }
  return new THREE.CatmullRomCurve3(pts, true, 'catmullrom', 0.45);
}

function createCoasterCar(isFront: boolean): {
  group: THREE.Group;
  leftArmHer: THREE.Mesh;
  rightArmHer: THREE.Mesh;
  leftArmHim: THREE.Mesh;
  rightArmHim: THREE.Mesh;
} {
  const car = new THREE.Group();

  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0xd64f3b,
    roughness: 0.28,
    metalness: 0.22,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0xfbf4e8,
    roughness: 0.35,
    metalness: 0.1,
  });
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x2a2f38,
    roughness: 0.45,
    metalness: 0.85,
  });
  const seatMat = new THREE.MeshStandardMaterial({
    color: 0x3a2a24,
    roughness: 0.82,
    metalness: 0.02,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xe3b191,
    roughness: 0.62,
  });
  const herShirt = new THREE.MeshStandardMaterial({
    color: 0xf4c77c,
    roughness: 0.72,
  });
  const himShirt = new THREE.MeshStandardMaterial({
    color: 0x3f5a45,
    roughness: 0.75,
  });

  // Lower chassis plate
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.28, 2.55), steelMat);
  chassis.position.set(0, 0.38, 0);
  chassis.castShadow = true;
  car.add(chassis);

  // Main painted body shell
  const shell = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.72, 2.45), bodyMat);
  shell.position.set(0, 0.86, 0);
  shell.castShadow = true;
  car.add(shell);

  // Cream racing stripe accent
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.18, 2.5), trimMat);
  stripe.position.set(0, 0.92, 0);
  car.add(stripe);

  // Rounded nose bumper on front car
  if (isFront) {
    const nose = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.56, 1.88, 16),
      bodyMat,
    );
    nose.rotation.z = Math.PI / 2;
    nose.position.set(0, 0.82, 1.24);
    car.add(nose);

    const headlamp = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 12, 12),
      new THREE.MeshStandardMaterial({
        color: 0xfff3cf,
        emissive: 0xffd27a,
        emissiveIntensity: 1.4,
        roughness: 0.15,
      }),
    );
    headlamp.position.set(0, 0.96, 1.66);
    car.add(headlamp);
  }

  // Interior dark seat bench
  const seatBack = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.65, 0.24), seatMat);
  seatBack.position.set(0, 1.22, -0.78);
  car.add(seatBack);

  // Grab safety lap bar
  const lapBar = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1.6, 10), steelMat);
  lapBar.rotation.z = Math.PI / 2;
  lapBar.position.set(0, 1.38, 0.35);
  car.add(lapBar);

  // Four bogie wheels sitting flush on the dual rails
  const wheelGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.16, 14);
  wheelGeo.rotateZ(Math.PI / 2);
  const wheelCoords: [number, number][] = [
    [-0.78, -0.82],
    [0.78, -0.82],
    [-0.78, 0.82],
    [0.78, 0.82],
  ];
  wheelCoords.forEach(([wx, wz]) => {
    const wheel = new THREE.Mesh(wheelGeo, steelMat);
    wheel.position.set(wx, 0.18, wz);
    car.add(wheel);
  });

  // Two cute stylized passengers sitting side by side
  const makePassenger = (xOffset: number, shirtMat: THREE.Material) => {
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.62, 10), shirtMat);
    torso.position.set(xOffset, 1.42, -0.22);
    car.add(torso);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 14), skinMat);
    head.position.set(xOffset, 1.94, -0.2);
    head.castShadow = true;
    car.add(head);

    const armGeo = new THREE.CylinderGeometry(0.06, 0.055, 0.56, 8);
    armGeo.translate(0, 0.24, 0);
    const leftArm = new THREE.Mesh(armGeo, shirtMat);
    leftArm.position.set(xOffset - 0.26, 1.56, -0.18);
    car.add(leftArm);

    const rightArm = new THREE.Mesh(armGeo, shirtMat);
    rightArm.position.set(xOffset + 0.26, 1.56, -0.18);
    car.add(rightArm);

    return { leftArm, rightArm };
  };

  const her = makePassenger(-0.38, herShirt);
  const him = makePassenger(0.38, himShirt);

  return {
    group: car,
    leftArmHer: her.leftArm,
    rightArmHer: her.rightArm,
    leftArmHim: him.leftArm,
    rightArmHim: him.rightArm,
  };
}

function createFerrisWheel(): { group: THREE.Group; wheel: THREE.Group } {
  const root = new THREE.Group();
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0xe6dcc8,
    roughness: 0.4,
    metalness: 0.55,
  });
  const warmMat = new THREE.MeshStandardMaterial({
    color: 0xffd27c,
    emissive: 0xffb347,
    emissiveIntensity: 1.5,
    roughness: 0.2,
  });
  const gondolaColors = [0xd64f3b, 0xf6e7c2, 0x3f5a45, 0xe8a748];

  // A-frame support legs grounded at y = 0
  const legGeo = new THREE.CylinderGeometry(0.35, 0.55, 21, 10);
  const legConfigs: [number, number, number][] = [
    [-2.5, -1.6, 0.22],
    [2.5, -1.6, -0.22],
    [-2.5, 1.6, 0.22],
    [2.5, 1.6, -0.22],
  ];
  legConfigs.forEach(([lx, lz, rz]) => {
    const leg = new THREE.Mesh(legGeo, steelMat);
    leg.position.set(lx, 9.8, lz);
    leg.rotation.z = rz;
    root.add(leg);
  });

  const wheel = new THREE.Group();
  wheel.position.set(0, 19.5, 0);

  const rim1 = new THREE.Mesh(new THREE.TorusGeometry(13, 0.28, 12, 48), steelMat);
  rim1.position.z = -1.2;
  const rim2 = rim1.clone();
  rim2.position.z = 1.2;
  wheel.add(rim1, rim2);

  const hub = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 3.8, 16), steelMat);
  hub.rotation.x = Math.PI / 2;
  wheel.add(hub);

  const spokeCount = 12;
  for (let i = 0; i < spokeCount; i++) {
    const a = (i / spokeCount) * Math.PI * 2;
    const spoke = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 26, 6),
      steelMat,
    );
    spoke.rotation.z = a;
    wheel.add(spoke);

    const gx = Math.cos(a) * 13;
    const gy = Math.sin(a) * 13;
    const gondola = new THREE.Mesh(
      new THREE.BoxGeometry(1.8, 1.6, 1.8),
      new THREE.MeshStandardMaterial({
        color: gondolaColors[i % gondolaColors.length],
        roughness: 0.45,
        metalness: 0.18,
      }),
    );
    gondola.position.set(gx, gy, 0);
    wheel.add(gondola);

    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 8), warmMat);
    bulb.position.set(gx * 1.04, gy * 1.04, 1.45);
    wheel.add(bulb);
  }

  root.add(wheel);
  return { group: root, wheel };
}

export function ParkAdventure({ onComplete, onFinishAll }: ParkAdventureProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [courage, setCourage] = useState<CourageMode>('medium');
  const [viewMode, setViewMode] = useState<ViewMode>('chase');
  const [ridePhase, setRidePhase] = useState<RidePhase>('station');
  const [rideActive, setRideActive] = useState(false);
  const [speedKmh, setSpeedKmh] = useState(0);
  const [flashActive, setFlashActive] = useState(false);
  const [webglFallback, setWebglFallback] = useState(false);

  const stateRef = useRef({
    running: false,
    progress: 0.02,
    speedMult: 1.0,
    viewMode: 'chase' as ViewMode,
    phase: 'station' as RidePhase,
    lastClack: 0,
    flashFired: false,
    apexWait: 0,
  });

  const callbacksRef = useRef({ onComplete });
  callbacksRef.current = { onComplete };

  useEffect(() => {
    stateRef.current.viewMode = viewMode;
  }, [viewMode]);

  useEffect(() => {
    const opt = COURAGE_OPTIONS.find((c) => c.id === courage) ?? COURAGE_OPTIONS[1];
    stateRef.current.speedMult = opt.speedMult;
  }, [courage]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setWebglFallback(true);
      return;
    }

    const isSoftwareGl = detectSoftwareGl();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglFallback(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(container.clientWidth || 720, container.clientHeight || 420);
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const skyColor = new THREE.Color(0x2d243b);
    scene.background = skyColor;
    scene.fog = new THREE.FogExp2(0x3a2a40, 0.0085);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(
      52,
      (container.clientWidth || 720) / (container.clientHeight || 420),
      0.2,
      280,
    );
    camera.position.set(-4, 18, 44);
    camera.lookAt(4, 9, -2);

    // Warm sunset key + cool twilight sky/ground fill + horizon rim
    const hemi = new THREE.HemisphereLight(0xffc99e, 0x26322b, 0.85);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xffba7a, 2.2);
    sun.position.set(38, 42, -24);
    sun.castShadow = !isSoftwareGl;
    sun.shadow.mapSize.width = 1024;
    sun.shadow.mapSize.height = 1024;
    sun.shadow.camera.left = -45;
    sun.shadow.camera.right = 45;
    sun.shadow.camera.top = 45;
    sun.shadow.camera.bottom = -45;
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.02;
    scene.add(sun);

    const rim = new THREE.DirectionalLight(0x8fa8ff, 0.65);
    rim.position.set(-34, 16, 36);
    scene.add(rim);

    // Large sunset terrain fading into horizon fog
    const groundGeo = new THREE.CircleGeometry(140, 48);
    groundGeo.rotateX(-Math.PI / 2);
    const groundMat = new THREE.MeshStandardMaterial({
      color: 0x364a38,
      roughness: 0.92,
      metalness: 0.02,
    });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.receiveShadow = true;
    scene.add(ground);

    // Warm glowing sunset disc on horizon
    const sunDisc = new THREE.Mesh(
      new THREE.CircleGeometry(14, 32),
      new THREE.MeshBasicMaterial({ color: 0xffc685, fog: false }),
    );
    sunDisc.position.set(42, 24, -108);
    scene.add(sunDisc);

    // Sweeping closed Roller Coaster Curve
    const trackCenter = new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(-14, 2.4, 18),
        new THREE.Vector3(-2, 2.4, 18),
        new THREE.Vector3(10, 2.6, 17),
        new THREE.Vector3(21, 7.2, 12),
        new THREE.Vector3(27, 17.6, 1),
        new THREE.Vector3(22, 24.4, -11), // Summit apex
        new THREE.Vector3(11, 14.2, -21), // Steep drop
        new THREE.Vector3(-1, 3.8, -22), // Bottom swoosh + photo flash
        new THREE.Vector3(-14, 11.4, -16), // Camelback hill
        new THREE.Vector3(-25, 14.8, -5),
        new THREE.Vector3(-27, 6.4, 8),
        new THREE.Vector3(-22, 2.8, 16),
      ],
      true,
      'catmullrom',
      0.45,
    );

    const railMat = new THREE.MeshStandardMaterial({
      color: 0xe8e2d8,
      roughness: 0.24,
      metalness: 0.88,
    });
    const spineMat = new THREE.MeshStandardMaterial({
      color: 0xd64f3b,
      roughness: 0.36,
      metalness: 0.42,
    });
    const pillarMat = new THREE.MeshStandardMaterial({
      color: 0x3b404c,
      roughness: 0.58,
      metalness: 0.65,
    });

    // Dual tubular steel rails + main coral spine
    const leftRail = buildOffsetRailCurve(trackCenter, -0.78, 0.08);
    const rightRail = buildOffsetRailCurve(trackCenter, 0.78, 0.08);
    const spineCurve = buildOffsetRailCurve(trackCenter, 0, -0.58);

    const leftTube = new THREE.Mesh(
      new THREE.TubeGeometry(leftRail, 180, 0.14, 8, true),
      railMat,
    );
    const rightTube = new THREE.Mesh(
      new THREE.TubeGeometry(rightRail, 180, 0.14, 8, true),
      railMat,
    );
    const spineTube = new THREE.Mesh(
      new THREE.TubeGeometry(spineCurve, 180, 0.32, 10, true),
      spineMat,
    );
    leftTube.castShadow = true;
    rightTube.castShadow = true;
    spineTube.castShadow = true;
    scene.add(leftTube, rightTube, spineTube);

    // Cross-ties along the entire track using InstancedMesh
    const tieCount = 96;
    const tieGeo = new THREE.BoxGeometry(1.9, 0.16, 0.26);
    const ties = new THREE.InstancedMesh(tieGeo, pillarMat, tieCount);
    for (let i = 0; i < tieCount; i++) {
      const u = i / tieCount;
      trackCenter.getPointAt(u, _pos);
      trackCenter.getTangentAt(u, _tangent).normalize();
      _side.crossVectors(_tangent, _worldUp).normalize();
      _up.crossVectors(_side, _tangent).normalize();
      _mat.makeBasis(_side, _up, _tangent);
      _dummy.position.set(_pos.x, _pos.y - 0.12, _pos.z);
      _dummy.rotation.setFromRotationMatrix(_mat);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      ties.setMatrixAt(i, _dummy.matrix);
    }
    ties.instanceMatrix.needsUpdate = true;
    ties.computeBoundingSphere();
    scene.add(ties);

    // Steel support columns extending down cleanly to ground y = 0
    const colGeo = new THREE.CylinderGeometry(0.32, 0.44, 1, 8);
    const supportCount = 18;
    const columns = new THREE.InstancedMesh(colGeo, pillarMat, supportCount);
    for (let i = 0; i < supportCount; i++) {
      const u = i / supportCount;
      trackCenter.getPointAt(u, _pos);
      const h = Math.max(0.5, _pos.y - 0.55);
      _dummy.position.set(_pos.x, h * 0.5, _pos.z);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.set(1, h, 1);
      _dummy.updateMatrix();
      columns.setMatrixAt(i, _dummy.matrix);
    }
    columns.instanceMatrix.needsUpdate = true;
    columns.computeBoundingSphere();
    scene.add(columns);

    // Stylized pine trees around park perimeter via InstancedMesh
    const treeCount = 48;
    const trunkGeo = new THREE.CylinderGeometry(0.24, 0.34, 2.2, 6);
    const crownGeo = new THREE.ConeGeometry(1.9, 5.2, 7);
    const trunks = new THREE.InstancedMesh(
      trunkGeo,
      new THREE.MeshStandardMaterial({ color: 0x4b3526, roughness: 0.9 }),
      treeCount,
    );
    const crowns = new THREE.InstancedMesh(
      crownGeo,
      new THREE.MeshStandardMaterial({ color: 0x4c684f, roughness: 0.85 }),
      treeCount,
    );
    for (let i = 0; i < treeCount; i++) {
      const angle = (i / treeCount) * Math.PI * 2 + (i % 3) * 0.08;
      const radius = 38 + (i % 5) * 6.5;
      const tx = Math.cos(angle) * radius;
      const tz = Math.sin(angle) * radius;
      const s = 0.85 + ((i * 19) % 30) / 100;

      _dummy.position.set(tx, 1.1 * s, tz);
      _dummy.rotation.set(0, angle, 0);
      _dummy.scale.setScalar(s);
      _dummy.updateMatrix();
      trunks.setMatrixAt(i, _dummy.matrix);

      _dummy.position.set(tx, 4.4 * s, tz);
      _dummy.updateMatrix();
      crowns.setMatrixAt(i, _dummy.matrix);

      _color.setHSL(0.34 + (i % 4) * 0.015, 0.2, 0.26 + (i % 3) * 0.03);
      crowns.setColorAt(i, _color);
    }
    trunks.instanceMatrix.needsUpdate = true;
    crowns.instanceMatrix.needsUpdate = true;
    if (crowns.instanceColor) crowns.instanceColor.needsUpdate = true;
    trunks.computeBoundingSphere();
    crowns.computeBoundingSphere();
    scene.add(trunks, crowns);

    // Distant rotating Ferris Wheel
    const ferris = createFerrisWheel();
    ferris.group.position.set(-34, 0, -28);
    ferris.group.rotation.y = 0.48;
    scene.add(ferris.group);

    // Subtle wooden boarding station canopy
    const station = new THREE.Group();
    const platform = new THREE.Mesh(
      new THREE.BoxGeometry(11, 2.2, 5.2),
      new THREE.MeshStandardMaterial({ color: 0x5c4333, roughness: 0.85 }),
    );
    platform.position.set(-8, 1.0, 21.3);
    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(12, 0.4, 5.8),
      new THREE.MeshStandardMaterial({ color: 0xd64f3b, roughness: 0.55 }),
    );
    roof.position.set(-8, 6.2, 21.3);
    station.add(platform, roof);
    scene.add(station);

    // Articulated 2-car Coaster Train
    const frontCar = createCoasterCar(true);
    const backCar = createCoasterCar(false);
    scene.add(frontCar.group, backCar.group);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const placeCar = (car: THREE.Group, u: number) => {
      const wrapped = ((u % 1) + 1) % 1;
      trackCenter.getPointAt(wrapped, _pos);
      trackCenter.getTangentAt(wrapped, _tangent).normalize();
      _side.crossVectors(_tangent, _worldUp).normalize();
      _up.crossVectors(_side, _tangent).normalize();
      _mat.makeBasis(_side, _up, _tangent);
      car.position.set(_pos.x, _pos.y + 0.14, _pos.z);
      car.quaternion.setFromRotationMatrix(_mat);
    };

    const setArmsRaise = (
      carObj: ReturnType<typeof createCoasterCar>,
      amount: number,
    ) => {
      const targetRot = amount * -2.65;
      carObj.leftArmHer.rotation.x = targetRot;
      carObj.rightArmHer.rotation.x = targetRot;
      carObj.leftArmHim.rotation.x = targetRot * 0.92;
      carObj.rightArmHim.rotation.x = targetRot * 0.92;
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglFallback(true);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    const onResize = () => {
      const w = container.clientWidth || 720;
      const h = container.clientHeight || 420;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();
    let armRaise = 0;
    let lastPhaseReported: RidePhase = 'station';
    let lastSpeedReported = -1;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || !gl.fenceSync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const st = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (st === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      ferris.wheel.rotation.z += dt * 0.14;

      const s = stateRef.current;
      let speed = 0;

      if (s.running) {
        if (s.progress >= 0.36 && s.progress < 0.37 && s.apexWait < 1.25) {
          // Dramatic summit pause before plunge
          s.apexWait += dt;
          speed = 0.004;
          s.phase = 'apex';
        } else {
          // Height-informed velocity profile
          trackCenter.getPointAt(s.progress % 1, _pos);
          if (s.progress < 0.36) {
            speed = 0.058 * s.speedMult;
            s.phase = 'climb';
            if (now - s.lastClack > 360 / s.speedMult) {
              s.lastClack = now;
              soundEngine.playChainClack();
            }
          } else if (s.progress < 0.56) {
            const dropFactor = Math.max(0.4, (26 - _pos.y) / 18);
            speed = (0.09 + 0.14 * dropFactor) * s.speedMult;
            s.phase = 'drop';
          } else if (s.progress < 0.94) {
            speed = 0.12 * s.speedMult;
            s.phase = 'turn';
            if (!s.flashFired && s.progress > 0.58) {
              s.flashFired = true;
              soundEngine.playCameraFlash();
              setFlashActive(true);
              window.setTimeout(() => setFlashActive(false), 380);
            }
          } else {
            s.running = false;
            s.progress = 0.02;
            s.phase = 'finish';
            speed = 0;
            soundEngine.playKiss();
            callbacksRef.current.onComplete();
          }

          if (s.running) {
            s.progress += speed * dt;
          }
        }
      }

      const targetRaise = s.phase === 'drop' || s.phase === 'turn' ? 1 : s.phase === 'apex' ? 0.35 : 0;
      armRaise = THREE.MathUtils.damp(armRaise, targetRaise, 6, dt);
      setArmsRaise(frontCar, armRaise);
      setArmsRaise(backCar, armRaise * 0.9);

      placeCar(frontCar.group, s.progress);
      placeCar(backCar.group, s.progress - 0.022);

      // Update React phase & speed lightly only when changed
      if (s.phase !== lastPhaseReported) {
        lastPhaseReported = s.phase;
        setRidePhase(s.phase);
        setRideActive(s.running);
        if (s.phase === 'drop') {
          soundEngine.playWhoosh();
        }
      }
      const maxOpt =
        COURAGE_OPTIONS.find((c) => c.speedMult === s.speedMult)?.maxKmh ?? 98;
      const kmh = s.running ? Math.round(Math.min(maxOpt, (speed / (0.21 * s.speedMult)) * maxOpt)) : 0;
      if (Math.abs(kmh - lastSpeedReported) >= 3 || (kmh === 0 && lastSpeedReported !== 0)) {
        lastSpeedReported = kmh;
        setSpeedKmh(kmh);
      }

      // Dynamic camera choreography (POV vs Chase)
      if (s.viewMode === 'pov' && s.running) {
        trackCenter.getPointAt(s.progress % 1, _pos);
        trackCenter.getPointAt((s.progress + 0.032) % 1, _nextPos);
        trackCenter.getTangentAt(s.progress % 1, _tangent).normalize();
        _side.crossVectors(_tangent, _worldUp).normalize();
        _up.crossVectors(_side, _tangent).normalize();
        _desiredCam.set(
          _pos.x + _up.x * 2.25,
          _pos.y + _up.y * 2.25,
          _pos.z + _up.z * 2.25,
        );
        camera.position.lerp(_desiredCam, 1 - Math.exp(-10 * dt));
        camera.lookAt(_nextPos.x, _nextPos.y + 1.2, _nextPos.z);
        const targetFov = s.phase === 'drop' ? 70 : 58;
        camera.fov = THREE.MathUtils.damp(camera.fov, targetFov, 4, dt);
        camera.updateProjectionMatrix();
      } else {
        const orbitAngle = now * 0.00014;
        if (s.running && (s.phase === 'drop' || s.phase === 'turn')) {
          trackCenter.getPointAt(s.progress % 1, _pos);
          _desiredCam.set(_pos.x * 0.65 - 6, Math.max(12, _pos.y + 8), _pos.z + 24);
          _lookTarget.set(_pos.x, _pos.y + 1.5, _pos.z);
        } else {
          _desiredCam.set(
            Math.sin(orbitAngle) * 14 - 4,
            18,
            42 + Math.cos(orbitAngle) * 4,
          );
          _lookTarget.set(2, 9, -3);
        }
        camera.position.lerp(_desiredCam, 1 - Math.exp(-3.2 * dt));
        camera.lookAt(_lookTarget);
        camera.fov = THREE.MathUtils.damp(camera.fov, 50, 4, dt);
        camera.updateProjectionMatrix();
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          mesh.geometry.dispose();
          if (Array.isArray(mesh.material)) {
            mesh.material.forEach((m) => m.dispose());
          } else {
            mesh.material.dispose();
          }
        }
      });
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const handleLaunch = () => {
    const opt = COURAGE_OPTIONS.find((c) => c.id === courage) ?? COURAGE_OPTIONS[1];
    stateRef.current = {
      ...stateRef.current,
      running: true,
      progress: 0.03,
      speedMult: opt.speedMult,
      phase: 'climb',
      flashFired: false,
      apexWait: 0,
      lastClack: performance.now(),
    };
    setRidePhase('climb');
    setRideActive(true);
    setFlashActive(false);
    soundEngine.playStart();
  };

  const handleRestart = () => {
    stateRef.current.running = false;
    stateRef.current.progress = 0.02;
    stateRef.current.phase = 'station';
    stateRef.current.flashFired = false;
    stateRef.current.apexWait = 0;
    setRidePhase('station');
    setRideActive(false);
    setSpeedKmh(0);
  };

  const selectedCourage =
    COURAGE_OPTIONS.find((c) => c.id === courage) ?? COURAGE_OPTIONS[1];

  const statusText: Record<RidePhase, string> = {
    station: 'On ne l’a pas encore fait en vrai — choisis ton niveau de courage.',
    climb: 'La montée… « On est déjà si haut là… »',
    apex: 'Pause au sommet. Trop tard pour descendre !',
    drop: 'LA DESCENTE ! Lève les mains !',
    turn: 'Souriez pour la photo souvenir !',
    finish: 'Officiellement inscrite sur notre to-do list.',
  };

  return (
    <div className="w-full rounded-2xl overflow-hidden bg-[#221b2c] text-[#fbf8f3] shadow-[0_28px_70px_-24px_rgba(20,14,32,0.7)]">
      {/* Header strip */}
      <div className="px-5 sm:px-7 py-4 flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#1a1422]">
        <div>
          <p className="text-xs text-[#f6d9b3]/80">
            Escale 04 · Parc d&apos;attractions · Encore à vivre en vrai
          </p>
          <h3 className="font-display text-2xl sm:text-[26px] text-[#fbf8f3] leading-tight">
            Le test du courage
          </h3>
        </div>
        <div className="flex items-center gap-3 text-xs text-[#f6d9b3] tabular-nums">
          <span>Vitesse : {speedKmh} km/h</span>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={() => {
              setViewMode((v) => (v === 'chase' ? 'pov' : 'chase'));
              soundEngine.playClick();
            }}
            className="min-h-[34px] px-3 rounded-full bg-white/12 hover:bg-white/22 text-[#fbf8f3] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>{viewMode === 'chase' ? 'Vue embarquée' : 'Vue parc'}</span>
          </button>
        </div>
      </div>

      {/* 3D Roller Coaster Viewport (dedicated empty mountRef + solid overlays, zero backdrop-blur over WebGL) */}
      <div className="relative w-full h-[380px] sm:h-[430px] bg-[#2d243b] overflow-hidden">
        {!webglFallback ? (
          <div ref={mountRef} className="w-full h-full" />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-b from-[#2d243b] via-[#5c3947] to-[#2c3c31]">
            <svg viewBox="0 0 360 120" className="w-72 sm:w-96 mb-4" aria-hidden="true">
              <path
                d="M 10 98 Q 70 98 118 28 Q 160 -4 210 68 Q 254 114 350 96"
                fill="none"
                stroke="#f6e7c2"
                strokeWidth="4"
                strokeLinecap="round"
              />
              <motion.rect
                animate={
                  rideActive
                    ? { x: [20, 118, 220, 310], y: [86, 16, 76, 86] }
                    : { x: 20, y: 86 }
                }
                transition={{ duration: 4.5, ease: 'easeInOut' }}
                width="24"
                height="13"
                rx="4"
                fill="#d64f3b"
              />
            </svg>
            <p className="text-sm text-[#f6e7c2]">{statusText[ridePhase]}</p>
          </div>
        )}

        {/* Camera flash burst on the ride photo moment */}
        <AnimatePresence>
          {flashActive && (
            <motion.div
              initial={{ opacity: 0.92 }}
              animate={{ opacity: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.36 }}
              aria-hidden="true"
              className="absolute inset-0 bg-white pointer-events-none z-20"
            />
          )}
        </AnimatePresence>

        {/* Minimal top-center status strip (solid translucent bg, no backdrop-filter) */}
        <div className="absolute top-3 left-1/2 -translate-x-1/2 z-10 pointer-events-none max-w-[92%]">
          <p className="px-3.5 py-1.5 rounded-full bg-[#16121c]/82 text-xs sm:text-[13px] text-[#f6e7c2] whitespace-nowrap truncate">
            {statusText[ridePhase]}
          </p>
        </div>

        {/* Souvenir Polaroid Photo Finish Payoff */}
        <AnimatePresence>
          {ridePhase === 'finish' && (
            <motion.div
              initial={{ opacity: 0, scale: 0.85, rotate: -6 }}
              animate={{ opacity: 1, scale: 1, rotate: -1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ type: 'spring', stiffness: 260, damping: 18 }}
              className="absolute inset-0 z-20 flex items-center justify-center p-4 bg-[#16121c]/70"
            >
              <div className="w-full max-w-sm rounded-lg bg-[#fbf8f3] text-[#1e1d1b] p-5 shadow-2xl text-center space-y-2.5">
                <div className="flex items-center justify-center gap-1.5 text-xs font-medium text-[#d64f3b]">
                  <Camera className="w-3.5 h-3.5" />
                  <span>Photo souvenir — Parc d&apos;attractions</span>
                </div>
                <p className="font-display text-2xl text-[#1e1d1b] leading-snug">
                  Mode « {selectedCourage.label} » validé !
                </p>
                <p className="text-xs sm:text-[13px] text-[#5f5950] leading-relaxed">
                  Pointe enregistrée à{' '}
                  <strong className="tabular-nums text-[#1e1d1b]">
                    {selectedCourage.maxKmh} km/h
                  </strong>
                  . Et dire qu&apos;on ne l&apos;a même pas encore fait en vrai ensemble…
                  j&apos;ai trop hâte.
                </p>
                <div className="pt-2 flex flex-wrap items-center justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleRestart}
                    className="min-h-[40px] px-3.5 py-2 rounded-full bg-[#ece4d6] text-xs font-medium text-[#1e1d1b] hover:bg-[#ded3c0] inline-flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Refaire un tour</span>
                  </button>
                  <button
                    type="button"
                    onClick={onFinishAll}
                    className="min-h-[40px] px-4 py-2 rounded-full bg-[#d64f3b] text-xs font-medium text-[#fbf8f3] hover:bg-[#b63d2c] inline-flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Passer à la suite</span>
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Clean Unified Bottom Control Dock */}
      <div className="px-4 sm:px-6 py-4 bg-[#1a1422] border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex flex-wrap items-center justify-center gap-1.5">
          {COURAGE_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              disabled={rideActive}
              onClick={() => {
                setCourage(opt.id);
                soundEngine.playClick();
              }}
              className={`min-h-[40px] px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors whitespace-nowrap disabled:opacity-50 ${
                courage === opt.id
                  ? 'bg-[#f6e7c2] text-[#1e1d1b]'
                  : 'bg-white/10 text-[#fbf8f3] hover:bg-white/20'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          disabled={rideActive}
          onClick={handleLaunch}
          className="min-h-[44px] px-6 py-2 rounded-full bg-[#d64f3b] hover:bg-[#b63d2c] disabled:opacity-60 text-[#fbf8f3] text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap"
        >
          <Play className="w-4 h-4" />
          <span>{rideActive ? 'Accroche-toi…' : 'Lancer le grand huit'}</span>
        </button>
      </div>
    </div>
  );
}
