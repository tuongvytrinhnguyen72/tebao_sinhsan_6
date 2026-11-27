import * as THREE from 'three';

export type PlantOrganelleId =
  | 'cell-wall'
  | 'cell-membrane'
  | 'cytoplasm'
  | 'vacuole'
  | 'nucleus'
  | 'chloroplast'
  | 'mitochondrion'
  | 'er'
  | 'golgi'
  | 'ribosome';

export interface PlantOrganelleMetadata {
  id: PlantOrganelleId;
  name: string;
  structure: string;
  functionText: string;
  accentHex: string;
}

export const PLANT_ORGANELLES: Record<PlantOrganelleId, PlantOrganelleMetadata> = {
  'cell-wall': {
    id: 'cell-wall',
    name: 'THÀNH TẾ BÀO',
    structure:
      'Lớp vỏ dày bằng xenlulôzơ nằm ngoài cùng, vững chắc, có các gờ góc nối với tế bào lân cận giúp định hình khối tế bào.',
    functionText:
      'Bảo vệ tế bào, quy định hình dạng ổn định và ngăn tế bào bị vỡ khi hút nước.',
    accentHex: '#4da83b',
  },
  'cell-membrane': {
    id: 'cell-membrane',
    name: 'MÀNG SINH CHẤT',
    structure:
      'Lớp màng mỏng, mềm dẻo nằm sát ngay phía trong thành tế bào, cấu tạo từ lớp kép photpholipit và prôtêin.',
    functionText:
      'Kiểm soát sự trao đổi các chất đi vào và đi ra khỏi tế bào, tiếp nhận tín hiệu môi trường.',
    accentHex: '#84cc16',
  },
  cytoplasm: {
    id: 'cytoplasm',
    name: 'TẾ BÀO CHẤT',
    structure:
      'Khối chất keo bán lỏng màu xanh nhạt lấp đầy không gian bên trong màng sinh chất, chứa dịch bào và nâng đỡ các bào quan.',
    functionText:
      'Là môi trường diễn ra các hoạt động trao đổi chất và phân bố ổn định các bào quan.',
    accentHex: '#22c55e',
  },
  vacuole: {
    id: 'vacuole',
    name: 'KHÔNG BÀO TRUNG TÂM',
    structure:
      'Khoang túi lớn màu xanh lam trong suốt chiếm phần lớn thể tích tế bào thực vật trưởng thành, chứa dịch tế bào và bao quanh bởi màng không bào.',
    functionText:
      'Tham gia dự trữ nước, chất dinh dưỡng, chất thải và duy trì sức trương giúp tế bào thực vật cứng cáp.',
    accentHex: '#0284c7',
  },
  nucleus: {
    id: 'nucleus',
    name: 'NHÂN TẾ BÀO',
    structure:
      'Khối hình cầu nổi bật nằm lệch về một phía ngoại vi, có màng nhân kép màu tím, bên trong chứa dịch nhân, hạch nhân màu vàng và vật chất di truyền.',
    functionText:
      'Chứa phần lớn vật chất di truyền và điều khiển mọi hoạt động sống của tế bào.',
    accentHex: '#9333ea',
  },
  chloroplast: {
    id: 'chloroplast',
    name: 'LỤC LẠP',
    structure:
      'Bào quan hình bầu dục màu xanh lục, có màng kép, chất nền và hệ thống túi tilacoit xếp chồng thành các grana nối nhau.',
    functionText:
      'Là nơi diễn ra quá trình quang hợp, chuyển hóa năng lượng ánh sáng thành năng lượng hóa học ở tế bào thực vật.',
    accentHex: '#15803d',
  },
  mitochondrion: {
    id: 'mitochondrion',
    name: 'TI THỂ',
    structure:
      'Hình bầu dục gồm màng ngoài nhẵn màu đỏ nâu và màng trong gấp nếp uốn lượn sâu tạo thành các mào ti thể chứa enzim hô hấp.',
    functionText:
      'Thực hiện hô hấp tế bào, tạo nguồn năng lượng (ATP) cung cấp cho các hoạt động sống.',
    accentHex: '#dc2626',
  },
  er: {
    id: 'er',
    name: 'LƯỚI NỘI CHẤT',
    structure:
      'Hệ thống màng gấp nếp uốn lượn bao quanh phần đáy nhân tế bào, gồm lưới nội chất hạt (có các hạt ribosome nhỏ bám trên bề mặt) và lưới nội chất trơn.',
    functionText:
      'Tổng hợp prôtêin (lưới hạt), tổng hợp lipit và vận chuyển các chất bên trong tế bào.',
    accentHex: '#eab308',
  },
  golgi: {
    id: 'golgi',
    name: 'BỘ MÁY GOLGI',
    structure:
      'Gồm các túi màng dẹt uốn cong mềm mại xếp chồng song song nhau cùng các túi tiết nhỏ xung quanh.',
    functionText:
      'Thu nhận, biến đổi, đóng gói và phân phối các sản phẩm (prôtêin, pôlisaccarit tạo thành tế bào).',
    accentHex: '#f59e0b',
  },
  ribosome: {
    id: 'ribosome',
    name: 'RIBOSOME',
    structure:
      'Các bào quan dạng hạt siêu nhỏ không có màng bao bọc, phân bố tự do trong tế bào chất và bám trên bề mặt lưới nội chất hạt.',
    functionText:
      'Là nơi trực tiếp diễn ra quá trình tổng hợp prôtêin cho tế bào.',
    accentHex: '#2563eb',
  },
};

export interface OrganellePartHandle {
  id: PlantOrganelleId;
  group: THREE.Object3D;
  homePos: THREE.Vector3;
  explodeOffset: THREE.Vector3;
  anchorLocal: THREE.Vector3;
  cameraOffset: THREE.Vector3;
  materials: THREE.MeshStandardMaterial[];
  baseEmissiveHex: number[];
  baseEmissiveIntensity: number[];
}

export interface PlantCellRig {
  root: THREE.Group;
  parts: Map<PlantOrganelleId, OrganellePartHandle>;
  pickableMeshes: THREE.Object3D[];
  setCutaway: (cutaway: boolean) => void;
  setExploded: (exploded: boolean) => void;
  setSelectedOrganelle: (id: PlantOrganelleId | null) => void;
  update: (dt: number, elapsed: number) => void;
  getWorldAnchor: (id: PlantOrganelleId, target: THREE.Vector3) => THREE.Vector3;
  getFocusCameraTarget: (id: PlantOrganelleId) => { pos: THREE.Vector3; target: THREE.Vector3 } | null;
  dispose: () => void;
}

/**
 * Evaluates the organic plant-cell horizontal contour radius at angle `theta`:
 * A plump rounded rectangle (superellipse) with 4 smooth flared middle-lamella corner ridges,
 * matching the iconic botanical cutaway silhouette in the reference illustration.
 */
function evalCellContour(theta: number, scaleX: number, scaleZ: number, flareAmp: number): { x: number; z: number } {
  const c = Math.cos(theta);
  const s = Math.sin(theta);
  const n = 3.2;
  const denom = Math.pow(Math.pow(Math.abs(c) / scaleX, n) + Math.pow(Math.abs(s) / scaleZ, n), 1 / n);
  const baseR = 1 / Math.max(denom, 0.0001);
  // 4 smooth flared corner ridges at ±45°, ±135°
  const cornerPeak = Math.pow(Math.abs(Math.sin(2 * theta)), 7.0);
  const r = baseR + flareAmp * cornerPeak;
  return { x: c * r, z: s * r };
}

