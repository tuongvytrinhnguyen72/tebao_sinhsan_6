import * as THREE from 'three';
import { isSoftwareGl } from './webglUtils';
import type { SpecializedCellType } from '../types/simulation';

export interface PinchShaderUniforms {
  uPinch: { value: number };
  uTime: { value: number };
  uIrregularity: { value: number };
}

export interface AnimalCellRig {
  group: THREE.Group;
  membraneMesh: THREE.Mesh;
  cytoplasmMesh: THREE.Mesh;
  nucleusGroupA: THREE.Group;
  nucleusGroupB: THREE.Group;
  chromosomeGroup: THREE.Group;
  chromosomesLeft: THREE.Group[];
  chromosomesRight: THREE.Group[];
  centrosomeA: THREE.Group;
  centrosomeB: THREE.Group;
  spindleLines: THREE.LineSegments;
  organellesGroup: THREE.Group;
  checkpointRing: THREE.Mesh;
  furrowRing: THREE.Mesh;
  shaderUniforms: PinchShaderUniforms;
  baseColorHex: number;
  nucleusColorHex: number;
  dispose: () => void;
}

// Shared reusable geometries to keep memory and draw setup lean across dozens of cells
const sharedGeometries = {
  membraneSphere: new THREE.SphereGeometry(1.0, 36, 28),
  cytoplasmSphere: new THREE.SphereGeometry(0.88, 22, 18),
  nucleusSphere: new THREE.SphereGeometry(0.36, 24, 20),
  nucleolusSphere: new THREE.SphereGeometry(0.12, 16, 12),
  centrioleCyl: new THREE.CylinderGeometry(0.025, 0.025, 0.11, 8),
  mitochondriaCap: new THREE.CapsuleGeometry(0.055, 0.11, 6, 10),
  vesicleSphere: new THREE.SphereGeometry(0.045, 10, 8),
  golgiArc: new THREE.TorusGeometry(0.22, 0.022, 8, 18, Math.PI * 0.72),
  checkpointTorus: new THREE.TorusGeometry(1.18, 0.026, 10, 48),
  furrowTorus: new THREE.TorusGeometry(0.95, 0.032, 10, 40),
  chromatidArm: new THREE.CapsuleGeometry(0.022, 0.11, 5, 8),
  centromereDot: new THREE.SphereGeometry(0.026, 8, 8),
};

/**
 * Creates a physically-based translucent cell membrane material with vertex shader deformation
 * via `onBeforeCompile` so any single cell smoothly elongates and pinches along its local X axis
 * during cytokinesis (uPinch: 0 -> 1) and subtly breathes organically.
 */
