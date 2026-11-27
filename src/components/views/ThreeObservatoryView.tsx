import {
  Camera,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  Maximize2,
  Minimize2,
  Orbit,
  RotateCcw,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { DepartmentMetric, TermDataset } from '../../types/analytics';

type ObservatoryMetric = 'averageScore' | 'passRate' | 'attendanceRate';
type CameraPresetId = 'overview' | 'spire' | 'low-angle' | 'zenith';

interface ThreeObservatoryViewProps {
  dataset: TermDataset;
}

const CAMERA_PRESETS: Record<
  CameraPresetId,
  { label: string; pos: [number, number, number]; target: [number, number, number] }
> = {
  overview: { label: 'Overview', pos: [11.5, 8.2, 13.5], target: [0, 2.0, 0] },
  spire: { label: 'Spire Focus', pos: [5.4, 4.4, 6.8], target: [0, 2.8, 0] },
  'low-angle': { label: 'Low Angle', pos: [12.4, 2.1, 8.6], target: [0, 2.4, 0] },
  zenith: { label: 'Zenith', pos: [0.2, 18.5, 4.5], target: [0, 0.5, 0] },
};

const DEPT_COLORS = [
  0x3b82f6, // Computer Science
  0x22d3ee, // Data Science
  0xa78bfa, // Electrical Engineering
  0x34d399, // Mathematics
  0xf59e0b, // Business Analytics
  0x60a5fa, // Biomedical Sciences
];

// Pre-allocated scratch helpers (zero per-frame allocations)
const _vec3A = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3();

function detectSoftwareWebGL(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
    if (!gl) return true;
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    if (!dbg) return false;
    const rendererStr = String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '');
    return /SwiftShader|llvmpipe|softpipe|Mesa|Microsoft Basic/i.test(rendererStr);
  } catch {
    return true;
  }
}

function createFloorGridTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0c0d11';
  ctx.fillRect(0, 0, size, size);

  // Subtle brushed surface noise
  for (let i = 0; i < 2400; i++) {
    const x = (i * 73) % size;
    const y = (i * 137) % size;
    const alpha = (i % 5) * 0.008;
    ctx.fillStyle = `rgba(255,255,255,${alpha.toFixed(3)})`;
    ctx.fillRect(x, y, 2, 1);
  }

  // Architectural subdivisions
  ctx.strokeStyle = 'rgba(255,255,255,0.045)';
  ctx.lineWidth = 1;
  const step = size / 8;
  for (let i = 0; i <= 8; i++) {
    const p = i * step;
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, size);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(size, p);
    ctx.stroke();
  }

  ctx.strokeStyle = 'rgba(59,130,246,0.12)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(1, 1, size - 2, size - 2);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  tex.anisotropy = Math.min(8, maxAnisotropy);
  return tex;
}

function createBrushedMetalTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#242730';
  ctx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y += 2) {
    const shade = 28 + ((y * 17) % 16);
    ctx.fillStyle = `rgb(${shade},${shade + 2},${shade + 6})`;
    ctx.fillRect(0, y, size, 1);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = Math.min(4, maxAnisotropy);
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    size * 0.08,
    size / 2,
    size / 2,
    size * 0.5
  );
  grad.addColorStop(0, 'rgba(0,0,0,0.68)');
  grad.addColorStop(0.55, 'rgba(0,0,0,0.3)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createOctagonShape(radius: number): THREE.Shape {
  const shape = new THREE.Shape();
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  return shape;
}

function createRoundedHexShape(radius: number): THREE.Shape {
  const shape = new THREE.Shape();
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2;
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  return shape;
}

interface TowerRig {
  group: THREE.Group;
  shaft: THREE.Mesh;
  ribs: THREE.Mesh[];
  crown: THREE.Group;
  crownMat: THREE.MeshStandardMaterial;
  currentHeight: number;
  targetHeight: number;
  department: DepartmentMetric;
}