/**
 * Builds the plump, curved 3D outer cellulose cell wall bowl with 4 flared corner ridges
 * tapering smoothly underneath into a rounded cushion base (no sharp boxy edges).
 */
function buildSculptedCellWallGeometry(
  radialSegs: number = 128,
  heightSegs: number = 28
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const sx = 2.02;
  const sz = 1.62;
  const topY = 0.42;
  const depthY = 1.56;

  for (let iy = 0; iy <= heightSegs; iy++) {
    const v = iy / heightSegs; // 0 = top cut edge, 1 = rounded bottom pole
    const y = topY - depthY * Math.sin(v * Math.PI * 0.5);

    // Gentle turgid outward bulge around upper-middle, then curving smoothly into plump base
    const radialEnvelope = Math.pow(Math.max(0.0001, Math.cos(v * Math.PI * 0.5)), 0.42) *
      (1.0 + 0.13 * Math.sin(v * Math.PI));
    const flareAmp = 0.36 * Math.pow(Math.max(0.0001, Math.cos(v * Math.PI * 0.5)), 0.34);

    for (let ix = 0; ix <= radialSegs; ix++) {
      const u = ix / radialSegs;
      const theta = u * Math.PI * 2;
      if (iy === heightSegs) {
        positions.push(0, topY - depthY, 0);
      } else {
        const pt = evalCellContour(theta, sx * radialEnvelope, sz * radialEnvelope, flareAmp);
        positions.push(pt.x, y, pt.z);
      }
      uvs.push(u * 2, 1 - v);
    }
  }

  const rowLen = radialSegs + 1;
  for (let iy = 0; iy < heightSegs; iy++) {
    for (let ix = 0; ix < radialSegs; ix++) {
      const a = iy * rowLen + ix;
      const b = (iy + 1) * rowLen + ix;
      const c = (iy + 1) * rowLen + (ix + 1);
      const d = iy * rowLen + (ix + 1);
      indices.push(a, d, b);
      indices.push(b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a clean, beveled horizontal ring mesh (used for the thick cut rim of the Cell Wall
 * and the distinct thinner inner Plasma Membrane rim).
 */
function buildContourRimGeometry(
  outerSx: number,
  outerSz: number,
  outerFlare: number,
  innerSx: number,
  innerSz: number,
  innerFlare: number,
  yTop: number,
  rimHeight: number,
  segs: number = 128
): THREE.BufferGeometry {
  const outerShape = new THREE.Shape();
  for (let i = 0; i <= segs; i++) {
    const theta = (i / segs) * Math.PI * 2;
    const pt = evalCellContour(theta, outerSx, outerSz, outerFlare);
    if (i === 0) outerShape.moveTo(pt.x, -pt.z);
    else outerShape.lineTo(pt.x, -pt.z);
  }
  outerShape.closePath();

  const innerHole = new THREE.Path();
  for (let i = 0; i <= segs; i++) {
    const theta = (i / segs) * Math.PI * 2;
    const pt = evalCellContour(theta, innerSx, innerSz, innerFlare);
    if (i === 0) innerHole.moveTo(pt.x, -pt.z);
    else innerHole.lineTo(pt.x, -pt.z);
  }
  innerHole.closePath();
  outerShape.holes.push(innerHole);

  const geo = new THREE.ExtrudeGeometry(outerShape, {
    depth: rimHeight,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.022,
    bevelSegments: 3,
    curveSegments: 1,
  });
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, yTop - rimHeight, 0);
  return geo;
}

/**
 * Builds a solid contour plate (for the recessed Cytoplasm bed and translucent Overview Lid).
 */
function buildContourPlateGeometry(
  sx: number,
  sz: number,
  flare: number,
  thickness: number,
  yTop: number,
  segs: number = 120
): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  for (let i = 0; i <= segs; i++) {
    const theta = (i / segs) * Math.PI * 2;
    const pt = evalCellContour(theta, sx, sz, flare);
    if (i === 0) shape.moveTo(pt.x, -pt.z);
    else shape.lineTo(pt.x, -pt.z);
  }
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.015,
    bevelSegments: 2,
  });
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, yTop - thickness, 0);
  return geo;
}

/**
 * Procedural vibrant botanical cell-wall texture (fresh sunlit leaf green -> rich verdant base)
 */