export function createPinchableMembraneMaterial(
  colorHex: number,
  opacity: number,
  irregularity: number = 0
): { material: THREE.MeshPhysicalMaterial; uniforms: PinchShaderUniforms } {
  const uniforms: PinchShaderUniforms = {
    uPinch: { value: 0 },
    uTime: { value: 0 },
    uIrregularity: { value: irregularity },
  };

  const material = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(colorHex),
    roughness: 0.22,
    metalness: 0.0,
    clearcoat: 0.85,
    clearcoatRoughness: 0.16,
    transparent: true,
    opacity: isSoftwareGl ? Math.min(opacity + 0.08, 0.62) : opacity,
    depthWrite: false,
    side: THREE.FrontSide,
    ior: 1.38,
    reflectivity: 0.65,
    sheen: 0.45,
    sheenColor: new THREE.Color(0xffffff),
    sheenRoughness: 0.35,
  });

  material.onBeforeCompile = (shader) => {
    shader.uniforms.uPinch = uniforms.uPinch;
    shader.uniforms.uTime = uniforms.uTime;
    shader.uniforms.uIrregularity = uniforms.uIrregularity;

    shader.vertexShader = shader.vertexShader.replace(
      '#include <common>',
      `#include <common>
      uniform float uPinch;
      uniform float uTime;
      uniform float uIrregularity;
      `
    );

    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      float p = clamp(uPinch, 0.0, 1.0);
      // Gentle biological membrane breathing + optional irregular tumor surface wobble
      float wobble = sin(position.x * 4.5 + uTime * 1.9) * cos(position.y * 4.2 - uTime * 1.4) * sin(position.z * 3.8 + uTime * 1.1);
      float baseAmp = 0.022 + uIrregularity * 0.085;
      transformed += normal * (wobble * baseAmp);

      // Elongate cell along local X axis during anaphase/telophase/cytokinesis
      float stretchX = 1.0 + 0.86 * p;
      // Contractile cleavage furrow pinches waist near x = 0
      float pinchStage = smoothstep(0.18, 1.0, p);
      float waist = 1.0 - 0.86 * pinchStage * exp(-position.x * position.x * 5.2);
      // Slight swelling at each daughter lobe
      float lobe = 1.0 + 0.14 * p * exp(-pow(abs(position.x) - 0.6, 2.0) * 5.5);

      transformed.x *= stretchX;
      transformed.y *= waist * lobe;
      transformed.z *= waist * lobe;
      `
    );
  };

  // Unique cache key so shader compiles cleanly with custom uniforms
  material.customProgramCacheKey = () => 'bio_cell_pinch_membrane_v1';

  return { material, uniforms };
}

function createChromatidPair(colorHex: number): THREE.Group {
  const pair = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: colorHex,
    roughness: 0.35,
    metalness: 0.05,
    emissive: new THREE.Color(colorHex),
    emissiveIntensity: 0.25,
  });

  const arm1 = new THREE.Mesh(sharedGeometries.chromatidArm, mat);
  arm1.rotation.z = 0.36;
  const arm2 = new THREE.Mesh(sharedGeometries.chromatidArm, mat);
  arm2.rotation.z = -0.36;

  const centromere = new THREE.Mesh(
    sharedGeometries.centromereDot,
    new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.3, emissive: 0xfacc15, emissiveIntensity: 0.4 })
  );

  pair.add(arm1, arm2, centromere);
  return pair;
}

function createCentrosome(): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    roughness: 0.35,
    metalness: 0.2,
    emissive: 0xd97706,
    emissiveIntensity: 0.3,
  });
  const c1 = new THREE.Mesh(sharedGeometries.centrioleCyl, mat);
  const c2 = new THREE.Mesh(sharedGeometries.centrioleCyl, mat);
  c2.rotation.z = Math.PI / 2;
  c2.position.set(0.03, 0.02, 0.02);
  g.add(c1, c2);
  return g;
}

function createNucleusGroup(nucleusColorHex: number): THREE.Group {
  const g = new THREE.Group();
  const nucMat = new THREE.MeshPhysicalMaterial({
    color: nucleusColorHex,
    roughness: 0.32,
    metalness: 0.04,
    clearcoat: 0.5,
    transparent: true,
    opacity: 0.88,
    emissive: new THREE.Color(nucleusColorHex),
    emissiveIntensity: 0.16,
  });
  const nucMesh = new THREE.Mesh(sharedGeometries.nucleusSphere, nucMat);
  nucMesh.name = 'nucleus-envelope';

  const nucleolusMat = new THREE.MeshStandardMaterial({
    color: 0x1e1b4b,
    roughness: 0.5,
    emissive: new THREE.Color(nucleusColorHex),
    emissiveIntensity: 0.35,
  });
  const nucleolus = new THREE.Mesh(sharedGeometries.nucleolusSphere, nucleolusMat);
  nucleolus.position.set(0.07, 0.05, 0.06);

  // Subtle internal chromatin strands visible inside the nucleus
  const strandMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    roughness: 0.4,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.2,
  });
  const chromatinCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.14, -0.08, 0.04),
    new THREE.Vector3(-0.04, 0.14, -0.06),
    new THREE.Vector3(0.11, -0.1, -0.05),
    new THREE.Vector3(0.14, 0.09, 0.08),
  ]);
  const chromatinGeo = new THREE.TubeGeometry(chromatinCurve, 18, 0.015, 6, false);
  const chromatinMesh = new THREE.Mesh(chromatinGeo, strandMat);

  g.add(nucMesh, nucleolus, chromatinMesh);
  return g;
}

/**
 * Builds a complete composite 3D animal cell with 8 distinct biological structures:
 * 1. Semi-transparent pinchable cell membrane
 * 2. Cytoplasm interior glow volume
 * 3. Prominent nucleus + nucleolus + chromatin (and twin daughter nucleus during mitosis)
 * 4. Paired chromosomes (left/right sister chromatids that separate along spindle)
 * 5. Centrosomes (twin centriole pairs at poles)
 * 6. Dynamic mitotic spindle microtubules
 * 7. Organelles (mitochondria, Golgi/ER arcs, cytoplasmic vesicles)
 * 8. Checkpoint signal ring & contractile cleavage furrow ring
 */
export function createAnimalCell3D(options: {
  membraneColor: number;
  nucleusColor: number;
  irregularity?: number;
  detailed?: boolean;
}): AnimalCellRig {
  const { membraneColor, nucleusColor, irregularity = 0, detailed = false } = options;
  const group = new THREE.Group();

  // 1. Cell membrane (translucent physical shader with pinch deformation)
  const { material: membraneMat, uniforms: shaderUniforms } = createPinchableMembraneMaterial(
    membraneColor,
    detailed ? 0.36 : 0.44,
    irregularity
  );
  const membraneMesh = new THREE.Mesh(sharedGeometries.membraneSphere, membraneMat);
  membraneMesh.renderOrder = 3;
  group.add(membraneMesh);

  // 2. Soft cytoplasm inner halo
  const cytoMat = new THREE.MeshStandardMaterial({
    color: membraneColor,
    roughness: 0.65,
    metalness: 0.0,
    transparent: true,
    opacity: detailed ? 0.14 : 0.18,
    depthWrite: false,
  });
  const cytoplasmMesh = new THREE.Mesh(sharedGeometries.cytoplasmSphere, cytoMat);
  cytoplasmMesh.renderOrder = 2;
  group.add(cytoplasmMesh);

  // 3. Primary and secondary nuclei (for nuclear division)
  const nucleusGroupA = createNucleusGroup(nucleusColor);
  const nucleusGroupB = createNucleusGroup(nucleusColor);
  nucleusGroupB.visible = false;
  group.add(nucleusGroupA, nucleusGroupB);

  // 4. Chromosomes (4 homologous pairs -> split into left/right sets in anaphase)
  const chromosomeGroup = new THREE.Group();
  const chromosomesLeft: THREE.Group[] = [];
  const chromosomesRight: THREE.Group[] = [];
  const chromoPalette = [0xf43f5e, 0x38bdf8, 0xfbbf24, 0xa855f7];

  for (let i = 0; i < 4; i++) {
    const angle = (i / 4) * Math.PI * 2 + 0.4;
    const rad = 0.14;
    const y = Math.cos(angle) * rad;
    const z = Math.sin(angle) * rad;

    const leftCh = createChromatidPair(chromoPalette[i]);
    leftCh.position.set(-0.02, y, z);
    leftCh.rotation.y = angle * 0.5;
    chromosomesLeft.push(leftCh);
    chromosomeGroup.add(leftCh);

    const rightCh = createChromatidPair(chromoPalette[i]);
    rightCh.position.set(0.02, y, z);
    rightCh.rotation.y = angle * 0.5 + 0.2;
    chromosomesRight.push(rightCh);
    chromosomeGroup.add(rightCh);
  }
  chromosomeGroup.visible = false;
  group.add(chromosomeGroup);

  // 5. Centrosomes
  const centrosomeA = createCentrosome();
  centrosomeA.position.set(-0.46, 0.18, 0.12);
  const centrosomeB = createCentrosome();
  centrosomeB.position.set(-0.36, 0.24, -0.06);
  centrosomeB.visible = detailed;
  group.add(centrosomeA, centrosomeB);

  // 6. Dynamic mitotic spindle fibers (8 lines connecting centrosomes to chromatids)
  const spindlePositions = new Float32Array(16 * 3);
  const spindleGeo = new THREE.BufferGeometry();
  spindleGeo.setAttribute('position', new THREE.BufferAttribute(spindlePositions, 3));
  const spindleMat = new THREE.LineBasicMaterial({
    color: 0xfde68a,
    transparent: true,
    opacity: 0.72,
  });
  const spindleLines = new THREE.LineSegments(spindleGeo, spindleMat);
  spindleLines.visible = false;
  group.add(spindleLines);

  // 7. Cytoplasmic Organelles (Mitochondria, Golgi ribbons, vesicles)
  const organellesGroup = new THREE.Group();
  const mitoMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    roughness: 0.45,
    metalness: 0.05,
    emissive: 0xc2410c,
    emissiveIntensity: 0.18,
  });
  const golgiMat = new THREE.MeshStandardMaterial({
    color: 0x34d399,
    roughness: 0.4,
    metalness: 0.08,
  });
  const vesicleMat = new THREE.MeshStandardMaterial({
    color: 0xbae6fd,
    roughness: 0.3,
    transparent: true,
    opacity: 0.75,
  });

  const mitoCount = detailed ? 6 : 3;
  for (let i = 0; i < mitoCount; i++) {
    const phi = (i / mitoCount) * Math.PI * 2 + 0.5;
    const elev = (i % 2 === 0 ? 1 : -1) * 0.26;
    const mito = new THREE.Mesh(sharedGeometries.mitochondriaCap, mitoMat);
    mito.position.set(Math.cos(phi) * 0.56, elev, Math.sin(phi) * 0.56);
    mito.rotation.set(i * 0.9, phi, i * 0.4);
    organellesGroup.add(mito);
  }

  // Golgi / ER arcs near nucleus
  for (let i = 0; i < (detailed ? 3 : 2); i++) {
    const arc = new THREE.Mesh(sharedGeometries.golgiArc, golgiMat);
    arc.position.set(0.08 * (i - 1), -0.32 - i * 0.06, 0.22);
    arc.rotation.set(Math.PI * 0.35 + i * 0.2, 0.4 * i, 0.3);
    arc.scale.setScalar(1.0 + i * 0.18);
    organellesGroup.add(arc);
  }

  if (detailed) {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const v = new THREE.Mesh(sharedGeometries.vesicleSphere, vesicleMat);
      v.position.set(Math.cos(a) * 0.68, Math.sin(a * 2) * 0.35, Math.sin(a) * 0.62);
      organellesGroup.add(v);
    }
  }
  group.add(organellesGroup);

  // 8. Checkpoint halo ring & cleavage furrow contractile ring
  const checkpointMat = new THREE.MeshBasicMaterial({
    color: 0x10b981,
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
  });
  const checkpointRing = new THREE.Mesh(sharedGeometries.checkpointTorus, checkpointMat);
  checkpointRing.rotation.x = Math.PI / 2;
  checkpointRing.visible = false;
  group.add(checkpointRing);

  const furrowMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    roughness: 0.35,
    emissive: 0xeab308,
    emissiveIntensity: 0.45,
    transparent: true,
    opacity: 0.0,
  });
  const furrowRing = new THREE.Mesh(sharedGeometries.furrowTorus, furrowMat);
  furrowRing.rotation.y = Math.PI / 2;
  furrowRing.visible = false;
  group.add(furrowRing);

  const dispose = () => {
    membraneMat.dispose();
    cytoMat.dispose();
    spindleGeo.dispose();
    spindleMat.dispose();
    mitoMat.dispose();
    golgiMat.dispose();
    vesicleMat.dispose();
    checkpointMat.dispose();
    furrowMat.dispose();
    group.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        const isShared = Object.values(sharedGeometries).includes(obj.geometry as never);
        if (!isShared) {
          obj.geometry.dispose();
        }
        if (Array.isArray(obj.material)) {
          obj.material.forEach((m) => m.dispose());
        } else if (
          obj.material !== membraneMat &&
          obj.material !== cytoMat &&
          obj.material !== mitoMat &&
          obj.material !== golgiMat &&
          obj.material !== vesicleMat &&
          obj.material !== checkpointMat &&
          obj.material !== furrowMat
        ) {
          obj.material.dispose();
        }
      }
    });
  };

  return {
    group,
    membraneMesh,
    cytoplasmMesh,
    nucleusGroupA,
    nucleusGroupB,
    chromosomeGroup,
    chromosomesLeft,
    chromosomesRight,
    centrosomeA,
    centrosomeB,
    spindleLines,
    organellesGroup,
    checkpointRing,
    furrowRing,
    shaderUniforms,
    baseColorHex: membraneColor,
    nucleusColorHex: nucleusColor,
    dispose,
  };
}

/**
 * Animates a single AnimalCellRig cleanly through normalized division progress p in [0, 1].
 * - 0.00 - 0.20: Growth & DNA replication (nucleus swells slightly)
 * - 0.20 - 0.35: Checkpoint verification (emerald glow if controlled, coral pulse if uncontrolled)
 * - 0.35 - 0.55: Prophase/Metaphase (nuclear envelope dissolves, centrosomes move to poles, chromosomes align at equator, spindle appears)
 * - 0.55 - 0.72: Anaphase (sister chromatids pulled by spindle to opposite poles, cell begins elongating)
 * - 0.72 - 0.90: Telophase (two daughter nuclei reform at poles, membrane pinches deeply with cleavage furrow ring)
 * - 0.90 - 1.00: Cytokinesis completion (pinch approaches 1.0 ready to split into two independent cells)
 */
export function applyMitosisVisualState(
  rig: AnimalCellRig,
  progress: number,
  elapsedTime: number,
  mode: 'normal' | 'uncontrolled' | 'damaged'
): void {
  const p = THREE.MathUtils.clamp(progress, 0, 1);
  rig.shaderUniforms.uTime.value = elapsedTime;

  // Membrane pinching starts smoothly at p = 0.52 and reaches 1.0 at p = 1.0
  const pinch = p <= 0.5 ? 0 : THREE.MathUtils.smoothstep(p, 0.5, 1.0);
  rig.shaderUniforms.uPinch.value = pinch;

  // Cytoplasm scales to follow elongation
  rig.cytoplasmMesh.scale.set(1 + 0.55 * pinch, 1 - 0.18 * pinch, 1 - 0.18 * pinch);

  // Subtle growth in interphase before splitting
  const growthScale = 1 + 0.12 * Math.sin(Math.min(p / 0.55, 1) * Math.PI * 0.5);
  rig.membraneMesh.scale.setScalar(growthScale);

  // Checkpoint ring (visible during p in [0.18, 0.38])
  if (p >= 0.16 && p <= 0.4) {
    const ringAlpha = Math.sin(((p - 0.16) / 0.24) * Math.PI);
    rig.checkpointRing.visible = true;
    const mat = rig.checkpointRing.material as THREE.MeshBasicMaterial;
    if (mode === 'normal') {
      mat.color.setHex(0x10b981); // emerald pass
      mat.opacity = ringAlpha * 0.78;
    } else if (mode === 'damaged') {
      mat.color.setHex(0xf59e0b); // amber warning
      mat.opacity = ringAlpha * 0.9;
    } else {
      mat.color.setHex(0xf43f5e); // crimson bypassed
      mat.opacity = ringAlpha * 0.65;
    }
    rig.checkpointRing.scale.setScalar(0.95 + 0.18 * ringAlpha);
    rig.checkpointRing.rotation.z = elapsedTime * 1.4;
  } else {
    rig.checkpointRing.visible = false;
  }

  // Centrosomes separate toward poles [-0.72, +0.72] along X
  const poleSpread = THREE.MathUtils.smoothstep(p, 0.22, 0.52);
  const poleX = THREE.MathUtils.lerp(0.28, 0.76 + 0.35 * pinch, poleSpread);
  rig.centrosomeA.visible = true;
  rig.centrosomeB.visible = p > 0.08;
  rig.centrosomeA.position.set(-poleX, THREE.MathUtils.lerp(0.18, 0, poleSpread), THREE.MathUtils.lerp(0.1, 0, poleSpread));
  rig.centrosomeB.position.set(
    THREE.MathUtils.lerp(-0.2, poleX, poleSpread),
    THREE.MathUtils.lerp(0.22, 0, poleSpread),
    THREE.MathUtils.lerp(-0.08, 0, poleSpread)
  );

  // Nucleus A & B visibility + scale + position
  if (p < 0.36) {
    // Interphase nucleus enlarges slightly during DNA replication
    const s = 1 + 0.16 * THREE.MathUtils.smoothstep(p, 0.05, 0.28);
    rig.nucleusGroupA.visible = true;
    rig.nucleusGroupA.position.set(0, 0, 0);
    rig.nucleusGroupA.scale.setScalar(s);
    rig.nucleusGroupB.visible = false;
  } else if (p < 0.72) {
    // Nuclear envelope dissolved during metaphase & anaphase
    const fadeOut = 1 - THREE.MathUtils.smoothstep(p, 0.34, 0.42);
    rig.nucleusGroupA.visible = fadeOut > 0.04;
    rig.nucleusGroupA.scale.setScalar(Math.max(0.01, fadeOut));
    rig.nucleusGroupB.visible = false;
  } else {
    // Telophase: two new daughter nuclei reform at -0.78 and +0.78
    const reform = THREE.MathUtils.smoothstep(p, 0.72, 0.92);
    const nucOffset = THREE.MathUtils.lerp(0.55, 0.86, pinch);
    rig.nucleusGroupA.visible = true;
    rig.nucleusGroupB.visible = true;
    rig.nucleusGroupA.position.set(-nucOffset, 0, 0);
    rig.nucleusGroupB.position.set(nucOffset, 0, 0);
    rig.nucleusGroupA.scale.setScalar(0.25 + 0.65 * reform);
    rig.nucleusGroupB.scale.setScalar(0.25 + 0.65 * reform);
  }

  // Chromosomes & Mitotic Spindle visible during p in [0.32, 0.84]
  const showMitosis = p >= 0.30 && p <= 0.86;
  rig.chromosomeGroup.visible = showMitosis;
  rig.spindleLines.visible = p >= 0.34 && p <= 0.78;

  if (showMitosis) {
    const alignT = THREE.MathUtils.smoothstep(p, 0.32, 0.50);
    const sepT = THREE.MathUtils.smoothstep(p, 0.52, 0.76);
    const fadeCh = p > 0.76 ? 1 - THREE.MathUtils.smoothstep(p, 0.76, 0.86) : 1;
    const chScale = Math.max(0.01, THREE.MathUtils.smoothstep(p, 0.30, 0.38) * fadeCh);

    const posAttr = rig.spindleLines.geometry.attributes.position as THREE.BufferAttribute;

    for (let i = 0; i < rig.chromosomesLeft.length; i++) {
      const angle = (i / rig.chromosomesLeft.length) * Math.PI * 2 + 0.35;
      const spreadR = THREE.MathUtils.lerp(0.22, 0.13, sepT);
      const y = Math.cos(angle) * spreadR;
      const z = Math.sin(angle) * spreadR;

      const xOffset = THREE.MathUtils.lerp(0.035, 0.74, sepT);
      const jitter = (1 - alignT) * 0.14 * Math.sin(i * 2.1 + elapsedTime);

      const leftCh = rig.chromosomesLeft[i];
      const rightCh = rig.chromosomesRight[i];

      leftCh.position.set(-xOffset + jitter, y, z);
      rightCh.position.set(xOffset - jitter, y, z);
      leftCh.scale.setScalar(chScale);
      rightCh.scale.setScalar(chScale);
      leftCh.rotation.z = THREE.MathUtils.lerp(0, 0.4, sepT);
      rightCh.rotation.z = THREE.MathUtils.lerp(0, -0.4, sepT);

      // Update spindle microtubule segment endpoints (pole -> chromatid)
      const baseIdx = i * 4;
      posAttr.setXYZ(baseIdx, rig.centrosomeA.position.x, rig.centrosomeA.position.y, rig.centrosomeA.position.z);
      posAttr.setXYZ(baseIdx + 1, leftCh.position.x, leftCh.position.y, leftCh.position.z);
      posAttr.setXYZ(baseIdx + 2, rig.centrosomeB.position.x, rig.centrosomeB.position.y, rig.centrosomeB.position.z);
      posAttr.setXYZ(baseIdx + 3, rightCh.position.x, rightCh.position.y, rightCh.position.z);
    }
    posAttr.needsUpdate = true;
  }

  // Cleavage furrow contractile ring tightens during cytokinesis (p in [0.62, 0.98])
  if (p >= 0.60 && p <= 0.99) {
    const furrowT = THREE.MathUtils.smoothstep(p, 0.60, 0.96);
    rig.furrowRing.visible = true;
    const ringRadiusScale = THREE.MathUtils.lerp(0.92, 0.16, furrowT);
    rig.furrowRing.scale.setScalar(ringRadiusScale);
    const fMat = rig.furrowRing.material as THREE.MeshStandardMaterial;
    fMat.opacity = Math.sin(furrowT * Math.PI) * 0.85;
  } else {
    rig.furrowRing.visible = false;
  }

  // Organelles subtly split toward left/right halves as cell stretches
  rig.organellesGroup.scale.set(1 + 0.45 * pinch, 1 - 0.12 * pinch, 1 - 0.12 * pinch);
}

/**
 * Builds specialized 3D cell models for Section 6:
 * - 'plant': Hexagonal plant cell with beveled cellulose wall, large central vacuole, chloroplasts, nucleus + dividing meristem bud
 * - 'neuron': Star-shaped soma, branching dendrites, myelinated axon with Ranvier nodes, axon terminals & traveling action potential pulse
 * - 'rbc': Authentic biconcave disc red blood cell (Evans-Fung mathematical profile) clearly showing absence of nucleus
 */
export function createSpecializedCell3D(type: SpecializedCellType): {
  group: THREE.Group;
  update: (elapsed: number) => void;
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

  let update = (_elapsed: number) => {};

  if (type === 'plant') {
    // Hexagonal cellulose cell wall via ExtrudeGeometry
    const hexShape = new THREE.Shape();
    const outerR = 1.42;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
      const x = Math.cos(a) * outerR;
      const y = Math.sin(a) * outerR;
      if (i === 0) hexShape.moveTo(x, y);
      else hexShape.lineTo(x, y);
    }
    hexShape.closePath();

    const holePath = new THREE.Path();
    const innerR = 1.18;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
      const x = Math.cos(a) * innerR;
      const y = Math.sin(a) * innerR;
      if (i === 0) holePath.moveTo(x, y);
      else holePath.lineTo(x, y);
    }
    holePath.closePath();
    hexShape.holes.push(holePath);

    const wallGeo = trackGeo(
      new THREE.ExtrudeGeometry(hexShape, {
        depth: 0.72,
        bevelEnabled: true,
        bevelThickness: 0.08,
        bevelSize: 0.06,
        bevelSegments: 3,
      })
    );
    wallGeo.center();

    const wallMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x15803d,
        roughness: 0.62,
        metalness: 0.05,
      })
    );
    const wallMesh = new THREE.Mesh(wallGeo, wallMat);
    group.add(wallMesh);

    // Translucent cytoplasm plate inside cell wall
    const innerHex = new THREE.Shape();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
      const x = Math.cos(a) * 1.16;
      const y = Math.sin(a) * 1.16;
      if (i === 0) innerHex.moveTo(x, y);
      else innerHex.lineTo(x, y);
    }
    innerHex.closePath();
    const cytoGeo = trackGeo(new THREE.ExtrudeGeometry(innerHex, { depth: 0.56, bevelEnabled: false }));
    cytoGeo.center();
    const cytoMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x86efac,
        roughness: 0.25,
        transparent: true,
        opacity: 0.26,
        depthWrite: false,
      })
    );
    group.add(new THREE.Mesh(cytoGeo, cytoMat));

    // Large central vacuole (distinctive mature plant cell feature)
    const vacuoleGeo = trackGeo(new THREE.SphereGeometry(0.62, 28, 22));
    vacuoleGeo.scale(1.18, 0.9, 0.52);
    const vacuoleMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x38bdf8,
        roughness: 0.14,
        clearcoat: 0.9,
        transparent: true,
        opacity: 0.52,
        depthWrite: false,
      })
    );
    const vacuole = new THREE.Mesh(vacuoleGeo, vacuoleMat);
    vacuole.position.set(-0.14, -0.05, 0);
    group.add(vacuole);

    // Nucleus pushed to periphery by large vacuole
    const nucGeo = trackGeo(new THREE.SphereGeometry(0.28, 22, 18));
    const nucMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x8b5cf6,
        roughness: 0.35,
        emissive: 0x4c1d95,
        emissiveIntensity: 0.25,
      })
    );
    const nucleus = new THREE.Mesh(nucGeo, nucMat);
    nucleus.position.set(0.68, 0.42, 0.04);
    group.add(nucleus);

    // Multiple oval green chloroplasts orbiting gently
    const chloroGeo = trackGeo(new THREE.CapsuleGeometry(0.08, 0.16, 6, 10));
    const chloroMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x22c55e,
        roughness: 0.38,
        emissive: 0x166534,
        emissiveIntensity: 0.2,
      })
    );
    const chloroplasts: THREE.Mesh[] = [];
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2;
      const ch = new THREE.Mesh(chloroGeo, chloroMat);
      ch.position.set(Math.cos(angle) * 0.92, Math.sin(angle) * 0.85, (i % 2 === 0 ? 1 : -1) * 0.14);
      ch.rotation.set(0.4, angle, Math.PI / 2);
      group.add(ch);
      chloroplasts.push(ch);
    }

    // Small meristem dividing cell pair attached on upper-right side illustrating active meristem zone
    const meristemGroup = new THREE.Group();
    meristemGroup.position.set(1.75, 0.45, 0);
    const merGeo = trackGeo(new THREE.BoxGeometry(0.54, 0.48, 0.48));
    const merMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x4ade80,
        roughness: 0.42,
        transparent: true,
        opacity: 0.72,
      })
    );
    const merA = new THREE.Mesh(merGeo, merMat);
    const merB = new THREE.Mesh(merGeo, merMat);
    const merNucGeo = trackGeo(new THREE.SphereGeometry(0.11, 14, 12));
    const merNucA = new THREE.Mesh(merNucGeo, nucMat);
    const merNucB = new THREE.Mesh(merNucGeo, nucMat);
    merA.add(merNucA);
    merB.add(merNucB);
    meristemGroup.add(merA, merB);
    group.add(meristemGroup);

    group.rotation.x = -0.22;

    update = (elapsed) => {
      const cycle = (elapsed * 0.45) % 1;
      const split = Math.sin(cycle * Math.PI);
      merA.position.y = -0.14 - split * 0.24;
      merB.position.y = 0.14 + split * 0.24;
      chloroplasts.forEach((ch, idx) => {
        ch.rotation.x = 0.4 + Math.sin(elapsed + idx) * 0.25;
      });
    };
  } else if (type === 'neuron') {
    // Soma (cell body)
    const somaGeo = trackGeo(new THREE.SphereGeometry(0.58, 28, 22));
    const somaMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x38bdf8,
        roughness: 0.28,
        clearcoat: 0.65,
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
      })
    );
    const soma = new THREE.Mesh(somaGeo, somaMat);
    soma.position.set(-1.35, 0, 0);
    group.add(soma);

    // Prominent soma nucleus
    const nucGeo = trackGeo(new THREE.SphereGeometry(0.28, 22, 18));
    const nucMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x6366f1,
        roughness: 0.35,
        emissive: 0x4338ca,
        emissiveIntensity: 0.35,
      })
    );
    const nuc = new THREE.Mesh(nucGeo, nucMat);
    nuc.position.set(-1.35, 0, 0);
    group.add(nuc);

    // Branching Dendrites using TubeGeometry
    const dendriteMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x7dd3fc,
        roughness: 0.36,
        emissive: 0x0284c7,
        emissiveIntensity: 0.16,
      })
    );
    const dendriteAngles = [
      [0, 1, 0.3],
      [0, -1, -0.2],
      [-0.85, 0.65, 0.4],
      [-0.9, -0.55, 0.35],
      [-0.75, 0.2, -0.8],
      [-0.65, -0.3, 0.8],
    ];
    dendriteAngles.forEach(([dx, dy, dz], i) => {
      const start = new THREE.Vector3(-1.35, 0, 0);
      const mid = new THREE.Vector3(-1.35 + dx * 0.72, dy * 0.72, dz * 0.72);
      const tip = new THREE.Vector3(-1.35 + dx * 1.25, dy * 1.15 + (i % 2 ? 0.18 : -0.18), dz * 1.15);
      const curve = new THREE.CatmullRomCurve3([start, mid, tip]);
      const geo = trackGeo(new THREE.TubeGeometry(curve, 16, 0.048, 8, false));
      group.add(new THREE.Mesh(geo, dendriteMat));

      // Secondary branch fork
      const branchTip = new THREE.Vector3(mid.x + dx * 0.42, mid.y - dy * 0.38 + 0.24, mid.z + dz * 0.45);
      const subCurve = new THREE.CatmullRomCurve3([mid, branchTip]);
      const subGeo = trackGeo(new THREE.TubeGeometry(subCurve, 10, 0.028, 6, false));
      group.add(new THREE.Mesh(subGeo, dendriteMat));
    });

    // Long Axon spine
    const axonCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.82, 0, 0),
      new THREE.Vector3(-0.1, 0.08, 0.04),
      new THREE.Vector3(0.75, -0.06, -0.04),
      new THREE.Vector3(1.55, 0.03, 0),
    ]);
    const axonGeo = trackGeo(new THREE.TubeGeometry(axonCurve, 32, 0.055, 10, false));
    group.add(new THREE.Mesh(axonGeo, dendriteMat));

    // Myelin sheath segments (Schwann cells) along axon
    const myelinMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        roughness: 0.4,
        metalness: 0.05,
        emissive: 0xca8a04,
        emissiveIntensity: 0.12,
      })
    );
    const myelinGeo = trackGeo(new THREE.CapsuleGeometry(0.115, 0.24, 8, 14));
    myelinGeo.rotateZ(Math.PI / 2);
    for (let i = 0; i < 4; i++) {
      const t = 0.18 + i * 0.22;
      const pt = axonCurve.getPoint(t);
      const tangent = axonCurve.getTangent(t);
      const seg = new THREE.Mesh(myelinGeo, myelinMat);
      seg.position.copy(pt);
      seg.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), tangent.normalize());
      group.add(seg);
    }

    // Axon terminal arborizations
    const terminalOffsets = [
      [0.52, 0.38, 0.18],
      [0.58, -0.32, 0.12],
      [0.55, 0.1, -0.34],
      [0.48, -0.18, -0.28],
    ];
    const boutonGeo = trackGeo(new THREE.SphereGeometry(0.065, 12, 10));
    const boutonMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0ea5e9,
        emissiveIntensity: 0.45,
        roughness: 0.3,
      })
    );
    terminalOffsets.forEach(([tx, ty, tz]) => {
      const p0 = new THREE.Vector3(1.52, 0.03, 0);
      const p1 = new THREE.Vector3(1.52 + tx, ty, tz);
      const tc = new THREE.CatmullRomCurve3([p0, p1]);
      const tg = trackGeo(new THREE.TubeGeometry(tc, 10, 0.025, 6, false));
      group.add(new THREE.Mesh(tg, dendriteMat));
      const b = new THREE.Mesh(boutonGeo, boutonMat);
      b.position.copy(p1);
      group.add(b);
    });

    // Traveling nerve impulse glow bead along the axon
    const pulseGeo = trackGeo(new THREE.SphereGeometry(0.145, 16, 12));
    const pulseMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xfde047,
        transparent: true,
        opacity: 0.85,
      })
    );
    const pulse = new THREE.Mesh(pulseGeo, pulseMat);
    group.add(pulse);

    update = (elapsed) => {
      const t = (elapsed * 0.42) % 1;
      const pt = axonCurve.getPoint(t);
      pulse.position.copy(pt);
      const s = 0.85 + 0.3 * Math.sin(elapsed * 8);
      pulse.scale.setScalar(s);
    };
  } else {
    // Red Blood Cell (Erythrocyte): authentic Evans-Fung biconcave profile via LatheGeometry
    const profilePoints: THREE.Vector2[] = [];
    const R = 1.28;
    const steps = 32;
    for (let i = 0; i <= steps; i++) {
      const u = (i / steps) * Math.PI; // 0 (top center) -> PI (bottom center)
      const r = Math.sin(u) * R;
      const rn = r / R;
      const sq = Math.max(0, 1 - rn * rn);
      // Classic biconcave thickness equation: thin center, plump rim
      const halfThickness = 0.5 * R * Math.sqrt(sq) * (0.207 + 2.003 * rn * rn - 1.123 * rn * rn * rn * rn);
      const y = i <= steps / 2 ? halfThickness : -halfThickness;
      profilePoints.push(new THREE.Vector2(Math.max(0.001, r), y));
    }

    const rbcGeo = trackGeo(new THREE.LatheGeometry(profilePoints, 48));
    rbcGeo.computeVertexNormals();
    const rbcMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xdc2626,
        roughness: 0.28,
        metalness: 0.04,
        clearcoat: 0.72,
        clearcoatRoughness: 0.22,
        sheen: 0.55,
        sheenColor: new THREE.Color(0xfca5a5),
        emissive: 0x7f1d1d,
        emissiveIntensity: 0.18,
      })
    );

    // Main hero RBC + 2 smaller companion RBCs drifting nearby to show population turnover
    const heroRbc = new THREE.Mesh(rbcGeo, rbcMat);
    heroRbc.rotation.set(0.65, 0.2, 0.3);
    group.add(heroRbc);

    // Subtle translucent cutaway ring on one companion cell demonstrating NO nucleus inside
    const compA = new THREE.Mesh(rbcGeo, rbcMat);
    compA.scale.setScalar(0.58);
    compA.position.set(1.55, 0.55, -0.55);
    compA.rotation.set(-0.4, 0.7, 0.5);

    const compB = new THREE.Mesh(rbcGeo, rbcMat);
    compB.scale.setScalar(0.52);
    compB.position.set(-1.48, -0.5, -0.45);
    compB.rotation.set(0.9, -0.5, 0.2);

    group.add(compA, compB);

    update = (elapsed) => {
      heroRbc.rotation.y = elapsed * 0.45;
      heroRbc.rotation.x = 0.58 + Math.sin(elapsed * 0.8) * 0.14;
      compA.position.y = 0.55 + Math.sin(elapsed * 1.1) * 0.14;
      compA.rotation.z = 0.5 + elapsed * 0.35;
      compB.position.y = -0.5 + Math.cos(elapsed * 0.9) * 0.14;
      compB.rotation.x = 0.9 + elapsed * 0.28;
    };
  }

  const dispose = () => {
    disposables.forEach((d) => d.dispose());
  };

  return { group, update, dispose };
}
