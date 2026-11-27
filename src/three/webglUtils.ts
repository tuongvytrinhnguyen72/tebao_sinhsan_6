import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

/**
 * Detect software WebGL renderers (SwiftShader, llvmpipe, WARP) from the GPU renderer string.
 * Used strictly for rendering cost tuning (pixel ratio, antialias, shadows, transmission, frame pacing)
 * while keeping scene content, geometry, and educational logic identical across all devices.
 */
export const isSoftwareGl: boolean = (() => {
  if (typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
})();

export function createStudioRenderer(canvas?: HTMLCanvasElement): THREE.WebGLRenderer {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: !isSoftwareGl,
    alpha: false,
    powerPreference: 'high-performance',
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = !isSoftwareGl;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  return renderer;
}

export function createStudioEnvironment(renderer: THREE.WebGLRenderer): THREE.Texture {
  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
  pmremGenerator.dispose();
  return envTex;
}

/**
 * Configure a balanced 3-point warm/cool scientific studio lighting rig with horizon-matched fog.
 */
export function setupMicroscopyLighting(
  scene: THREE.Scene,
  bgHex: number = 0x0c1424
): void {
  scene.background = new THREE.Color(bgHex);
  scene.fog = new THREE.FogExp2(bgHex, 0.022);

  // Cool sky / deep microscopy floor hemisphere fill
  const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x0f172a, 0.72);
  scene.add(hemiLight);

  // Warm key directional light
  const keyLight = new THREE.DirectionalLight(0xfff5e6, 1.55);
  keyLight.position.set(7, 11, 8);
  if (!isSoftwareGl) {
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 35;
    keyLight.shadow.camera.left = -10;
    keyLight.shadow.camera.right = 10;
    keyLight.shadow.camera.top = 10;
    keyLight.shadow.camera.bottom = -10;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
  }
  scene.add(keyLight);

  // Cool fill light from opposite flank
  const fillLight = new THREE.DirectionalLight(0x7dd3fc, 0.65);
  fillLight.position.set(-8, 4, -5);
  scene.add(fillLight);

  // Crisp rim backlight to highlight translucent cell membranes
  const rimLight = new THREE.DirectionalLight(0xe0f2fe, 0.85);
  rimLight.position.set(-2, 6, -10);
  scene.add(rimLight);
}

/**
 * Generates a subtle procedural organic lipid-bilayer bump/albedo texture using HTML5 Canvas.
 */
export function createMembraneTexture(
  renderer: THREE.WebGLRenderer,
  tintHex: string = '#7dd3fc'
): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = tintHex;
  ctx.fillRect(0, 0, size, size);

  // Subtle organic micro-vesicle speckles for lipid membrane depth
  for (let i = 0; i < 240; i++) {
    const x = (Math.sin(i * 12.9898) * 43758.5453 % 1 + 1) % 1 * size;
    const y = (Math.sin(i * 78.233) * 19341.123 % 1 + 1) % 1 * size;
    const r = 2 + (i % 6);
    const grad = ctx.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.16)');
    grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return tex;
}

/**
 * Generates a subtle radial contact shadow + microscopy petri grid disc for grounding cells.
 */
export function createLabStageDisc(
  renderer: THREE.WebGLRenderer,
  radius: number = 9,
  accentColor: string = 'rgba(56, 189, 248, 0.12)'
): THREE.Mesh {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const half = size / 2;

  ctx.clearRect(0, 0, size, size);

  // Soft radial pool
  const bgGrad = ctx.createRadialGradient(half, half, 10, half, half, half);
  bgGrad.addColorStop(0, accentColor);
  bgGrad.addColorStop(0.7, 'rgba(15, 23, 42, 0.12)');
  bgGrad.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, size, size);

  // Subtle concentric microscopy calibration rings
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
  ctx.lineWidth = 1.25;
  for (let r = 64; r < half - 10; r += 64) {
    ctx.beginPath();
    ctx.arc(half, half, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Subtle crosshair ticks
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.1)';
  ctx.beginPath();
  ctx.moveTo(half, 24);
  ctx.lineTo(half, size - 24);
  ctx.moveTo(24, half);
  ctx.lineTo(size - 24, half);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();

  const geo = new THREE.CircleGeometry(radius, 48);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = -1.65;
  return mesh;
}

/**
 * Software-WebGL-safe frame pacing using WebGL2 fenceSync so SwiftShader never starves the UI thread.
 */
export function scheduleNextFrame(
  renderer: THREE.WebGLRenderer,
  cb: () => void,
  setTimerId: (id: number) => void
): void {
  if (!isSoftwareGl) {
    setTimerId(window.requestAnimationFrame(cb));
    return;
  }

  const gl = renderer.getContext();
  if (typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext) {
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
      if (state === gl.UNSIGNALED) {
        setTimerId(window.setTimeout(poll, 6));
      } else {
        if (sync) gl.deleteSync(sync);
        setTimerId(window.setTimeout(cb, 75));
      }
    };
    setTimerId(window.setTimeout(poll, 6));
  } else {
    setTimerId(window.setTimeout(cb, 85));
  }
}