function createBotanicalWallTexture(): THREE.CanvasTexture {
  const w = 512;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0.0, '#b5eb47');
  grad.addColorStop(0.28, '#84d432');
  grad.addColorStop(0.68, '#53b324');
  grad.addColorStop(1.0, '#2e8019');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Subtle translucent organic vertical highlights & cellulose grain
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 64; i++) {
    const x = (i / 64) * w;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.bezierCurveTo(x + Math.sin(i) * 8, h * 0.33, x - Math.cos(i) * 8, h * 0.66, x, h);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

/**
 * Procedural nucleoplasm cross-section texture (rose-pink granular chromatin pattern like reference)
 */
function createNucleoplasmTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(size * 0.45, size * 0.45, 16, size * 0.5, size * 0.5, size * 0.55);
  grad.addColorStop(0, '#fbcfe8');
  grad.addColorStop(0.55, '#f472b6');
  grad.addColorStop(1, '#e11d8a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Delicate chromatin speckles & wavy filaments
  for (let i = 0; i < 120; i++) {
    const x = ((Math.sin(i * 12.9898) * 43758.5) % 1 + 1) % 1 * size;
    const y = ((Math.sin(i * 78.233) * 19341.2) % 1 + 1) % 1 * size;
    const r = 1.5 + (i % 4);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(157, 23, 77, 0.24)' : 'rgba(255, 241, 242, 0.26)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Procedural soft ground contact shadow disc beneath the plump 3D plant cell
 */
function createSoftContactShadow(): THREE.Mesh {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const half = size / 2;
  const grad = ctx.createRadialGradient(half, half, 12, half, half, half);
  grad.addColorStop(0, 'rgba(15, 23, 42, 0.26)');
  grad.addColorStop(0.55, 'rgba(15, 23, 42, 0.10)');
  grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const geo = new THREE.PlaneGeometry(5.6, 4.6);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = -1.24;
  return mesh;
}

/**
 * Builds the upgraded high-craft 3D Plant Cell closely matching the uploaded textbook illustrations:
 * - Sculpted plump organic leaf-green Cell Wall with 4 flared corner ridges & lime-yellow cut rim
 * - Distinct inner Plasma Membrane rim
 * - Smooth sunlit light-green Cytoplasm bed
 * - Large glossy sky-blue central Vacuole pillow on the left-rear
 * - Prominent purple cutaway Nucleus + pink nucleoplasm + golden spherical Nucleolus on right-rear
 * - Golden-amber lotus-cupped Rough & Smooth ER cradling the nucleus
 * - Undulating golden-orange Golgi ribbon stack in front-right
 * - High-contrast crimson cutaway Mitochondria with bright cream serpentine cristae
 * - Cutaway emerald Chloroplasts packed with coin-stacked Grana & stroma lamellae
 * - Tiny purple-gold vesicles + instanced micro-ribosomes
 */
export function createDetailedPlantCell3D(): PlantCellRig {
  const root = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];
  const parts = new Map<PlantOrganelleId, OrganellePartHandle>();
  const pickableMeshes: THREE.Object3D[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposables.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    disposables.push(t);
    return t;
  };

  // Soft grounded shadow underneath the cell
  const shadowMesh = createSoftContactShadow();
  trackGeo(shadowMesh.geometry);
  const shadowMat = shadowMesh.material as THREE.MeshBasicMaterial;
  if (shadowMat.map) trackTex(shadowMat.map);
  trackMat(shadowMat);
  root.add(shadowMesh);

  const registerPart = (
    id: PlantOrganelleId,
    group: THREE.Object3D,
    explodeOffset: THREE.Vector3,
    anchorLocal: THREE.Vector3,
    cameraOffset: THREE.Vector3
  ) => {
    const materials: THREE.MeshStandardMaterial[] = [];
    const baseEmissiveHex: number[] = [];
    const baseEmissiveIntensity: number[] = [];

    group.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.InstancedMesh) {
        obj.userData.organelleId = id;
        pickableMeshes.push(obj);
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((m) => {
          if (m instanceof THREE.MeshStandardMaterial && !materials.includes(m)) {
            materials.push(m);
            baseEmissiveHex.push(m.emissive.getHex());
            baseEmissiveIntensity.push(m.emissiveIntensity);
          }
        });
      }
    });

    parts.set(id, {
      id,
      group,
      homePos: group.position.clone(),
      explodeOffset,
      anchorLocal,
      cameraOffset,
      materials,
      baseEmissiveHex,
      baseEmissiveIntensity,
    });
  };

  const wallTex = trackTex(createBotanicalWallTexture());
  const nucleoTex = trackTex(createNucleoplasmTexture());

  // =========================================================================
  // 1. THÀNH TẾ BÀO (SCULPTED PLUMP BOTANICAL CELL WALL WITH 4 CORNER RIDGES)
  // =========================================================================
  const cellWallGroup = new THREE.Group();

  const wallBodyMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: wallTex,
      roughness: 0.36,
      metalness: 0.02,
      clearcoat: 0.35,
      clearcoatRoughness: 0.32,
      sheen: 0.25,
      sheenColor: new THREE.Color(0xd9f99d),
    })
  );
  const wallBodyGeo = trackGeo(buildSculptedCellWallGeometry(128, 28));
  const wallBodyMesh = new THREE.Mesh(wallBodyGeo, wallBodyMat);
  wallBodyMesh.castShadow = true;
  wallBodyMesh.receiveShadow = true;
  cellWallGroup.add(wallBodyMesh);

  // Thick bright lime-yellow beveled horizontal cut rim on top
  const wallRimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xdcf468,
      emissive: 0x3f6212,
      emissiveIntensity: 0.12,
      roughness: 0.34,
      metalness: 0.02,
    })
  );
  const wallRimGeo = trackGeo(
    buildContourRimGeometry(2.03, 1.63, 0.36, 1.84, 1.44, 0.16, 0.46, 0.12, 128)
  );
  const wallRimMesh = new THREE.Mesh(wallRimGeo, wallRimMat);
  wallRimMesh.receiveShadow = true;
  cellWallGroup.add(wallRimMesh);

  // Translucent botanical upper dome lid (visible in "Toàn cảnh", glides away in "Mặt cắt")
  const lidMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x86cc42,
      roughness: 0.24,
      metalness: 0.02,
      clearcoat: 0.65,
      transparent: true,
      opacity: 0.38,
      depthWrite: false,
    })
  );
  const lidGeo = trackGeo(buildContourPlateGeometry(2.0, 1.6, 0.34, 0.22, 0.68, 110));
  const lidMesh = new THREE.Mesh(lidGeo, lidMat);
  lidMesh.renderOrder = 7;
  cellWallGroup.add(lidMesh);

  root.add(cellWallGroup);
  registerPart(
    'cell-wall',
    cellWallGroup,
    new THREE.Vector3(0, -0.62, 0),
    new THREE.Vector3(1.65, 0.32, 1.25),
    new THREE.Vector3(0.4, 3.2, 5.2)
  );

  // =========================================================================
  // 2. MÀNG SINH CHẤT (CRISP INNER PLASMA MEMBRANE LINING)
  // =========================================================================
  const membraneGroup = new THREE.Group();
  const memMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xf4fa9c,
      emissive: 0x65a30d,
      emissiveIntensity: 0.14,
      roughness: 0.26,
      metalness: 0.02,
      clearcoat: 0.6,
    })
  );
  const memGeo = trackGeo(
    buildContourRimGeometry(1.83, 1.43, 0.14, 1.75, 1.35, 0.08, 0.44, 0.18, 120)
  );
  const memMesh = new THREE.Mesh(memGeo, memMat);
  memMesh.receiveShadow = true;
  membraneGroup.add(memMesh);
  root.add(membraneGroup);

  registerPart(
    'cell-membrane',
    membraneGroup,
    new THREE.Vector3(0, -0.22, 0),
    new THREE.Vector3(-1.35, 0.46, 1.22),
    new THREE.Vector3(-1.8, 2.2, 3.2)
  );

  // =========================================================================
  // 3. TẾ BÀO CHẤT (SMOOTH LUMINOUS LIGHT-GREEN CYTOPLASM BED)
  // =========================================================================
  const cytoplasmGroup = new THREE.Group();
  const cytoMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x78c843,
      emissive: 0x1e4610,
      emissiveIntensity: 0.12,
      roughness: 0.4,
      metalness: 0.0,
      clearcoat: 0.24,
      clearcoatRoughness: 0.36,
      transparent: true,
      opacity: 0.96,
    })
  );
  const cytoGeo = trackGeo(buildContourPlateGeometry(1.76, 1.36, 0.08, 0.34, 0.39, 110));
  const cytoMesh = new THREE.Mesh(cytoGeo, cytoMat);
  cytoMesh.receiveShadow = true;
  cytoplasmGroup.add(cytoMesh);
  root.add(cytoplasmGroup);

  registerPart(
    'cytoplasm',
    cytoplasmGroup,
    new THREE.Vector3(0, -0.4, 0),
    new THREE.Vector3(-1.25, 0.42, 0.05),
    new THREE.Vector3(-0.6, 3.0, 3.8)
  );

  // =========================================================================
  // 4. KHÔNG BÀO TRUNG TÂM (LARGE GLOSSY CERULEAN-BLUE PILLOW VACUOLE — LEFT-REAR)
  // =========================================================================
  const vacuoleGroup = new THREE.Group();
  vacuoleGroup.position.set(-0.56, 0.56, -0.42);
  vacuoleGroup.rotation.y = 0.52;

  // Sculpted plump smooth capsule-pillow volume (like the gorgeous glossy blue vacuole in image 1!)
  const vacGeo = trackGeo(new THREE.SphereGeometry(0.86, 48, 36));
  const vPos = vacGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < vPos.count; i++) {
    let x = vPos.getX(i);
    let y = vPos.getY(i);
    let z = vPos.getZ(i);
    // Elongated rounded lozenge / bean cushion
    x *= 1.28;
    y *= 0.54;
    z *= 0.72;
    // Slight smooth flat-top pillow rounding
    const rNorm = Math.sqrt((x / 1.1) ** 2 + (z / 0.62) ** 2);
    if (y > 0) {
      y *= 0.92 + 0.12 * Math.exp(-rNorm * rNorm * 1.4);
    }
    // Gentle organic kidney curve
    z += Math.sin(x * 1.35) * 0.09;
    vPos.setXYZ(i, x, y, z);
  }
  vacGeo.computeVertexNormals();

  const vacMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x29b6f6,
      emissive: 0x0277bd,
      emissiveIntensity: 0.22,
      roughness: 0.1,
      metalness: 0.02,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      sheen: 0.55,
      sheenColor: new THREE.Color(0xe0f2fe),
      transparent: true,
      opacity: 0.9,
    })
  );
  const vacMesh = new THREE.Mesh(vacGeo, vacMat);
  vacMesh.castShadow = true;
  vacMesh.receiveShadow = true;
  vacMesh.renderOrder = 3;
  vacuoleGroup.add(vacMesh);

  // Subtle glossy internal aqueous highlight layer for liquid volume depth
  const vacInnerGeo = trackGeo(new THREE.SphereGeometry(0.62, 28, 20));
  vacInnerGeo.scale(1.24, 0.36, 0.64);
  const vacInnerMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xbae6fd,
      roughness: 0.2,
      transparent: true,
      opacity: 0.38,
      depthWrite: false,
    })
  );
  const vacInner = new THREE.Mesh(vacInnerGeo, vacInnerMat);
  vacInner.position.set(0.06, 0.12, -0.02);
  vacuoleGroup.add(vacInner);

  root.add(vacuoleGroup);
  registerPart(
    'vacuole',
    vacuoleGroup,
    new THREE.Vector3(-0.52, 0.86, -0.35),
    new THREE.Vector3(0.0, 0.46, 0.0),
    new THREE.Vector3(-1.4, 2.2, 2.7)
  );

  // =========================================================================
  // 5. NHÂN TẾ BÀO (PROMINENT VIOLET CUTAWAY NUCLEUS + PINK NUCLEOPLASM + GOLDEN NUCLEOLUS — RIGHT-REAR)
  // =========================================================================
  const nucleusGroup = new THREE.Group();
  nucleusGroup.position.set(0.74, 0.84, -0.26);

  const nucOuterMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x9342b8,
      emissive: 0x4c1d95,
      emissiveIntensity: 0.14,
      roughness: 0.3,
      metalness: 0.04,
      clearcoat: 0.55,
      clearcoatRoughness: 0.25,
    })
  );
  const nucRimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd8b4fe,
      roughness: 0.35,
      side: THREE.DoubleSide,
    })
  );
  const nucCutMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: nucleoTex,
      roughness: 0.46,
      side: THREE.DoubleSide,
    })
  );

  // Cutaway sphere: remove front-right-upper octant (theta from 0 to PI/2, phi from 0 to PI/2)
  // Built cleanly using two complementary spherical sections so the 90° wedge cut is razor-sharp!
  const nucR = 0.54;
  // Lower hemisphere (complete)
  const lowerHemiGeo = trackGeo(
    new THREE.SphereGeometry(nucR, 36, 18, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2)
  );
  // Upper 3/4 hemisphere (leaving front-right +X/+Z octant open toward camera!)
  const upperThreeQuarterGeo = trackGeo(
    new THREE.SphereGeometry(nucR, 36, 18, Math.PI * 0.5, Math.PI * 1.5, 0, Math.PI / 2)
  );
  const lowerHemi = new THREE.Mesh(lowerHemiGeo, nucOuterMat);
  const upperHemi = new THREE.Mesh(upperThreeQuarterGeo, nucOuterMat);
  lowerHemi.castShadow = true;
  upperHemi.castShadow = true;

  // Inner double-membrane rim shell slightly inside outer envelope
  const innerRimGeo = trackGeo(
    new THREE.SphereGeometry(nucR - 0.036, 32, 16, Math.PI * 0.5, Math.PI * 1.5, 0, Math.PI / 2)
  );
  const innerRim = new THREE.Mesh(innerRimGeo, nucRimMat);

  // 3 exact rose-pink nucleoplasm quarter-disc cross-section walls sealing the cutaway cleanly!
  const qDiscGeo = trackGeo(new THREE.CircleGeometry(nucR - 0.015, 32, 0, Math.PI / 2));

  // Horizontal cut floor (XZ plane at y = 0, quadrant +X, +Z)
  const cutFloor = new THREE.Mesh(qDiscGeo, nucCutMat);
  cutFloor.rotation.x = -Math.PI / 2;
  cutFloor.rotation.z = -Math.PI / 2;

  // Vertical cut wall along +X (XY plane, quadrant +X, +Y)
  const cutWallX = new THREE.Mesh(qDiscGeo, nucCutMat);

  // Vertical cut wall along +Z (ZY plane, quadrant +Z, +Y)
  const cutWallZ = new THREE.Mesh(qDiscGeo, nucCutMat);
  cutWallZ.rotation.y = -Math.PI / 2;

  nucleusGroup.add(lowerHemi, upperHemi, innerRim, cutFloor, cutWallX, cutWallZ);

  // Rotate nucleus slightly so the open octant faces the viewer squarely
  nucleusGroup.rotation.y = -0.32;

  // Luminous golden-yellow spherical Nucleolus (Hạch nhân) seated cleanly in center of cutaway!
  const nucleolusGeo = trackGeo(new THREE.SphereGeometry(0.21, 28, 22));
  const nucleolusMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xffe135,
      emissive: 0xeab308,
      emissiveIntensity: 0.34,
      roughness: 0.18,
      clearcoat: 0.9,
      clearcoatRoughness: 0.12,
    })
  );
  const nucleolus = new THREE.Mesh(nucleolusGeo, nucleolusMat);
  nucleolus.position.set(0.04, 0.04, 0.04);
  nucleolus.castShadow = true;
  nucleusGroup.add(nucleolus);

  // Subtle nuclear pores on the purple outer envelope
  const poreGeo = trackGeo(new THREE.TorusGeometry(0.026, 0.008, 6, 12));
  const poreMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x581c87, roughness: 0.4 }));
  for (let i = 0; i < 14; i++) {
    const phi = Math.PI * 0.62 + (i / 14) * Math.PI * 1.25;
    const theta = 0.45 + (i % 3) * 0.42;
    const pore = new THREE.Mesh(poreGeo, poreMat);
    const r = nucR + 0.004;
    pore.position.set(
      r * Math.sin(theta) * Math.cos(phi),
      r * Math.cos(theta),
      r * Math.sin(theta) * Math.sin(phi)
    );
    pore.lookAt(pore.position.clone().multiplyScalar(2));
    nucleusGroup.add(pore);
  }

  root.add(nucleusGroup);
  registerPart(
    'nucleus',
    nucleusGroup,
    new THREE.Vector3(0.68, 0.96, -0.3),
    new THREE.Vector3(0.06, 0.48, 0.06),
    new THREE.Vector3(1.45, 1.45, 1.85)
  );

  // =========================================================================
  // 6. LƯỚI NỘI CHẤT (GOLDEN-AMBER RUFFLED LOTUS CUP CRADLING THE NUCLEUS)
  // =========================================================================
  const erGroup = new THREE.Group();
  erGroup.position.set(0.74, 0.56, -0.26);

  const erGoldMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xffd426,
      emissive: 0xca8a04,
      emissiveIntensity: 0.22,
      roughness: 0.28,
      metalness: 0.04,
      clearcoat: 0.5,
      side: THREE.DoubleSide,
    })
  );
  const erRimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      roughness: 0.3,
      emissive: 0xeab308,
      emissiveIntensity: 0.2,
    })
  );

  // Outer fluted golden bowl cradling the lower half of the nucleus (just like image 1!)
  const erBowlGeo = trackGeo(
    new THREE.SphereGeometry(0.64, 48, 18, 0, Math.PI * 2, Math.PI * 0.46, Math.PI * 0.52)
  );
  const erPos = erBowlGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < erPos.count; i++) {
    const x = erPos.getX(i);
    const y = erPos.getY(i);
    const z = erPos.getZ(i);
    const a = Math.atan2(z, x);
    // Sculpted vertical fluted cisternae petals
    const flute = 1.0 + 0.075 * Math.sin(a * 11.0) * (1.0 - Math.abs(y) * 0.9);
    erPos.setXYZ(i, x * flute, y * 0.68, z * flute);
  }
  erBowlGeo.computeVertexNormals();
  const erBowlMesh = new THREE.Mesh(erBowlGeo, erGoldMat);
  erBowlMesh.castShadow = true;
  erGroup.add(erBowlMesh);

  // 3 concentric wavy labyrinthine folded membrane walls rising at the rim of the ER cup
  const erRibosomePts: THREE.Vector3[] = [];
  const erRingRadii = [0.56, 0.61, 0.66];
  erRingRadii.forEach((rad, rIdx) => {
    const pts: THREE.Vector3[] = [];
    const steps = 44;
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      const a = t * Math.PI * 2;
      const wave = Math.sin(a * 9 + rIdx * 1.4) * 0.028;
      const x = Math.cos(a) * (rad + wave);
      const z = Math.sin(a) * (rad + wave);
      const y = 0.08 + rIdx * 0.015 + Math.cos(a * 7 + rIdx) * 0.024;
      pts.push(new THREE.Vector3(x, y, z));
      if (s % 3 === 0 && rIdx === 2) {
        erRibosomePts.push(new THREE.Vector3(x * 1.04, y - 0.02, z * 1.04));
      }
    }
    const curve = new THREE.CatmullRomCurve3(pts, true);
    const tubeGeo = trackGeo(new THREE.TubeGeometry(curve, 64, 0.02, 7, true));
    tubeGeo.scale(1, 2.2, 1);
    erGroup.add(new THREE.Mesh(tubeGeo, rIdx === 1 ? erRimMat : erGoldMat));
  });

  // Smooth ER tubular extensions branching softly from the right flank
  const smoothErMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      roughness: 0.32,
      emissive: 0x92400e,
      emissiveIntensity: 0.12,
    })
  );
  const smoothCurveA = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.54, 0.0, 0.34),
    new THREE.Vector3(0.68, -0.04, 0.44),
    new THREE.Vector3(0.76, -0.08, 0.32),
  ]);
  erGroup.add(new THREE.Mesh(trackGeo(new THREE.TubeGeometry(smoothCurveA, 16, 0.035, 8, false)), smoothErMat));

  // Tiny blue-indigo ribosomes studded along outer Rough ER edge
  const dummy = new THREE.Object3D();
  const erRiboGeo = trackGeo(new THREE.SphereGeometry(0.018, 8, 6));
  const erRiboMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1d4ed8,
      emissive: 0x1e3a8a,
      emissiveIntensity: 0.3,
      roughness: 0.35,
    })
  );
  const erRiboInst = new THREE.InstancedMesh(erRiboGeo, erRiboMat, erRibosomePts.length);
  erRibosomePts.forEach((p, idx) => {
    dummy.position.copy(p);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    erRiboInst.setMatrixAt(idx, dummy.matrix);
  });
  erRiboInst.instanceMatrix.needsUpdate = true;
  erRiboInst.computeBoundingSphere();
  erGroup.add(erRiboInst);

  root.add(erGroup);
  registerPart(
    'er',
    erGroup,
    new THREE.Vector3(0.65, 0.42, 0.05),
    new THREE.Vector3(0.62, 0.12, 0.25),
    new THREE.Vector3(1.8, 1.4, 2.0)
  );

  // =========================================================================
  // 7. BỘ MÁY GOLGI (UNDULATING GOLDEN-ORANGE RIBBON FOLDS — FRONT-RIGHT)
  // =========================================================================
  const golgiGroup = new THREE.Group();
  golgiGroup.position.set(0.46, 0.44, 0.56);
  golgiGroup.rotation.y = -0.32;

  const golgiRibbonMatA = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xfbbf24,
      emissive: 0xb45309,
      emissiveIntensity: 0.14,
      roughness: 0.28,
      clearcoat: 0.5,
    })
  );
  const golgiRibbonMatB = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xf59e0b,
      emissive: 0x9a3412,
      emissiveIntensity: 0.16,
      roughness: 0.32,
      clearcoat: 0.4,
    })
  );

  // 4 sculpted undulating vertical membrane ribbon sacs (like flowing golden silk folds in image 1!)
  for (let i = 0; i < 4; i++) {
    const zOff = (i - 1.5) * 0.11;
    const span = 0.52 - Math.abs(i - 1.5) * 0.06;
    const pts: THREE.Vector3[] = [];
    const segs = 24;
    for (let s = 0; s <= segs; s++) {
      const t = s / segs;
      const x = THREE.MathUtils.lerp(-span, span, t);
      const z = zOff + Math.sin(t * Math.PI * 2.2 + i * 0.6) * 0.075 - Math.cos((t - 0.5) * Math.PI) * 0.12;
      const y = 0.09 + Math.sin(t * Math.PI) * 0.04;
      pts.push(new THREE.Vector3(x, y, z));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const tubeGeo = trackGeo(new THREE.TubeGeometry(curve, 36, 0.03, 9, false));
    // Tall wavy ribbon cisternae profile
    tubeGeo.scale(1, 3.1, 0.72);
    const mat = i % 2 === 0 ? golgiRibbonMatA : golgiRibbonMatB;
    const sac = new THREE.Mesh(tubeGeo, mat);
    sac.castShadow = true;
    golgiGroup.add(sac);

    // Rounded end swellings
    const capGeo = trackGeo(new THREE.SphereGeometry(0.045, 12, 10));
    capGeo.scale(1, 1.9, 0.9);
    const capL = new THREE.Mesh(capGeo, mat);
    capL.position.copy(pts[0]);
    const capR = new THREE.Mesh(capGeo, mat);
    capR.position.copy(pts[pts.length - 1]);
    golgiGroup.add(capL, capR);
  }

  // Budding Golgi secretory vesicles
  const gVesGeo = trackGeo(new THREE.SphereGeometry(0.048, 12, 10));
  const gVesCoords: Array<[number, number, number]> = [
    [-0.58, 0.06, 0.16],
    [0.58, 0.07, 0.12],
    [0.36, 0.06, 0.34],
    [-0.3, 0.05, 0.36],
  ];
  gVesCoords.forEach(([vx, vy, vz], idx) => {
    const v = new THREE.Mesh(gVesGeo, idx % 2 === 0 ? golgiRibbonMatA : golgiRibbonMatB);
    v.position.set(vx, vy, vz);
    golgiGroup.add(v);
  });

  root.add(golgiGroup);
  registerPart(
    'golgi',
    golgiGroup,
    new THREE.Vector3(0.45, 0.62, 0.65),
    new THREE.Vector3(0, 0.24, 0),
    new THREE.Vector3(1.1, 1.35, 2.05)
  );

  // =========================================================================
  // 8. TI THỂ (CRISP RUBY-CRIMSON CUTAWAY MITOCHONDRIA WITH CREAM SERPENTINE CRISTAE)
  // =========================================================================
  const mitoGroup = new THREE.Group();

  const mitoOuterMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xe11d2e,
      emissive: 0x991b1b,
      emissiveIntensity: 0.22,
      roughness: 0.26,
      clearcoat: 0.6,
    })
  );
  const mitoMatrixMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x7f1d1d,
      roughness: 0.48,
      side: THREE.DoubleSide,
    })
  );
  const cristaeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfff1f2,
      emissive: 0xffe4e6,
      emissiveIntensity: 0.28,
      roughness: 0.28,
    })
  );

  const mitoBowlGeo = trackGeo(
    new THREE.SphereGeometry(0.24, 28, 18, 0, Math.PI * 2, Math.PI * 0.36, Math.PI * 0.64)
  );
  mitoBowlGeo.scale(1.62, 0.64, 0.78);

  const mitoFloorGeo = trackGeo(new THREE.CircleGeometry(0.225, 26));
  mitoFloorGeo.rotateX(-Math.PI / 2);
  mitoFloorGeo.scale(1.54, 1, 0.72);

  // High-contrast serpentine folded cristae (mào ti thể) running cleanly inside open crimson bowl
  const cristaePts: THREE.Vector3[] = [];
  const foldCount = 11;
  for (let i = 0; i <= foldCount; i++) {
    const t = i / foldCount;
    const x = THREE.MathUtils.lerp(-0.29, 0.29, t);
    const z = (i % 2 === 0 ? 1 : -1) * 0.095;
    cristaePts.push(new THREE.Vector3(x, 0.025, z));
  }
  const cristaeCurve = new THREE.CatmullRomCurve3(cristaePts);
  const cristaeGeo = trackGeo(new THREE.TubeGeometry(cristaeCurve, 56, 0.021, 8, false));

  const buildMitoUnit = (): THREE.Group => {
    const u = new THREE.Group();
    const bowl = new THREE.Mesh(mitoBowlGeo, mitoOuterMat);
    bowl.castShadow = true;
    const floor = new THREE.Mesh(mitoFloorGeo, mitoMatrixMat);
    floor.position.y = 0.012;
    const cristae = new THREE.Mesh(cristaeGeo, cristaeMat);
    u.add(bowl, floor, cristae);
    return u;
  };

  // Placed cleanly in front-left cytoplasm (just like image 1!)
  const mitoConfigs: Array<{ pos: [number, number, number]; rot: [number, number, number]; scale: number }> = [
    { pos: [-0.92, 0.44, 0.56], rot: [0.06, 0.42, 0.02], scale: 1.08 },
    { pos: [-0.46, 0.44, 0.94], rot: [0.05, -0.35, -0.02], scale: 0.98 },
  ];
  mitoConfigs.forEach((cfg) => {
    const m = buildMitoUnit();
    m.position.set(...cfg.pos);
    m.rotation.set(...cfg.rot);
    m.scale.setScalar(cfg.scale);
    mitoGroup.add(m);
  });

  root.add(mitoGroup);
  registerPart(
    'mitochondrion',
    mitoGroup,
    new THREE.Vector3(-0.35, 0.62, 0.68),
    new THREE.Vector3(-0.92, 0.58, 0.56),
    new THREE.Vector3(-1.35, 1.35, 1.85)
  );

  // =========================================================================
  // 9. LỤC LẠP (CRISP CUTAWAY EMERALD CHLOROPLASTS WITH COIN-STACKED GRANA & LAMELLAE)
  // =========================================================================
  const chloroplastGroup = new THREE.Group();

  const chloroOuterMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x15803d,
      emissive: 0x14532d,
      emissiveIntensity: 0.12,
      roughness: 0.28,
      clearcoat: 0.5,
    })
  );
  const chloroStromaMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x86efac,
      roughness: 0.42,
      side: THREE.DoubleSide,
    })
  );
  const granaMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x16a34a,
      emissive: 0x166534,
      emissiveIntensity: 0.22,
      roughness: 0.28,
    })
  );
  const lamellaMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x4ade80,
      roughness: 0.35,
    })
  );

  const chloroBowlGeo = trackGeo(
    new THREE.SphereGeometry(0.22, 26, 16, 0, Math.PI * 2, Math.PI * 0.36, Math.PI * 0.64)
  );
  chloroBowlGeo.scale(1.48, 0.68, 0.88);

  const chloroFloorGeo = trackGeo(new THREE.CircleGeometry(0.20, 22));
  chloroFloorGeo.rotateX(-Math.PI / 2);
  chloroFloorGeo.scale(1.4, 1, 0.82);

  const discGeo = trackGeo(new THREE.CylinderGeometry(0.046, 0.046, 0.022, 14));
  const bridgeGeo = trackGeo(new THREE.BoxGeometry(0.11, 0.011, 0.022));

  const buildChloroUnit = (): THREE.Group => {
    const unit = new THREE.Group();
    const bowl = new THREE.Mesh(chloroBowlGeo, chloroOuterMat);
    bowl.castShadow = true;
    const floor = new THREE.Mesh(chloroFloorGeo, chloroStromaMat);
    floor.position.y = 0.008;
    unit.add(bowl, floor);

    const granaPos: Array<[number, number]> = [
      [-0.14, 0.02],
      [-0.03, -0.05],
      [0.07, 0.04],
      [0.16, -0.02],
    ];
    granaPos.forEach(([gx, gz], gIdx) => {
      const stacks = gIdx % 2 === 0 ? 4 : 3;
      for (let d = 0; d < stacks; d++) {
        const disc = new THREE.Mesh(discGeo, granaMat);
        disc.position.set(gx, 0.02 + d * 0.026, gz);
        unit.add(disc);
      }
    });
    for (let i = 0; i < granaPos.length - 1; i++) {
      const a = granaPos[i];
      const b = granaPos[i + 1];
      const br = new THREE.Mesh(bridgeGeo, lamellaMat);
      br.position.set((a[0] + b[0]) / 2, 0.055, (a[1] + b[1]) / 2);
      br.rotation.y = -Math.atan2(b[1] - a[1], b[0] - a[0]);
      unit.add(br);
    }
    return unit;
  };

  // 5 chloroplasts arranged neatly around the cytoplasm perimeter (exact layout of image 1!)
  const chloroConfigs: Array<{ pos: [number, number, number]; rot: [number, number, number]; scale: number }> = [
    { pos: [-1.36, 0.44, 0.14], rot: [0.05, 0.72, 0.02], scale: 0.94 },
    { pos: [-1.24, 0.44, 0.46], rot: [0.06, 0.58, -0.02], scale: 0.88 },
    { pos: [0.02, 0.44, 0.96], rot: [0.05, 0.48, 0.02], scale: 0.98 },
    { pos: [0.42, 0.44, 1.04], rot: [0.06, 0.65, -0.02], scale: 0.92 },
    { pos: [1.34, 0.44, 0.56], rot: [0.06, 0.52, 0.02], scale: 0.94 },
  ];
  const chloroUnits: THREE.Group[] = [];
  chloroConfigs.forEach((cfg) => {
    const ch = buildChloroUnit();
    ch.position.set(...cfg.pos);
    ch.rotation.set(...cfg.rot);
    ch.scale.setScalar(cfg.scale);
    chloroplastGroup.add(ch);
    chloroUnits.push(ch);
  });

  root.add(chloroplastGroup);
  registerPart(
    'chloroplast',
    chloroplastGroup,
    new THREE.Vector3(-0.22, 0.72, 0.55),
    new THREE.Vector3(0.02, 0.58, 0.96),
    new THREE.Vector3(0.15, 1.32, 2.08)
  );

  // =========================================================================
  // 10. RIBOSOME & TINY PEROXISOME VESICLES (DISTRIBUTED CLEANLY IN CYTOPLASM)
  // =========================================================================
  const riboGroup = new THREE.Group();

  // Tiny indigo-blue instanced ribosome granules
  const freeRiboGeo = trackGeo(new THREE.SphereGeometry(0.022, 8, 6));
  const freeRiboMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.42,
      roughness: 0.28,
    })
  );
  const riboPts: Array<[number, number, number]> = [
    [-0.18, 0.43, 0.52],
    [-0.08, 0.44, 0.62],
    [-0.26, 0.43, 0.66],
    [0.08, 0.43, 0.56],
    [-0.74, 0.43, 0.24],
    [-0.64, 0.44, 0.32],
    [-0.82, 0.43, 0.34],
    [0.14, 0.43, 0.18],
    [0.22, 0.44, 0.28],
    [-0.1, 0.43, 0.28],
    [1.14, 0.43, 0.28],
    [1.24, 0.44, 0.18],
    [1.06, 0.43, 0.84],
    [0.88, 0.43, 0.92],
    [-1.08, 0.43, 0.82],
    [-0.96, 0.44, 0.88],
    [0.26, 0.43, -0.96],
    [0.16, 0.44, -0.88],
  ];
  const freeRiboInst = new THREE.InstancedMesh(freeRiboGeo, freeRiboMat, riboPts.length);
  riboPts.forEach(([rx, ry, rz], idx) => {
    dummy.position.set(rx, ry, rz);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    freeRiboInst.setMatrixAt(idx, dummy.matrix);
  });
  freeRiboInst.instanceMatrix.needsUpdate = true;
  freeRiboInst.computeBoundingSphere();
  riboGroup.add(freeRiboInst);

  // Small lilac-rimmed cytoplasmic vesicles with golden core (distinct detail from image 1!)
  const pCupGeo = trackGeo(new THREE.SphereGeometry(0.075, 16, 12, 0, Math.PI * 2, Math.PI * 0.42, Math.PI * 0.58));
  const pCupMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x9333ea, roughness: 0.36 }));
  const pCoreGeo = trackGeo(new THREE.CircleGeometry(0.064, 14));
  pCoreGeo.rotateX(-Math.PI / 2);
  const pCoreMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfde047, roughness: 0.3 }));

  const vesCoords: Array<[number, number, number]> = [
    [-0.48, 0.43, 0.44],
    [-0.08, 0.43, 0.34],
    [-0.86, 0.43, 0.94],
    [0.18, 0.43, 1.06],
    [0.72, 0.43, 0.98],
    [1.46, 0.43, 0.14],
  ];
  vesCoords.forEach(([vx, vy, vz]) => {
    const cup = new THREE.Mesh(pCupGeo, pCupMat);
    cup.position.set(vx, vy, vz);
    const core = new THREE.Mesh(pCoreGeo, pCoreMat);
    core.position.set(vx, vy + 0.015, vz);
    riboGroup.add(cup, core);
  });

  root.add(riboGroup);
  registerPart(
    'ribosome',
    riboGroup,
    new THREE.Vector3(-0.18, 0.52, 0.38),
    new THREE.Vector3(-0.18, 0.48, 0.58),
    new THREE.Vector3(-0.35, 1.3, 1.45)
  );

  // =========================================================================
  // INTERACTIVE STATE & SMOOTH DAMPING LOOP
  // =========================================================================
  let isCutaway = true;
  let isExploded = false;
  let explodeBlend = 0;
  let lidBlend = 0;
  let selectedId: PlantOrganelleId | null = null;

  const setCutaway = (cutaway: boolean) => {
    isCutaway = cutaway;
  };

  const setExploded = (exploded: boolean) => {
    isExploded = exploded;
  };

  const setSelectedOrganelle = (id: PlantOrganelleId | null) => {
    selectedId = id;
    parts.forEach((handle, partId) => {
      const isSelected = partId === id;
      handle.materials.forEach((mat, idx) => {
        if (isSelected) {
          mat.emissive.set(PLANT_ORGANELLES[partId].accentHex);
          mat.emissiveIntensity = Math.max(handle.baseEmissiveIntensity[idx] + 0.38, 0.48);
        } else {
          mat.emissive.setHex(handle.baseEmissiveHex[idx]);
          mat.emissiveIntensity = handle.baseEmissiveIntensity[idx];
        }
      });
    });
  };

  const _tmpPos = new THREE.Vector3();

  const update = (dt: number, elapsed: number) => {
    const safeDt = Math.min(Math.max(dt, 0.001), 0.06);

    explodeBlend = THREE.MathUtils.damp(explodeBlend, isExploded ? 1 : 0, 5.5, safeDt);
    lidBlend = THREE.MathUtils.damp(lidBlend, isCutaway || isExploded ? 0 : 1, 6.0, safeDt);

    lidMesh.visible = lidBlend > 0.02;
    lidMat.opacity = lidBlend * 0.42;
    lidMesh.position.y = (1 - lidBlend) * 0.55;

    // Make cytoplasm more transparent in exploded mode so all layers separate visually
    cytoMat.opacity = THREE.MathUtils.lerp(0.94, 0.35, explodeBlend);

    parts.forEach((handle) => {
      _tmpPos.copy(handle.homePos).addScaledVector(handle.explodeOffset, explodeBlend);
      handle.group.position.copy(_tmpPos);
    });

    // Subtle organic breathing motion on chloroplasts & vacuole
    vacuoleGroup.scale.setScalar(1 + Math.sin(elapsed * 1.3) * 0.008);
    chloroUnits.forEach((ch, idx) => {
      ch.position.y = chloroConfigs[idx].pos[1] + Math.sin(elapsed * 1.15 + idx * 1.4) * 0.012;
    });

    if (selectedId) {
      const handle = parts.get(selectedId);
      if (handle) {
        const glowBoost = 0.36 + Math.sin(elapsed * 3.8) * 0.12;
        handle.materials.forEach((mat, idx) => {
          mat.emissiveIntensity = Math.max(handle.baseEmissiveIntensity[idx] + glowBoost, 0.42);
        });
      }
    }
  };

  const getWorldAnchor = (id: PlantOrganelleId, target: THREE.Vector3): THREE.Vector3 => {
    const handle = parts.get(id);
    if (!handle) return target.set(0, 0, 0);
    target.copy(handle.anchorLocal);
    handle.group.localToWorld(target);
    return target;
  };

  const getFocusCameraTarget = (id: PlantOrganelleId) => {
    const handle = parts.get(id);
    if (!handle) return null;
    const anchor = getWorldAnchor(id, new THREE.Vector3());
    const pos = anchor.clone().add(handle.cameraOffset);
    return { pos, target: anchor };
  };

  const dispose = () => {
    disposables.forEach((d) => d.dispose());
  };

  return {
    root,
    parts,
    pickableMeshes,
    setCutaway,
    setExploded,
    setSelectedOrganelle,
    update,
    getWorldAnchor,
    getFocusCameraTarget,
    dispose,
  };
}

