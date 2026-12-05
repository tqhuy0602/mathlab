import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import styles from './MatlabSurfacePlot.module.css';

export interface MatlabSurfacePlotProps {
  className?: string;
  paused?: boolean;
}

const surfaceHeight = (x: number, y: number): number =>
  2.6 * Math.exp(-0.7 * ((x - 0.8) ** 2 + (y - 0.3) ** 2)) -
  1.6 * Math.exp(-0.7 * ((x + 1.1) ** 2 + (y + 0.6) ** 2));

const PALETTE_STOPS: readonly (readonly [number, string])[] = [
  [0.0, '#72F4FF'],
  [0.18, '#38D4FF'],
  [0.36, '#2E7BFF'],
  [0.47, '#2259DF'],
  [0.57, '#8B5CE6'],
  [0.69, '#FF602B'],
  [0.84, '#FF8F32'],
  [1.0, '#FFE074'],
];

const FLOOR_Y = -1.9;
const ROTATION_AMPLITUDE = 0.21; // ~12 deg
const ROTATION_PERIOD_S = 18;
const FLOAT_AMPLITUDE = 0.04;
const FLOAT_PERIOD_S = 6;

export function MatlabSurfacePlot({ className, paused = false }: MatlabSurfacePlotProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const pausedRef = useRef(paused);
  const syncRef = useRef<(() => void) | null>(null);
  const [fallback, setFallback] = useState(false);

  pausedRef.current = paused;

  useEffect(() => {
    syncRef.current?.();
  }, [paused]);

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    } catch {
      el.dataset.fallback = 'true';
      setFallback(true);
      return;
    }

    delete el.dataset.fallback;
    setFallback(false);

    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const group = new THREE.Group();
    scene.add(group);

    const camera = new THREE.OrthographicCamera(-5, 5, 4, -4, 0.1, 100);
    camera.position.set(8, 5.5, 10);
    camera.lookAt(0, 0.45, 0);

    const paletteStops = PALETTE_STOPS.map(([stop, hex]) => [stop, new THREE.Color(hex)] as const);

    // Surface: dense 100x100 sampling, smooth normals, and height-based vertex colors.
    const geometry = new THREE.PlaneGeometry(6, 6, 100, 100);
    const pos = geometry.attributes.position as THREE.BufferAttribute;
    let min = Infinity;
    let max = -Infinity;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = surfaceHeight(x, y);
      pos.setXYZ(i, x, z, -y);
      if (z < min) min = z;
      if (z > max) max = z;
    }
    pos.needsUpdate = true;
    geometry.computeVertexNormals();

    const rgb: number[] = [];
    const span = max - min || 1;
    const colorScratch = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const t = THREE.MathUtils.clamp((pos.getY(i) - min) / span, 0, 1);
      let idx = 0;
      while (idx < paletteStops.length - 2 && t > paletteStops[idx + 1]![0]) {
        idx++;
      }
      const [t0, c0] = paletteStops[idx]!;
      const [t1, c1] = paletteStops[idx + 1]!;
      const localT = t1 > t0 ? THREE.MathUtils.clamp((t - t0) / (t1 - t0), 0, 1) : 0;
      colorScratch.copy(c0).lerp(c1, localT);
      rgb.push(colorScratch.r, colorScratch.g, colorScratch.b);
    }
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(rgb, 3));

    const surfaceMaterial = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.42,
      metalness: 0.04,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1,
    });
    group.add(new THREE.Mesh(geometry, surfaceMaterial));

    const addLine = (points: THREE.Vector3[], material: THREE.LineBasicMaterial) => {
      const obj = new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), material);
      group.add(obj);
      return obj;
    };

    // Quadrilateral surface mesh: two orthogonal curve families (~20x20), softly glowing.
    const meshMat = new THREE.LineBasicMaterial({
      color: '#D8F6FF',
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
    });
    for (let i = 0; i <= 20; i++) {
      const u = -3 + i * 0.3;
      const familyA: THREE.Vector3[] = [];
      const familyB: THREE.Vector3[] = [];
      for (let j = 0; j <= 120; j++) {
        const v = -3 + j * 0.05;
        familyA.push(new THREE.Vector3(u, surfaceHeight(u, v) + 0.012, -v));
        familyB.push(new THREE.Vector3(v, surfaceHeight(v, u) + 0.012, -u));
      }
      addLine(familyA, meshMat);
      addLine(familyB, meshMat);
    }

    // Subtle floor grid.
    const grid = new THREE.GridHelper(6, 12, '#9ED3FF', '#4DA3FF');
    grid.position.y = FLOOR_Y;
    const gridMaterials = Array.isArray(grid.material) ? grid.material : [grid.material];
    for (const mat of gridMaterials) {
      mat.transparent = true;
      mat.opacity = 0.22;
      mat.depthWrite = false;
    }
    group.add(grid);

    // Decorative contour ellipses projected on the floor plane under peak (orange) and valley (cyan).
    const contourWarmMat = new THREE.LineBasicMaterial({
      color: '#FF8F32',
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
    });
    for (let i = 1; i <= 4; i++) {
      const points: THREE.Vector3[] = [];
      for (let j = 0; j <= 120; j++) {
        const angle = (j / 120) * Math.PI * 2;
        points.push(
          new THREE.Vector3(
            0.8 + i * 0.28 * Math.cos(angle),
            FLOOR_Y + 0.02,
            -0.3 + i * 0.22 * Math.sin(angle),
          ),
        );
      }
      addLine(points, contourWarmMat);
    }

    const contourCoolMat = new THREE.LineBasicMaterial({
      color: '#63D6FF',
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    });
    for (let i = 1; i <= 3; i++) {
      const points: THREE.Vector3[] = [];
      for (let j = 0; j <= 100; j++) {
        const angle = (j / 100) * Math.PI * 2;
        points.push(
          new THREE.Vector3(
            -1.1 + i * 0.24 * Math.cos(angle),
            FLOOR_Y + 0.02,
            0.6 + i * 0.2 * Math.sin(angle),
          ),
        );
      }
      addLine(points, contourCoolMat);
    }

    // Coordinate axes and camera-facing labels.
    const addLabel = (text: string, point: THREE.Vector3) => {
      const canvas = document.createElement('canvas');
      canvas.width = 128;
      canvas.height = 128;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.font = 'italic 600 76px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#D4EEFF';
        ctx.fillText(text, 64, 64);
      }
      const texture = new THREE.CanvasTexture(canvas);
      texture.colorSpace = THREE.SRGBColorSpace;
      const sprite = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: texture,
          transparent: true,
          depthWrite: false,
        }),
      );
      sprite.position.copy(point);
      sprite.scale.set(0.56, 0.56, 1);
      group.add(sprite);
    };

    const origin = new THREE.Vector3(-3, FLOOR_Y, -3);
    const axes: readonly [THREE.Vector3, number, string][] = [
      [new THREE.Vector3(1, 0, 0), 6.4, 'x'],
      [new THREE.Vector3(0, 0, 1), 6.4, 'y'],
      [new THREE.Vector3(0, 1, 0), 4.65, 'z'],
    ];
    for (const [dir, length, name] of axes) {
      const arrow = new THREE.ArrowHelper(dir, origin, length, 0xb8e6ff, 0.2, 0.12);
      for (const part of [arrow.line.material, arrow.cone.material]) {
        const mats = Array.isArray(part) ? part : [part];
        for (const m of mats) {
          m.transparent = true;
          m.opacity = 0.9;
          m.depthWrite = false;
        }
      }
      group.add(arrow);
      addLabel(name, origin.clone().addScaledVector(dir, length + 0.24));
    }

    // Lighting.
    scene.add(new THREE.AmbientLight(0xffffff, 1.45));
    const key = new THREE.DirectionalLight(0xfff4d2, 2.2);
    key.position.set(2, 8, 4);
    scene.add(key);
    const fill = new THREE.DirectionalLight(0x63d6ff, 1.15);
    fill.position.set(-5, 2.5, -3);
    scene.add(fill);

    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let visible = true;
    let hasSize = false;
    let elapsedMs = 0;
    let lastNow: number | null = null;

    const frame = (now: number) => {
      if (lastNow === null) lastNow = now;
      elapsedMs += now - lastNow;
      lastNow = now;
      const t = elapsedMs / 1000;
      group.rotation.y = Math.sin((t * 2 * Math.PI) / ROTATION_PERIOD_S) * ROTATION_AMPLITUDE;
      group.position.y = Math.sin((t * 2 * Math.PI) / FLOAT_PERIOD_S) * FLOAT_AMPLITUDE;
      renderer.render(scene, camera);
    };

    const sync = () => {
      renderer.setAnimationLoop(null);
      lastNow = null;
      if (motion.matches) {
        group.rotation.y = 0;
        group.position.y = 0;
        if (hasSize) renderer.render(scene, camera);
        return;
      }
      if (!pausedRef.current && visible && !document.hidden && hasSize) {
        renderer.setAnimationLoop(frame);
      } else if (hasSize) {
        renderer.render(scene, camera);
      }
    };
    syncRef.current = sync;

    const resize = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      if (w <= 0 || h <= 0) {
        hasSize = false;
        sync();
        return;
      }
      hasSize = true;
      const aspect = w / h;
      const half = Math.max(4.45, 5.4 / aspect);
      camera.left = -half * aspect;
      camera.right = half * aspect;
      camera.top = half;
      camera.bottom = -half;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(w, h, false);
      renderer.render(scene, camera);
      sync();
    };

    const ro = new ResizeObserver(resize);
    ro.observe(el);

    const io = new IntersectionObserver((entries) => {
      visible = Boolean(entries[0]?.isIntersecting);
      sync();
    });
    io.observe(el);

    const handleContextLost = (event: Event) => {
      event.preventDefault();
      renderer.setAnimationLoop(null);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);

    motion.addEventListener('change', sync);
    document.addEventListener('visibilitychange', sync);
    resize();

    return () => {
      syncRef.current = null;
      renderer.setAnimationLoop(null);
      ro.disconnect();
      io.disconnect();
      motion.removeEventListener('change', sync);
      document.removeEventListener('visibilitychange', sync);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);

      const geometries = new Set<THREE.BufferGeometry>();
      const materials = new Set<THREE.Material>();
      const textures = new Set<THREE.Texture>();
      scene.traverse((obj) => {
        if ('geometry' in obj && obj.geometry instanceof THREE.BufferGeometry) {
          geometries.add(obj.geometry);
        }
        if ('material' in obj && obj.material) {
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          for (const mat of mats) {
            if (!(mat instanceof THREE.Material)) continue;
            materials.add(mat);
            if ('map' in mat && mat.map instanceof THREE.Texture) {
              textures.add(mat.map);
            }
          }
        }
      });
      textures.forEach((t) => t.dispose());
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  const rootClassName = className ? `${styles.surfaceVisual} ${className}` : styles.surfaceVisual;

  return (
    <div ref={hostRef} className={rootClassName} aria-hidden="true">
      {fallback && (
        <svg className={styles.fallbackSvg} viewBox="0 0 220 130" fill="none">
          <path
            d="M110 48.3L194 83.8L110 119.3L26 83.8Z"
            stroke="currentColor"
            strokeOpacity="0.22"
            strokeWidth="1"
            strokeDasharray="3 3"
          />
          <path d="M110 48.3L110 8" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1" />
          <g strokeLinecap="round" strokeLinejoin="round">
            <path
              d="M110 38.3L101.6 43.6L93.2 49.1L84.8 54.2L76.4 58.5L68 62.3L59.6 65.7L51.2 68.4L42.8 70.4L34.4 72L26 73.8M110 38.3L118.4 43.6L126.8 49.1L135.2 54.2L143.6 58.5L152 62.3L160.4 65.7L168.8 68.4L177.2 70.4L185.6 72L194 73.8M194 73.8L185.6 79.1L177.2 84.6L168.8 89.7L160.4 94.1L152 97.9L143.6 101.2L135.2 103.9L126.8 105.9L118.4 107.6L110 109.3M26 73.8L34.4 79.1L42.8 84.6L51.2 89.7L59.6 94.1L68 97.9L76.4 101.2L84.8 103.9L93.2 105.9L101.6 107.6L110 109.3"
              stroke="currentColor"
              strokeOpacity="0.32"
              strokeWidth="1"
            />
            <path
              d="M126.8 49.1L118.4 55.2L110 59.4L101.6 60.8L93.2 61L84.8 63L76.4 68.1L68 75L59.6 80.7L51.2 83.7L42.8 84.6M93.2 49.1L101.6 55.2L110 59.4L118.4 60.8L126.8 61L135.2 63L143.6 68.1L152 75L160.4 80.7L168.8 83.7L177.2 84.6M143.6 58.5L135.2 62.7L126.8 61L118.4 53.4L110 45L101.6 43.4L93.2 52.1L84.8 67.6L76.4 82.4L68 91.1L59.6 94.1M76.4 58.5L84.8 62.7L93.2 61L101.6 53.4L110 45L118.4 43.4L126.8 52.1L135.2 67.6L143.6 82.4L152 91.1L160.4 94.1"
              stroke="#53E5FF"
              strokeOpacity="0.45"
              strokeWidth="1"
            />
            <path
              d="M152 62.3L143.6 66L135.2 63L126.8 53.5L118.4 43.4L110 41L101.6 50.5L93.2 67.7L84.8 84.3L76.4 94.4L68 97.9M68 62.3L76.4 66L84.8 63L93.2 53.5L101.6 43.4L110 41L118.4 50.5L126.8 67.7L135.2 84.3L143.6 94.4L152 97.9"
              stroke="#FFAE39"
              strokeWidth="1.5"
            />
          </g>
        </svg>
      )}
    </div>
  );
}

export default MatlabSurfacePlot;