export function ThreeObservatoryView({ dataset }: ThreeObservatoryViewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasMountRef = useRef<HTMLDivElement>(null);

  const [metric, setMetric] = useState<ObservatoryMetric>('averageScore');
  const [autoOrbit, setAutoOrbit] = useState<boolean>(true);
  const [controlsVisible, setControlsVisible] = useState<boolean>(true);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [selectedDeptName, setSelectedDeptName] = useState<string>(
    dataset.departments[0]?.name || 'Computer Science'
  );
  const [hoveredDeptName, setHoveredDeptName] = useState<string | null>(null);
  const [activePreset, setActivePreset] = useState<CameraPresetId>('overview');

  // Mutable refs read inside animation loop so React updates never rebuild the WebGL context
  const metricRef = useRef<ObservatoryMetric>(metric);
  metricRef.current = metric;

  const autoOrbitRef = useRef<boolean>(autoOrbit);
  autoOrbitRef.current = autoOrbit;

  const selectedDeptRef = useRef<string>(selectedDeptName);
  selectedDeptRef.current = selectedDeptName;

  const datasetRef = useRef<TermDataset>(dataset);
  datasetRef.current = dataset;

  const cameraTransitionRef = useRef<{
    active: boolean;
    pos: THREE.Vector3;
    target: THREE.Vector3;
  }>({
    active: false,
    pos: new THREE.Vector3(...CAMERA_PRESETS.overview.pos),
    target: new THREE.Vector3(...CAMERA_PRESETS.overview.target),
  });

  const selectedDepartment = useMemo(() => {
    return (
      dataset.departments.find((d) => d.name === selectedDeptName) ||
      dataset.departments[0]
    );
  }, [dataset.departments, selectedDeptName]);

  // Update target tower heights whenever dataset or metric changes
  const towersRef = useRef<TowerRig[]>([]);
  useEffect(() => {
    const metricVal = (dept: DepartmentMetric) => {
      if (metric === 'passRate') return dept.passRate;
      if (metric === 'attendanceRate') return dept.attendanceRate;
      return dept.averageScore;
    };

    for (const rig of towersRef.current) {
      const fresh = dataset.departments.find((d) => d.name === rig.department.name);
      if (fresh) {
        rig.department = fresh;
        const val = metricVal(fresh);
        // Map 55%..100% into 1.8m..6.0m architectural height
        rig.targetHeight = THREE.MathUtils.clamp(((val - 55) / 45) * 4.2 + 1.8, 1.5, 6.2);
      }
    }
  }, [dataset, metric]);

  // Keyboard shortcut 'H' to toggle bottom control dock
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      if (e.key === 'h' || e.key === 'H') {
        setControlsVisible((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Dedicated empty mount div + single useEffect(..., []) for WebGL lifecycle
  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const width = Math.max(mount.clientWidth, 320);
    const height = Math.max(mount.clientHeight, 360);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
      alpha: false,
    });
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.04;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x09090b);
    scene.fog = new THREE.FogExp2(0x09090b, 0.02);

    // Studio IBL on every device
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.85;
    roomEnv.dispose();

    const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 120);
    camera.position.set(...CAMERA_PRESETS.overview.pos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...CAMERA_PRESETS.overview.target);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.maxPolarAngle = Math.PI * 0.475;
    controls.minPolarAngle = 0.18;
    controls.minDistance = 6.5;
    controls.maxDistance = 28;

    const onControlStart = () => {
      cameraTransitionRef.current.active = false;
    };
    controls.addEventListener('start', onControlStart);

    // Three-point studio lighting + hemisphere sky/ground bounce
    const hemiLight = new THREE.HemisphereLight(0xa3bce2, 0x16171d, 0.48);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff1dc, 2.15);
    keyLight.position.set(11, 16, 9);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 42;
    keyLight.shadow.camera.left = -13;
    keyLight.shadow.camera.right = 13;
    keyLight.shadow.camera.top = 13;
    keyLight.shadow.camera.bottom = -13;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x6da6ff, 0.82);
    rimLight.position.set(-12, 9, -11);
    scene.add(rimLight);

    const spireCoreLight = new THREE.PointLight(0x3b82f6, 2.4, 14, 1.5);
    spireCoreLight.position.set(0, 3.1, 0);
    scene.add(spireCoreLight);

    // Procedural Textures
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const floorTex = createFloorGridTexture(maxAniso);
    const metalTex = createBrushedMetalTexture(maxAniso);
    const shadowTex = createContactShadowTexture();

    // Shared Materials (distinct roughness/metalness variation >= 0.25)
    const floorMat = new THREE.MeshStandardMaterial({
      map: floorTex,
      roughness: 0.72,
      metalness: 0.18,
    });
    const darkSlateMat = new THREE.MeshStandardMaterial({
      color: 0x181a20,
      roughness: 0.62,
      metalness: 0.18,
    });
    const brushedMetalMat = new THREE.MeshStandardMaterial({
      map: metalTex,
      color: 0xb8c2d1,
      roughness: 0.24,
      metalness: 0.86,
    });
    const glassDomeMat = new THREE.MeshPhysicalMaterial({
      color: 0xdbeafe,
      roughness: 0.1,
      metalness: 0.04,
      transmission: 0.42,
      transparent: true,
      opacity: 0.78,
      ior: 1.48,
      clearcoat: 0.9,
    });
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });

    // Observatory Floor Deck
    const deckGeo = new THREE.CylinderGeometry(16, 16.5, 0.3, 64);
    const deckMesh = new THREE.Mesh(deckGeo, floorMat);
    deckMesh.position.y = -0.15;
    deckMesh.receiveShadow = !isSoftwareGl;
    scene.add(deckMesh);

    const perimeterRingGeo = new THREE.TorusGeometry(9.6, 0.04, 12, 96);
    const perimeterRingMat = new THREE.MeshStandardMaterial({
      color: 0x3b82f6,
      emissive: 0x1d4ed8,
      emissiveIntensity: 0.45,
      roughness: 0.35,
      metalness: 0.75,
    });
    const perimeterRing = new THREE.Mesh(perimeterRingGeo, perimeterRingMat);
    perimeterRing.rotation.x = Math.PI / 2;
    perimeterRing.position.y = 0.03;
    scene.add(perimeterRing);

    // 1) Central Meridian Spire (7-part composite THREE.Group pivoted at y = 0)
    const spireGroup = new THREE.Group();
    spireGroup.position.set(0, 0, 0);

    const spireShadow = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 5.6), shadowMat);
    spireShadow.rotation.x = -Math.PI / 2;
    spireShadow.position.y = 0.01;
    spireGroup.add(spireShadow);

    const plinthShape = createOctagonShape(2.1);
    const plinthGeo = new THREE.ExtrudeGeometry(plinthShape, {
      depth: 0.36,
      bevelEnabled: true,
      bevelThickness: 0.07,
      bevelSize: 0.07,
      bevelSegments: 2,
    });
    plinthGeo.rotateX(-Math.PI / 2);
    const plinthMesh = new THREE.Mesh(plinthGeo, darkSlateMat);
    plinthMesh.castShadow = !isSoftwareGl;
    plinthMesh.receiveShadow = !isSoftwareGl;
    spireGroup.add(plinthMesh);

    const columnGeo = new THREE.CylinderGeometry(0.68, 0.92, 1.8, 16);
    const columnMesh = new THREE.Mesh(columnGeo, brushedMetalMat);
    columnMesh.position.y = 1.3;
    columnMesh.castShadow = !isSoftwareGl;
    spireGroup.add(columnMesh);

    // Lathe parabolic collector collar
    const lathePts = [
      new THREE.Vector2(0.42, 0),
      new THREE.Vector2(0.85, 0.14),
      new THREE.Vector2(1.38, 0.42),
      new THREE.Vector2(1.52, 0.56),
    ];
    const dishGeo = new THREE.LatheGeometry(lathePts, 32);
    const dishMesh = new THREE.Mesh(dishGeo, darkSlateMat);
    dishMesh.position.y = 2.08;
    dishMesh.castShadow = !isSoftwareGl;
    spireGroup.add(dishMesh);

    const collarTorus = new THREE.Mesh(
      new THREE.TorusGeometry(1.5, 0.055, 14, 48),
      brushedMetalMat
    );
    collarTorus.rotation.x = Math.PI / 2;
    collarTorus.position.y = 2.64;
    spireGroup.add(collarTorus);

    const coreGeo = new THREE.OctahedronGeometry(0.56, 0);
    const coreMat = new THREE.MeshStandardMaterial({
      color: 0x60a5fa,
      emissive: 0x3b82f6,
      emissiveIntensity: 1.25,
      roughness: 0.18,
      metalness: 0.8,
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    coreMesh.position.y = 3.18;
    spireGroup.add(coreMesh);

    const domeMesh = new THREE.Mesh(
      new THREE.SphereGeometry(1.12, 32, 24, 0, Math.PI * 2, 0, Math.PI * 0.55),
      glassDomeMat
    );
    domeMesh.position.y = 2.64;
    spireGroup.add(domeMesh);

    // Twin TubeGeometry orbital rings
    const orbitPtsA: THREE.Vector3[] = [];
    const orbitPtsB: THREE.Vector3[] = [];
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      orbitPtsA.push(new THREE.Vector3(Math.cos(a) * 2.15, Math.sin(a) * 0.45, Math.sin(a) * 2.15));
      orbitPtsB.push(new THREE.Vector3(Math.cos(a) * 2.45, -Math.sin(a) * 0.62, Math.sin(a) * 2.45));
    }
    const curveA = new THREE.CatmullRomCurve3(orbitPtsA, true);
    const curveB = new THREE.CatmullRomCurve3(orbitPtsB, true);
    const orbitRingA = new THREE.Mesh(
      new THREE.TubeGeometry(curveA, 64, 0.032, 8, true),
      brushedMetalMat
    );
    orbitRingA.position.y = 3.18;
    spireGroup.add(orbitRingA);

    const orbitRingB = new THREE.Mesh(
      new THREE.TubeGeometry(curveB, 64, 0.026, 8, true),
      perimeterRingMat
    );
    orbitRingB.position.y = 3.18;
    spireGroup.add(orbitRingB);

    scene.add(spireGroup);

    // 2) Six Composite Department Towers arranged radially
    const towerRigs: TowerRig[] = [];
    const padShape = createRoundedHexShape(1.12);
    const padGeo = new THREE.ExtrudeGeometry(padShape, {
      depth: 0.24,
      bevelEnabled: true,
      bevelThickness: 0.05,
      bevelSize: 0.05,
      bevelSegments: 2,
    });
    padGeo.rotateX(-Math.PI / 2);

    const shaftGeo = new THREE.CylinderGeometry(0.62, 0.72, 1, 6);
    // Shift geometry origin so y=0 sits cleanly on base pad
    shaftGeo.translate(0, 0.5, 0);

    const ribGeo = new THREE.BoxGeometry(0.08, 1, 0.14);
    ribGeo.translate(0, 0.5, 0);

    const initialDepts = datasetRef.current.departments;
    initialDepts.forEach((dept, idx) => {
      const angle = (idx / initialDepts.length) * Math.PI * 2 - Math.PI / 3;
      const radius = 6.2;
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;
      const accentHex = DEPT_COLORS[idx % DEPT_COLORS.length];

      const group = new THREE.Group();
      group.position.set(x, 0, z);
      group.lookAt(0, 0, 0);

      // Contact shadow disc
      const shadowDisc = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 3.2), shadowMat);
      shadowDisc.rotation.x = -Math.PI / 2;
      shadowDisc.position.y = 0.012;
      group.add(shadowDisc);

      // Beveled hex base pad
      const padMesh = new THREE.Mesh(padGeo, darkSlateMat);
      padMesh.castShadow = !isSoftwareGl;
      padMesh.receiveShadow = !isSoftwareGl;
      padMesh.layers.enable(1);
      padMesh.userData.departmentName = dept.name;
      group.add(padMesh);

      // Main architectural shaft
      const shaftMat = new THREE.MeshStandardMaterial({
        color: 0x20232b,
        roughness: 0.55,
        metalness: 0.24,
      });
      const shaft = new THREE.Mesh(shaftGeo, shaftMat);
      shaft.position.y = 0.26;
      shaft.castShadow = !isSoftwareGl;
      shaft.receiveShadow = !isSoftwareGl;
      shaft.layers.enable(1);
      shaft.userData.departmentName = dept.name;
      group.add(shaft);

      // 4 metallic tension ribs
      const ribs: THREE.Mesh[] = [];
      for (let r = 0; r < 4; r++) {
        const ra = (r / 4) * Math.PI * 2 + Math.PI / 4;
        const rib = new THREE.Mesh(ribGeo, brushedMetalMat);
        rib.position.set(Math.cos(ra) * 0.68, 0.26, Math.sin(ra) * 0.68);
        rib.rotation.y = -ra;
        rib.castShadow = !isSoftwareGl;
        rib.layers.enable(1);
        rib.userData.departmentName = dept.name;
        group.add(rib);
        ribs.push(rib);
      }

      // Luminous department crown group
      const crown = new THREE.Group();
      const crownMat = new THREE.MeshStandardMaterial({
        color: accentHex,
        emissive: accentHex,
        emissiveIntensity: 0.65,
        roughness: 0.22,
        metalness: 0.78,
      });

      const crownCap = new THREE.Mesh(
        new THREE.CylinderGeometry(0.56, 0.68, 0.22, 6),
        brushedMetalMat
      );
      crownCap.layers.enable(1);
      crownCap.userData.departmentName = dept.name;
      crown.add(crownCap);

      const haloRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.68, 0.05, 12, 32),
        crownMat
      );
      haloRing.rotation.x = Math.PI / 2;
      haloRing.position.y = 0.14;
      haloRing.layers.enable(1);
      haloRing.userData.departmentName = dept.name;
      crown.add(haloRing);

      const beaconTip = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.24, 0),
        crownMat
      );
      beaconTip.position.y = 0.44;
      beaconTip.layers.enable(1);
      beaconTip.userData.departmentName = dept.name;
      crown.add(beaconTip);

      group.add(crown);
      scene.add(group);

      const initHeight = THREE.MathUtils.clamp(
        ((dept.averageScore - 55) / 45) * 4.2 + 1.8,
        1.5,
        6.2
      );
      towerRigs.push({
        group,
        shaft,
        ribs,
        crown,
        crownMat,
        currentHeight: initHeight,
        targetHeight: initHeight,
        department: dept,
      });
    });
    towersRef.current = towerRigs;

    // 3) InstancedMesh Metric Constellation Ring (48 orbiting beacon nodes)
    const BEACON_COUNT = 48;
    const beaconGeo = new THREE.OctahedronGeometry(0.11, 0);
    const beaconMat = new THREE.MeshStandardMaterial({
      color: 0x93c5fd,
      emissive: 0x2563eb,
      emissiveIntensity: 0.7,
      roughness: 0.25,
      metalness: 0.82,
    });
    const instancedBeacons = new THREE.InstancedMesh(
      beaconGeo,
      beaconMat,
      BEACON_COUNT
    );
    for (let i = 0; i < BEACON_COUNT; i++) {
      const a = (i / BEACON_COUNT) * Math.PI * 2;
      _vec3A.set(Math.cos(a) * 9.6, 0.55 + (i % 3) * 0.22, Math.sin(a) * 9.6);
      _quat.identity();
      _scale.setScalar(1);
      _mat4.compose(_vec3A, _quat, _scale);
      instancedBeacons.setMatrixAt(i, _mat4);
    }
    instancedBeacons.instanceMatrix.needsUpdate = true;
    instancedBeacons.computeBoundingSphere();
    scene.add(instancedBeacons);

    // Raycasting setup on layer 1
    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);
    const pointer = new THREE.Vector2();
    let pointerDownXY = { x: 0, y: 0 };

    const updatePointer = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownXY = { x: e.clientX, y: e.clientY };
    };

    const onPointerMove = (e: PointerEvent) => {
      updatePointer(e);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(scene.children, true);
      const hitName = hits[0]?.object?.userData?.departmentName as string | undefined;
      renderer.domElement.style.cursor = hitName ? 'pointer' : 'grab';
      setHoveredDeptName((prev) => (prev === (hitName ?? null) ? prev : hitName ?? null));
    };

    const onPointerUp = (e: PointerEvent) => {
      const dx = e.clientX - pointerDownXY.x;
      const dy = e.clientY - pointerDownXY.y;
      if (Math.hypot(dx, dy) > 6) return;
      updatePointer(e);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(scene.children, true);
      const hitName = hits[0]?.object?.userData?.departmentName as string | undefined;
      if (hitName) {
        setSelectedDeptName(hitName);
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    // ResizeObserver for crisp layout transitions (e.g. sidebar collapse / fullscreen)
    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const nextW = Math.max(entry.contentRect.width, 320);
      const nextH = Math.max(entry.contentRect.height, 360);
      camera.aspect = nextW / nextH;
      camera.updateProjectionMatrix();
      renderer.setSize(nextW, nextH);
    });
    resizeObserver.observe(mount);

    // Animation Loop (software-WebGL paced vs hardware rAF)
    let rafId = 0;
    let swTimeoutId: ReturnType<typeof setTimeout> | null = null;
    let disposed = false;
    let prevTime = performance.now();
    let elapsed = 0;

    const afterDraw = (callback: () => void, drawMs: number) => {
      if (disposed) return;
      if (isSoftwareGl) {
        swTimeoutId = setTimeout(callback, Math.max(0, 32 - drawMs));
      } else {
        rafId = requestAnimationFrame(callback);
      }
    };

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min((now - prevTime) / 1000, 0.1);
      prevTime = now;
      elapsed += dt;

      // Animate central meridian spire
      coreMesh.rotation.y += dt * 0.75;
      coreMesh.position.y = 3.18 + Math.sin(elapsed * 1.8) * 0.09;
      orbitRingA.rotation.y += dt * 0.42;
      orbitRingB.rotation.y -= dt * 0.34;
      orbitRingB.rotation.z = Math.sin(elapsed * 0.6) * 0.12;

      // Smoothly damp department towers and selection glow
      for (const rig of towerRigs) {
        rig.currentHeight = THREE.MathUtils.damp(
          rig.currentHeight,
          rig.targetHeight,
          6,
          dt
        );
        rig.shaft.scale.y = rig.currentHeight;
        for (const rib of rig.ribs) {
          rib.scale.y = rig.currentHeight;
        }
        rig.crown.position.y = 0.26 + rig.currentHeight + 0.11;
        rig.crown.rotation.y += dt * 0.45;

        const isSelected = selectedDeptRef.current === rig.department.name;
        const targetEmissive = isSelected ? 1.45 : 0.55;
        rig.crownMat.emissiveIntensity = THREE.MathUtils.damp(
          rig.crownMat.emissiveIntensity,
          targetEmissive,
          8,
          dt
        );
      }

      // Gently undulate instanced constellation beacons without allocating memory
      for (let i = 0; i < BEACON_COUNT; i++) {
        const a = (i / BEACON_COUNT) * Math.PI * 2 + elapsed * 0.08;
        const y = 0.52 + Math.sin(elapsed * 1.6 + i * 0.55) * 0.18;
        _vec3A.set(Math.cos(a) * 9.6, y, Math.sin(a) * 9.6);
        _quat.setFromAxisAngle(_vec3B.set(0, 1, 0), a + elapsed * 0.4);
        _scale.setScalar(0.9 + Math.sin(elapsed * 2 + i) * 0.15);
        _mat4.compose(_vec3A, _quat, _scale);
        instancedBeacons.setMatrixAt(i, _mat4);
      }
      instancedBeacons.instanceMatrix.needsUpdate = true;

      // Camera preset damping or gentle auto-orbit
      if (cameraTransitionRef.current.active) {
        camera.position.x = THREE.MathUtils.damp(
          camera.position.x,
          cameraTransitionRef.current.pos.x,
          5,
          dt
        );
        camera.position.y = THREE.MathUtils.damp(
          camera.position.y,
          cameraTransitionRef.current.pos.y,
          5,
          dt
        );
        camera.position.z = THREE.MathUtils.damp(
          camera.position.z,
          cameraTransitionRef.current.pos.z,
          5,
          dt
        );
        controls.target.x = THREE.MathUtils.damp(
          controls.target.x,
          cameraTransitionRef.current.target.x,
          5,
          dt
        );
        controls.target.y = THREE.MathUtils.damp(
          controls.target.y,
          cameraTransitionRef.current.target.y,
          5,
          dt
        );
        controls.target.z = THREE.MathUtils.damp(
          controls.target.z,
          cameraTransitionRef.current.target.z,
          5,
          dt
        );

        if (
          camera.position.distanceTo(cameraTransitionRef.current.pos) < 0.05 &&
          controls.target.distanceTo(cameraTransitionRef.current.target) < 0.05
        ) {
          cameraTransitionRef.current.active = false;
        }
      }

      controls.autoRotate = autoOrbitRef.current && !cameraTransitionRef.current.active;
      controls.autoRotateSpeed = 0.48;
      controls.update();

      const drawStart = performance.now();
      renderer.render(scene, camera);
      const drawMs = performance.now() - drawStart;
      afterDraw(tick, drawMs);
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      if (swTimeoutId !== null) clearTimeout(swTimeoutId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', onControlStart);
      controls.dispose();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);

      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.InstancedMesh) {
          obj.geometry.dispose();
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          for (const mat of mats) {
            if (mat) {
              const std = mat as THREE.MeshStandardMaterial;
              std.map?.dispose();
              std.roughnessMap?.dispose();
              std.metalnessMap?.dispose();
              std.emissiveMap?.dispose();
              mat.dispose();
            }
          }
        }
      });

      floorTex.dispose();
      metalTex.dispose();
      shadowTex.dispose();
      envTarget.dispose();
      pmrem.dispose();
      renderer.dispose();

      if (renderer.domElement.parentNode === mount) {
        mount.removeChild(renderer.domElement);
      }
      towersRef.current = [];
    };
  }, []);

  const applyCameraPreset = (presetId: CameraPresetId) => {
    const preset = CAMERA_PRESETS[presetId];
    setActivePreset(presetId);
    cameraTransitionRef.current.pos.set(...preset.pos);
    cameraTransitionRef.current.target.set(...preset.target);
    cameraTransitionRef.current.active = true;
  };

  const toggleFullscreen = async () => {
    const el = containerRef.current;
    if (!el) return;
    try {
      if (!document.fullscreenElement) {
        await el.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore fullscreen denial in restricted iframes
    }
  };

  const activeMetricLabel =
    metric === 'averageScore'
      ? 'Mean Score'
      : metric === 'passRate'
      ? 'Pass Rate'
      : 'Attendance';

  const activeMetricValue = selectedDepartment
    ? metric === 'averageScore'
      ? `${selectedDepartment.averageScore.toFixed(1)}%`
      : metric === 'passRate'
      ? `${selectedDepartment.passRate.toFixed(1)}%`
      : `${selectedDepartment.attendanceRate.toFixed(1)}%`
    : '—';

  return (
    <div
      ref={containerRef}
      className="relative w-full min-h-[580px] h-[calc(100vh-132px)] overflow-hidden rounded-2xl border border-white/[0.08] bg-[#09090B]"
    >
      {/* Dedicated empty Three.js WebGL mount (zero React children) */}
      <div
        ref={canvasMountRef}
        className="absolute inset-0 h-full w-full"
        aria-label="Interactive 3D Department Observatory"
      />

      {/* Top-Left Compact Telemetry Card (NO backdrop-filter over WebGL) */}
      {selectedDepartment && (
        <div className="pointer-events-auto absolute left-4 top-4 z-10 w-72 rounded-xl border border-white/[0.1] bg-[#141519]/95 p-4 shadow-xl">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="text-[11px] font-medium text-[#71717A]">
                {hoveredDeptName ? `Hovering: ${hoveredDeptName}` : 'Selected Department Tower'}
              </div>
              <h2 className="mt-0.5 font-heading text-base font-bold text-[#F8FAFC]">
                {selectedDepartment.name}
              </h2>
            </div>
            <span className="font-mono-num text-sm font-bold text-[#3B82F6]">
              {activeMetricValue}
            </span>
          </div>

          <div className="mt-3 grid grid-cols-3 gap-2 border-t border-white/[0.07] pt-3 text-xs">
            <div>
              <div className="text-[10px] text-[#71717A]">Mean Score</div>
              <div className="mt-0.5 font-semibold text-[#F8FAFC] tabular-nums">
                {selectedDepartment.averageScore.toFixed(1)}%
              </div>
            </div>
            <div>
              <div className="text-[10px] text-[#71717A]">Pass Rate</div>
              <div className="mt-0.5 font-semibold text-[#34D399] tabular-nums">
                {selectedDepartment.passRate.toFixed(1)}%
              </div>
            </div>
            <div>
              <div className="text-[10px] text-[#71717A]">Attendance</div>
              <div className="mt-0.5 font-semibold text-[#22D3EE] tabular-nums">
                {selectedDepartment.attendanceRate.toFixed(1)}%
              </div>
            </div>
          </div>

          <div className="mt-2.5 flex items-center justify-between text-[11px] text-[#A1A1AA] tabular-nums">
            <span>{selectedDepartment.enrolledStudents} students</span>
            <span>{selectedDepartment.honorsCount} honors · {selectedDepartment.atRiskCount} at-risk</span>
          </div>
        </div>
      )}

      {/* Top-Right Compact Utility Buttons (NO backdrop-filter) */}
      <div className="absolute right-4 top-4 z-10 flex items-center gap-2">
        <button
          type="button"
          onClick={() => setControlsVisible((prev) => !prev)}
          className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.1] bg-[#141519]/95 px-3 py-2 text-xs font-medium text-[#E4E4E7] hover:border-white/[0.2] hover:text-white transition-colors"
          title="Toggle bottom controls (H)"
        >
          {controlsVisible ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
          <span>{controlsVisible ? 'Hide Controls' : 'Show Controls'}</span>
          {controlsVisible ? (
            <ChevronDown className="h-3.5 w-3.5 text-[#71717A]" />
          ) : (
            <ChevronUp className="h-3.5 w-3.5 text-[#71717A]" />
          )}
        </button>

        <button
          type="button"
          onClick={toggleFullscreen}
          aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/[0.1] bg-[#141519]/95 text-[#A1A1AA] hover:border-white/[0.2] hover:text-white transition-colors"
        >
          {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
        </button>
      </div>

      {/* Collapsible Bottom Control Dock (solid dark obsidian, zero backdrop-filter) */}
      {controlsVisible && (
        <div className="absolute bottom-4 left-1/2 z-10 flex w-[calc(100%-2rem)] max-w-4xl -translate-x-1/2 flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.1] bg-[#141519]/95 px-4 py-3 shadow-2xl">
          {/* Metric Height Mode */}
          <div className="flex items-center gap-1.5">
            <span className="mr-1 text-[11px] font-medium text-[#71717A]">
              Height:
            </span>
            {(
              [
                { id: 'averageScore', label: 'Avg Score' },
                { id: 'passRate', label: 'Pass Rate' },
                { id: 'attendanceRate', label: 'Attendance' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setMetric(opt.id)}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  metric === opt.id
                    ? 'bg-[#3B82F6] text-white'
                    : 'bg-[#1C1E24] text-[#A1A1AA] hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Camera Presets */}
          <div className="flex items-center gap-1.5">
            <Camera className="mr-0.5 h-3.5 w-3.5 text-[#71717A]" />
            {(Object.keys(CAMERA_PRESETS) as CameraPresetId[]).map((presetKey) => (
              <button
                key={presetKey}
                type="button"
                onClick={() => applyCameraPreset(presetKey)}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  activePreset === presetKey
                    ? 'bg-[#27272A] text-white border border-white/[0.15]'
                    : 'bg-[#1C1E24] text-[#A1A1AA] hover:text-white'
                }`}
              >
                {CAMERA_PRESETS[presetKey].label}
              </button>
            ))}
          </div>

          {/* Orbit & Reset */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setAutoOrbit((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                autoOrbit
                  ? 'bg-[#22D3EE]/15 text-[#22D3EE] border border-[#22D3EE]/30'
                  : 'bg-[#1C1E24] text-[#A1A1AA] hover:text-white'
              }`}
            >
              <Orbit className="h-3.5 w-3.5" />
              <span>{autoOrbit ? 'Orbit On' : 'Orbit Off'}</span>
            </button>

            <button
              type="button"
              onClick={() => applyCameraPreset('overview')}
              className="inline-flex items-center gap-1 rounded-lg bg-[#1C1E24] px-2.5 py-1.5 text-xs font-medium text-[#A1A1AA] hover:text-white transition-colors"
              title={`Reset camera (${activeMetricLabel})`}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