/**
 * Builds an animated 3D Plant Meristem Tissue Zone (Mô phân sinh đầu rễ / chồi):
 * Shows a structured block of meristematic plant cells dividing via plant cell-plate formation
 * and growing into daughter cells.
 */
export function createPlantMeristemTissue3D(): {
  group: THREE.Group;
  update: (dt: number, elapsed: number, speed: number) => void;
  getCellCount: () => number;
  getStageLabel: () => string;
  dispose: () => void;
} {
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposables.push(m);
    return m;
  };

  const cellWallMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x4ade80,
      roughness: 0.32,
      metalness: 0.02,
      clearcoat: 0.55,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    })
  );
  const edgeLineMat = trackMat(
    new THREE.LineBasicMaterial({ color: 0x86efac, transparent: true, opacity: 0.85 })
  );
  const nucMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x8b5cf6,
      emissive: 0x5b21b6,
      emissiveIntensity: 0.28,
      roughness: 0.32,
    })
  );
  const cellPlateMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xeab308,
      emissiveIntensity: 0.55,
      roughness: 0.3,
    })
  );

  const boxGeo = trackGeo(new THREE.BoxGeometry(0.95, 0.72, 0.88));
  const edgesGeo = trackGeo(new THREE.EdgesGeometry(boxGeo));
  const nucGeo = trackGeo(new THREE.SphereGeometry(0.18, 18, 14));
  const plateGeo = trackGeo(new THREE.BoxGeometry(0.86, 0.045, 0.8));

  interface MeristemCell {
    holder: THREE.Group;
    nucA: THREE.Mesh;
    nucB: THREE.Mesh;
    cellPlate: THREE.Mesh;
    col: number;
    row: number;
  }

  const cells: MeristemCell[] = [];
  const createCellUnit = (col: number, row: number): MeristemCell => {
    const holder = new THREE.Group();
    const box = new THREE.Mesh(boxGeo, cellWallMat);
    const frame = new THREE.LineSegments(edgesGeo, edgeLineMat);
    const nucA = new THREE.Mesh(nucGeo, nucMat);
    const nucB = new THREE.Mesh(nucGeo, nucMat);
    nucB.visible = false;
    const cellPlate = new THREE.Mesh(plateGeo, cellPlateMat);
    cellPlate.visible = false;

    holder.add(box, frame, nucA, nucB, cellPlate);
    group.add(holder);

    return { holder, nucA, nucB, cellPlate, col, row };
  };

  for (let col = -1; col <= 1; col++) {
    cells.push(createCellUnit(col, 0));
    cells.push(createCellUnit(col, 1));
  }

  const daughterCells: THREE.Group[] = [];
  for (let col = -1; col <= 1; col++) {
    const dHolder = new THREE.Group();
    const box = new THREE.Mesh(boxGeo, cellWallMat);
    const frame = new THREE.LineSegments(edgesGeo, edgeLineMat);
    const nuc = new THREE.Mesh(nucGeo, nucMat);
    dHolder.add(box, frame, nuc);
    dHolder.position.set(col * 1.04, 1.15, 0);
    dHolder.visible = false;
    group.add(dHolder);
    daughterCells.push(dHolder);
  }

  let cycleTime = 0;
  let visibleCellCount = 6;
  let stageLabel = 'Tế bào mô phân sinh chuẩn bị phân chia';

  const update = (dt: number, _elapsed: number, speed: number) => {
    cycleTime = (cycleTime + dt * 0.22 * speed) % 1.0;

    const stretch =
      cycleTime < 0.78
        ? 1.0 + 0.42 * THREE.MathUtils.smoothstep(cycleTime, 0.08, 0.72)
        : 1.0;

    if (cycleTime < 0.28) {
      stageLabel = 'Giai đoạn 1 · Tế bào mô phân sinh sinh trưởng và nhân đôi vật chất di truyền';
      visibleCellCount = 6;
    } else if (cycleTime < 0.56) {
      stageLabel = 'Giai đoạn 2 · Nhân tế bào phân chia tạo hai nhân con về hai cực';
      visibleCellCount = 6;
    } else if (cycleTime < 0.78) {
      stageLabel = 'Giai đoạn 3 · Hình thành vách ngăn (tấm tế bào) chia đôi tế bào chất';
      visibleCellCount = 6;
    } else {
      stageLabel = 'Giai đoạn 4 · Tạo thành các tế bào con mới giúp mô thực vật dài ra và lớn lên';
      visibleCellCount = 9;
    }

    cells.forEach((c) => {
      const baseX = c.col * 1.04;
      const baseY = c.row === 0 ? -0.58 : 0.28;

      if (c.row === 0) {
        c.holder.position.set(baseX, baseY, 0);
        c.holder.scale.set(1, stretch, 1);

        if (cycleTime >= 0.28 && cycleTime < 0.78) {
          const sep = THREE.MathUtils.smoothstep(cycleTime, 0.28, 0.56) * 0.22;
          c.nucA.position.set(0, -sep, 0);
          c.nucB.visible = true;
          c.nucB.position.set(0, sep, 0);
        } else {
          c.nucA.position.set(0, 0, 0);
          c.nucB.visible = false;
        }

        if (cycleTime >= 0.54 && cycleTime < 0.78) {
          const plateGrow = THREE.MathUtils.smoothstep(cycleTime, 0.54, 0.74);
          c.cellPlate.visible = true;
          c.cellPlate.scale.set(plateGrow, 1, plateGrow);
        } else {
          c.cellPlate.visible = false;
        }
      } else {
        const lift =
          cycleTime < 0.78
            ? (stretch - 1.0) * 0.55
            : THREE.MathUtils.lerp(0.24, 0.68, THREE.MathUtils.smoothstep(cycleTime, 0.78, 0.98));
        c.holder.position.set(baseX, baseY + lift, 0);
        c.holder.scale.set(1, 1, 1);
      }
    });

    daughterCells.forEach((dHolder, idx) => {
      if (cycleTime >= 0.78) {
        const growT = THREE.MathUtils.smoothstep(cycleTime, 0.78, 0.96);
        dHolder.visible = true;
        dHolder.position.set((idx - 1) * 1.04, THREE.MathUtils.lerp(-0.18, 0.14, growT), 0);
        dHolder.scale.set(1, THREE.MathUtils.lerp(0.55, 0.96, growT), 1);
      } else {
        dHolder.visible = false;
      }
    });
  };

  const dispose = () => {
    disposables.forEach((d) => d.dispose());
  };

  return {
    group,
    update,
    getCellCount: () => visibleCellCount,
    getStageLabel: () => stageLabel,
    dispose,
  };
}
