import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {
  createAnimalCell3D,
  applyMitosisVisualState,
  type AnimalCellRig,
} from './cellFactory';
import {
  createLabStageDisc,
  createStudioEnvironment,
  createStudioRenderer,
  isSoftwareGl,
  scheduleNextFrame,
  setupMicroscopyLighting,
} from './webglUtils';
import type {
  ChartDataPoint,
  ProjectedAnnotation,
  SimulationSnapshot,
  SimulationStatus,
  ViewMode,
} from '../types/simulation';

interface SimCellEntity {
  id: number;
  rig: AnimalCellRig;
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  targetScale: number;
  currentScale: number;
  baseRadius: number;
  state: 'idle' | 'dividing' | 'damaged' | 'apoptosis';
  divisionProgress: number; // 0..1
  divisionDuration: number;
  divisionAxis: THREE.Vector3;
  cooldown: number;
  generation: number;
  colorIndex: number;
  apoptosisTimer: number;
}

const NORMAL_PALETTE: Array<{ membrane: number; nucleus: number }> = [
  { membrane: 0x38bdf8, nucleus: 0x1d4ed8 }, // Sky blue
  { membrane: 0x34d399, nucleus: 0x047857 }, // Emerald teal
  { membrane: 0xa78bfa, nucleus: 0x5b21b6 }, // Soft violet
  { membrane: 0x60a5fa, nucleus: 0x1e40af }, // Cerulean
  { membrane: 0x2dd4bf, nucleus: 0x0f766e }, // Mint aqua
];

const TUMOR_PALETTE: Array<{ membrane: number; nucleus: number }> = [
  { membrane: 0xfb7185, nucleus: 0x9f1239 }, // Coral rose
  { membrane: 0xf43f5e, nucleus: 0x881337 }, // Deep rose
  { membrane: 0xe879f9, nucleus: 0x701a75 }, // Magenta abnormal
  { membrane: 0xf97316, nucleus: 0x9a3412 }, // Warm amber-crimson
];

const NORMAL_TARGET_COUNT = 8;
const UNCONTROLLED_MAX_CELLS = 44;

// Pre-allocated math helpers outside the render loop (zero per-frame GC)
const _vecA = new THREE.Vector3();
const _vecB = new THREE.Vector3();
const _vecC = new THREE.Vector3();
const _projVec = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _unitX = new THREE.Vector3(1, 0, 0);

export interface EngineCallbacks {
  onSnapshot: (snapshot: SimulationSnapshot) => void;
  onChartSample: (point: ChartDataPoint) => void;
}

export class CellSimulationEngine {
  private container: HTMLElement;
  private leftOverlay: HTMLElement;
  private rightOverlay: HTMLElement;
  private fullOverlay: HTMLElement;

  private renderer: THREE.WebGLRenderer;
  private envMap: THREE.Texture;

  private normalScene: THREE.Scene;
  private normalCamera: THREE.PerspectiveCamera;
  private normalControls: OrbitControls;

  private uncontrolledScene: THREE.Scene;
  private uncontrolledCamera: THREE.PerspectiveCamera;
  private uncontrolledControls: OrbitControls;

  private singleScene: THREE.Scene;
  private singleCamera: THREE.PerspectiveCamera;
  private singleControls: OrbitControls;

  private normalCells: SimCellEntity[] = [];
  private uncontrolledCells: SimCellEntity[] = [];
  private tumorHaloMesh: THREE.Mesh;

  // High-detail single-cell inspection + mitosis demo rigs
  private singleMainRig: AnimalCellRig;
  private singleDaughterLeft: AnimalCellRig;
  private singleDaughterRight: AnimalCellRig;
  private singleProgress = 0.04;
  private singleAutoPlay = true;

  private nextCellId = 1;
  private viewMode: ViewMode = 'compare';
  private status: SimulationStatus = 'idle';
  private speed = 1.0;
  private showAnnotations = true;

  private elapsedSimTime = 0;
  private visualTime = 0;
  private lastFrameTimestamp = 0;
  private lastUiEmitTime = 0;
  private lastChartSampleTime = -1;

  // Normal simulation homeostasis tracking
  private normalDivisions = 0;
  private normalRemovedCount = 0;
  private normalDamageTriggered = false;
  private normalCheckpointState: SimulationSnapshot['normalCheckpointState'] = 'ready';
  private normalStatusText = 'Nhóm tế bào bình thường sẵn sàng tiếp nhận tín hiệu phân chia.';

  // Uncontrolled simulation tracking
  private uncontrolledGeneration = 0;
  private uncontrolledStatusText = '1 tế bào ban đầu chuẩn bị bước vào chu kỳ phân chia liên tục.';
  private waveCooldown = 0.35;

  private callbacks: EngineCallbacks;
  private timerId = 0;
  private disposed = false;
  private resizeObserver: ResizeObserver;

  constructor(
    container: HTMLElement,
    leftOverlay: HTMLElement,
    rightOverlay: HTMLElement,
    fullOverlay: HTMLElement,
    callbacks: EngineCallbacks
  ) {
    this.container = container;
    this.leftOverlay = leftOverlay;
    this.rightOverlay = rightOverlay;
    this.fullOverlay = fullOverlay;
    this.callbacks = callbacks;

    this.renderer = createStudioRenderer();
    this.renderer.setScissorTest(true);
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.display = 'block';
    this.container.appendChild(this.renderer.domElement);

    this.envMap = createStudioEnvironment(this.renderer);

    // 1. Normal tissue scene
    this.normalScene = new THREE.Scene();
    this.normalScene.environment = this.envMap;
    setupMicroscopyLighting(this.normalScene, 0x0c1626);
    this.normalScene.add(createLabStageDisc(this.renderer, 9.5, 'rgba(45, 212, 191, 0.14)'));

    this.normalCamera = new THREE.PerspectiveCamera(44, 1, 0.1, 100);
    this.normalCamera.position.set(0, 6.2, 9.2);
    this.normalControls = new OrbitControls(this.normalCamera, this.leftOverlay);
    this.normalControls.enableDamping = !isSoftwareGl;
    this.normalControls.dampingFactor = 0.06;
    this.normalControls.minDistance = 3.2;
    this.normalControls.maxDistance = 22;
    this.normalControls.target.set(0, -0.2, 0);

    // 2. Uncontrolled tumor scene
    this.uncontrolledScene = new THREE.Scene();
    this.uncontrolledScene.environment = this.envMap;
    setupMicroscopyLighting(this.uncontrolledScene, 0x161020);
    this.uncontrolledScene.add(createLabStageDisc(this.renderer, 10.5, 'rgba(244, 63, 94, 0.14)'));

    // Subtle irregular translucent boundary halo appearing once tumor mass forms
    const haloGeo = new THREE.IcosahedronGeometry(2.6, 2);
    const haloMat = new THREE.MeshPhysicalMaterial({
      color: 0xf43f5e,
      roughness: 0.45,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
      wireframe: false,
      side: THREE.BackSide,
    });
    this.tumorHaloMesh = new THREE.Mesh(haloGeo, haloMat);
    this.tumorHaloMesh.visible = false;
    this.uncontrolledScene.add(this.tumorHaloMesh);

    this.uncontrolledCamera = new THREE.PerspectiveCamera(44, 1, 0.1, 100);
    this.uncontrolledCamera.position.set(0, 6.2, 9.6);
    this.uncontrolledControls = new OrbitControls(this.uncontrolledCamera, this.rightOverlay);
    this.uncontrolledControls.enableDamping = !isSoftwareGl;
    this.uncontrolledControls.dampingFactor = 0.06;
    this.uncontrolledControls.minDistance = 3.2;
    this.uncontrolledControls.maxDistance = 26;
    this.uncontrolledControls.target.set(0, 0.1, 0);

    // 3. Single-cell high-detail inspection & mitosis scene
    this.singleScene = new THREE.Scene();
    this.singleScene.environment = this.envMap;
    setupMicroscopyLighting(this.singleScene, 0x0b1525);
    this.singleScene.add(createLabStageDisc(this.renderer, 7.5, 'rgba(56, 189, 248, 0.16)'));

    this.singleCamera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
    this.singleCamera.position.set(0, 1.8, 5.2);
    this.singleControls = new OrbitControls(this.singleCamera, this.fullOverlay);
    this.singleControls.enableDamping = !isSoftwareGl;
    this.singleControls.dampingFactor = 0.06;
    this.singleControls.minDistance = 1.6;
    this.singleControls.maxDistance = 14;
    this.singleControls.target.set(0, 0, 0);

    this.singleMainRig = createAnimalCell3D({
      membraneColor: 0x38bdf8,
      nucleusColor: 0x3b82f6,
      detailed: true,
    });
    this.singleMainRig.group.scale.setScalar(1.38);
    this.singleScene.add(this.singleMainRig.group);

    this.singleDaughterLeft = createAnimalCell3D({
      membraneColor: 0x38bdf8,
      nucleusColor: 0x3b82f6,
      detailed: true,
    });
    this.singleDaughterLeft.group.visible = false;
    this.singleScene.add(this.singleDaughterLeft.group);

    this.singleDaughterRight = createAnimalCell3D({
      membraneColor: 0x2dd4bf,
      nucleusColor: 0x0f766e,
      detailed: true,
    });
    this.singleDaughterRight.group.visible = false;
    this.singleScene.add(this.singleDaughterRight.group);

    this.resetSimulation();
    this.handleResize();

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(this.container);

    if (!isSoftwareGl) {
      this.renderer.compile(this.normalScene, this.normalCamera);
      this.renderer.compile(this.uncontrolledScene, this.uncontrolledCamera);
      this.renderer.compile(this.singleScene, this.singleCamera);
    }

    this.lastFrameTimestamp = performance.now();
    this.loop();
  }

  public setViewMode(mode: ViewMode): void {
    this.viewMode = mode;

    // Bind active OrbitControls DOM element dynamically so single-pane full modes rotate smoothly!
    if (mode === 'compare') {
      this.normalControls.enabled = true;
      this.uncontrolledControls.enabled = true;
      this.singleControls.enabled = false;
    } else if (mode === 'normal') {
      this.normalControls.enabled = true;
      this.uncontrolledControls.enabled = false;
      this.singleControls.enabled = false;
    } else if (mode === 'uncontrolled') {
      this.normalControls.enabled = false;
      this.uncontrolledControls.enabled = true;
      this.singleControls.enabled = false;
    } else {
      this.normalControls.enabled = false;
      this.uncontrolledControls.enabled = false;
      this.singleControls.enabled = true;
    }

    if (mode === 'cell-inspect') {
      this.singleProgress = 0.03;
      this.singleCamera.position.set(0, 1.4, 4.4);
      this.singleControls.target.set(0, 0, 0);
    } else if (mode === 'division-stages') {
      this.singleCamera.position.set(0, 1.6, 5.4);
      this.singleControls.target.set(0, 0, 0);
    }

    this.handleResize();
    this.emitSnapshot(true);
  }

  public setStatus(status: SimulationStatus): void {
    this.status = status;
    if (status === 'running' && this.viewMode === 'division-stages') {
      this.singleAutoPlay = true;
    }
    this.emitSnapshot(true);
  }

  public setSpeed(speed: number): void {
    this.speed = THREE.MathUtils.clamp(speed, 0.25, 3.0);
  }

  public setShowAnnotations(show: boolean): void {
    this.showAnnotations = show;
    this.emitSnapshot(true);
  }

  public setSingleMitosisProgress(progress: number, autoPlay: boolean = false): void {
    this.singleProgress = THREE.MathUtils.clamp(progress, 0, 1);
    this.singleAutoPlay = autoPlay;
    this.updateSingleCellScene(0);
    this.emitSnapshot(true);
  }

  public resetCameras(): void {
    this.normalCamera.position.set(0, 6.2, 9.2);
    this.normalControls.target.set(0, -0.2, 0);
    this.normalControls.update();

    this.uncontrolledCamera.position.set(0, 6.2, 9.6);
    this.uncontrolledControls.target.set(0, 0.1, 0);
    this.uncontrolledControls.update();

    this.singleCamera.position.set(0, 1.6, this.viewMode === 'cell-inspect' ? 4.4 : 5.4);
    this.singleControls.target.set(0, 0, 0);
    this.singleControls.update();
  }

  public resetSimulation(): void {
    // Dispose existing normal & uncontrolled cells
    this.normalCells.forEach((c) => {
      this.normalScene.remove(c.rig.group);
      c.rig.dispose();
    });
    this.normalCells = [];

    this.uncontrolledCells.forEach((c) => {
      this.uncontrolledScene.remove(c.rig.group);
      c.rig.dispose();
    });
    this.uncontrolledCells = [];

    this.elapsedSimTime = 0;
    this.lastChartSampleTime = -1;
    this.normalDivisions = 0;
    this.normalRemovedCount = 0;
    this.normalDamageTriggered = false;
    this.normalCheckpointState = 'ready';
    this.normalStatusText = 'Nhóm 4 tế bào bình thường với màu sắc riêng biệt, sẵn sàng phân chia có kiểm soát.';

    this.uncontrolledGeneration = 0;
    this.waveCooldown = 0.25;
    this.uncontrolledStatusText = '1 tế bào ban đầu chuẩn bị phân chia liên tục không kiểm soát.';
    this.tumorHaloMesh.visible = false;
    (this.tumorHaloMesh.material as THREE.MeshPhysicalMaterial).opacity = 0;

    this.singleProgress = this.viewMode === 'cell-inspect' ? 0.03 : 0.08;

    // Seed Normal Mode with 4 distinct colorful healthy cells arranged neatly in a monolayer
    const normalStarts: Array<[number, number, number]> = [
      [-1.55, 0, -1.1],
      [1.55, 0, -1.0],
      [-1.35, 0, 1.35],
      [1.45, 0, 1.25],
    ];
    normalStarts.forEach(([x, y, z], idx) => {
      this.spawnNormalCell(new THREE.Vector3(x, y, z), idx % NORMAL_PALETTE.length, 0, 1.0);
    });

    // Seed Uncontrolled Mode with 1 single initial cell (exact textbook Section 4.1!)
    this.spawnUncontrolledCell(new THREE.Vector3(0, 0, 0), 0, 0, 1.05);

    this.resetCameras();
    this.callbacks.onChartSample({
      time: 0,
      normalCount: this.normalCells.length,
      uncontrolledCount: this.uncontrolledCells.length,
    });
    this.emitSnapshot(true);
  }

  private spawnNormalCell(
    pos: THREE.Vector3,
    colorIndex: number,
    generation: number,
    initialScale: number = 0.78
  ): SimCellEntity {
    const palette = NORMAL_PALETTE[colorIndex % NORMAL_PALETTE.length];
    const rig = createAnimalCell3D({
      membraneColor: palette.membrane,
      nucleusColor: palette.nucleus,
      irregularity: 0,
      detailed: false,
    });
    rig.group.position.copy(pos);
    rig.group.scale.setScalar(initialScale);
    this.normalScene.add(rig.group);

    const entity: SimCellEntity = {
      id: this.nextCellId++,
      rig,
      position: pos.clone(),
      velocity: new THREE.Vector3(),
      targetScale: 1.0,
      currentScale: initialScale,
      baseRadius: 1.0,
      state: 'idle',
      divisionProgress: 0,
      divisionDuration: 4.4,
      divisionAxis: new THREE.Vector3(1, 0, 0),
      cooldown: 1.0 + Math.random() * 1.4,
      generation,
      colorIndex,
      apoptosisTimer: 0,
    };
    this.normalCells.push(entity);
    return entity;
  }

  private spawnUncontrolledCell(
    pos: THREE.Vector3,
    colorIndex: number,
    generation: number,
    initialScale: number = 0.76
  ): SimCellEntity {
    const palette = TUMOR_PALETTE[colorIndex % TUMOR_PALETTE.length];
    const irregularity = Math.min(0.15 + generation * 0.18, 0.95);
    const rig = createAnimalCell3D({
      membraneColor: palette.membrane,
      nucleusColor: palette.nucleus,
      irregularity,
      detailed: false,
    });
    const baseRadius = 0.88 + (Math.sin(this.nextCellId * 1.7) * 0.14);
    rig.group.position.copy(pos);
    rig.group.scale.setScalar(initialScale * baseRadius);
    this.uncontrolledScene.add(rig.group);

    const entity: SimCellEntity = {
      id: this.nextCellId++,
      rig,
      position: pos.clone(),
      velocity: new THREE.Vector3(),
      targetScale: baseRadius,
      currentScale: initialScale * baseRadius,
      baseRadius,
      state: 'idle',
      divisionProgress: 0,
      divisionDuration: 2.6 + Math.random() * 0.55,
      divisionAxis: new THREE.Vector3(1, 0, 0),
      cooldown: 0.35 + Math.random() * 0.45,
      generation,
      colorIndex,
      apoptosisTimer: 0,
    };
    this.uncontrolledCells.push(entity);
    return entity;
  }

  private handleResize(): void {
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    this.renderer.setSize(width, height, false);

    if (this.viewMode === 'compare') {
      const halfW = Math.max(1, Math.floor(width / 2));
      this.normalCamera.aspect = halfW / height;
      this.normalCamera.updateProjectionMatrix();

      this.uncontrolledCamera.aspect = (width - halfW) / height;
      this.uncontrolledCamera.updateProjectionMatrix();
    } else {
      const aspect = width / height;
      this.normalCamera.aspect = aspect;
      this.normalCamera.updateProjectionMatrix();
      this.uncontrolledCamera.aspect = aspect;
      this.uncontrolledCamera.updateProjectionMatrix();
      this.singleCamera.aspect = aspect;
      this.singleCamera.updateProjectionMatrix();
    }
  }

  private updateNormalTissue(dt: number): void {
    const activeCells = this.normalCells.filter((c) => c.state !== 'apoptosis');
    const dividingCells = this.normalCells.filter((c) => c.state === 'dividing');
    const damagedCells = this.normalCells.filter((c) => c.state === 'damaged' || c.state === 'apoptosis');

    // Trigger one educational "damaged cell -> checkpoint detection -> removal" event around 6 cells
    if (
      this.status === 'running' &&
      !this.normalDamageTriggered &&
      activeCells.length >= 6 &&
      dividingCells.length === 0
    ) {
      const candidate = activeCells[activeCells.length - 1];
      if (candidate) {
        this.normalDamageTriggered = true;
        candidate.state = 'damaged';
        candidate.divisionProgress = 0.22;
        candidate.apoptosisTimer = 0;
        this.normalCheckpointState = 'removing-damaged';
        this.normalStatusText =
          'Phát hiện tế bào tổn thương không sửa chữa được tại điểm kiểm soát — tiến hành loại bỏ an toàn.';
      }
    }

    // Select a normal cell to divide ONLY when tissue needs more cells (< NORMAL_TARGET_COUNT)
    if (
      this.status === 'running' &&
      activeCells.length < NORMAL_TARGET_COUNT &&
      dividingCells.length === 0 &&
      damagedCells.length === 0
    ) {
      const readyCell = activeCells.find((c) => c.state === 'idle' && c.cooldown <= 0);
      if (readyCell) {
        readyCell.state = 'dividing';
        readyCell.divisionProgress = 0;
        // Choose clean horizontal tissue plane axis
        const angle = Math.atan2(-readyCell.position.z, -readyCell.position.x) + (Math.random() - 0.5) * 1.4;
        readyCell.divisionAxis.set(Math.cos(angle), 0, Math.sin(angle)).normalize();
        this.normalCheckpointState = 'checking';
        this.normalStatusText =
          'Tế bào nhận tín hiệu phân chia → nhân đôi ADN → kiểm tra chu kỳ tế bào trước khi phân chia.';
      }
    } else if (
      activeCells.length >= NORMAL_TARGET_COUNT &&
      dividingCells.length === 0 &&
      damagedCells.length === 0
    ) {
      this.normalCheckpointState = 'balanced';
      this.normalStatusText =
        'Số lượng tế bào đã vừa đủ (8 tế bào) — Cơ chế kiểm soát điều chỉnh dừng phân chia.';
    }

    // Update each cell's lifecycle and visuals
    const newlySpawned: Array<{ pos: THREE.Vector3; colorIndex: number; gen: number; vel: THREE.Vector3 }> = [];
    const toRemove: SimCellEntity[] = [];

    for (const cell of this.normalCells) {
      if (cell.cooldown > 0 && this.status === 'running') {
        cell.cooldown = Math.max(0, cell.cooldown - dt);
      }

      if (cell.state === 'dividing' && this.status === 'running') {
        cell.divisionProgress += dt / cell.divisionDuration;
        if (cell.divisionProgress > 0.34 && cell.divisionProgress < 0.72) {
          this.normalCheckpointState = 'approved';
          this.normalStatusText =
            'Kiểm tra đạt yêu cầu → Nhân tế bào phân chia và kéo vật chất di truyền về hai cực.';
        } else if (cell.divisionProgress >= 0.72) {
          this.normalStatusText =
            'Tế bào chất thắt lại ở vùng giữa và tách thành hai tế bào con khỏe mạnh.';
        }

        if (cell.divisionProgress >= 1.0) {
          // Complete cytokinesis -> seamlessly split parent into 2 independent daughter cells!
          const offset = 0.92;
          _vecA.copy(cell.divisionAxis).multiplyScalar(offset);
          const posA = cell.position.clone().sub(_vecA);
          const posB = cell.position.clone().add(_vecA);
          const pushA = cell.divisionAxis.clone().multiplyScalar(-1.35);
          const pushB = cell.divisionAxis.clone().multiplyScalar(1.35);

          newlySpawned.push({ pos: posA, colorIndex: cell.colorIndex, gen: cell.generation + 1, vel: pushA });
          newlySpawned.push({ pos: posB, colorIndex: (cell.colorIndex + 1) % NORMAL_PALETTE.length, gen: cell.generation + 1, vel: pushB });
          toRemove.push(cell);
          this.normalDivisions += 1;
          continue;
        }
      } else if (cell.state === 'damaged' && this.status === 'running') {
        cell.apoptosisTimer += dt;
        // Tint membrane amber to clearly highlight damaged cell undergoing checkpoint rejection
        (cell.rig.membraneMesh.material as THREE.MeshPhysicalMaterial).color.setHex(0xf59e0b);
        if (cell.apoptosisTimer > 2.0) {
          cell.state = 'apoptosis';
          cell.apoptosisTimer = 0;
        }
      } else if (cell.state === 'apoptosis' && this.status === 'running') {
        cell.apoptosisTimer += dt;
        cell.targetScale = 0.02;
        if (cell.apoptosisTimer > 1.35) {
          toRemove.push(cell);
          this.normalRemovedCount += 1;
          this.normalCheckpointState = 'ready';
          this.normalStatusText =
            'Tế bào tổn thương đã bị loại bỏ. Một tế bào khỏe mạnh sẽ phân chia bù vào vị trí còn thiếu.';
          continue;
        }
      }

      // Smoothly grow newly split daughter cells up to full size
      cell.currentScale = THREE.MathUtils.damp(cell.currentScale, cell.targetScale, 4.5, Math.max(dt, 0.016));
      cell.rig.group.scale.setScalar(cell.currentScale);

      // Orient cell along its division axis during mitosis
      if (cell.state === 'dividing') {
        _quat.setFromUnitVectors(_unitX, cell.divisionAxis);
        cell.rig.group.quaternion.slerp(_quat, 0.16);
      }

      applyMitosisVisualState(
        cell.rig,
        cell.state === 'dividing' ? cell.divisionProgress : cell.state === 'damaged' ? 0.28 : 0.02,
        this.visualTime,
        cell.state === 'damaged' ? 'damaged' : 'normal'
      );
    }

    // Remove finished parents / apoptotic cells
    for (const dead of toRemove) {
      this.normalScene.remove(dead.rig.group);
      dead.rig.dispose();
      const idx = this.normalCells.indexOf(dead);
      if (idx !== -1) this.normalCells.splice(idx, 1);
    }

    // Add newly formed daughter cells
    for (const s of newlySpawned) {
      const child = this.spawnNormalCell(s.pos, s.colorIndex, s.gen, 0.78);
      child.velocity.copy(s.vel);
      child.cooldown = 1.6;
    }

    // Gentle orderly monolayer layout physics (keeps normal cells tidy, separated, non-overlapping on Y ≈ 0)
    const physDt = Math.min(Math.max(dt, 0.016), 0.05);
    for (let i = 0; i < this.normalCells.length; i++) {
      const a = this.normalCells[i];
      // Soft attraction toward center so tissue forms a cohesive neat sheet
      a.velocity.x += -a.position.x * 0.45 * physDt;
      a.velocity.z += -a.position.z * 0.45 * physDt;
      // Keep strictly on the organized monolayer plane (y ≈ 0)
      a.velocity.y += -a.position.y * 5.0 * physDt;

      for (let j = i + 1; j < this.normalCells.length; j++) {
        const b = this.normalCells[j];
        _vecB.subVectors(a.position, b.position);
        _vecB.y *= 0.3;
        const dist = _vecB.length() || 0.001;
        const minDist = (a.state === 'dividing' || b.state === 'dividing') ? 2.55 : 2.18;
        if (dist < minDist) {
          const push = (minDist - dist) * 4.2 * physDt;
          _vecB.divideScalar(dist).multiplyScalar(push);
          a.velocity.add(_vecB);
          b.velocity.sub(_vecB);
        }
      }
    }

    for (const c of this.normalCells) {
      c.velocity.multiplyScalar(0.86);
      c.position.addScaledVector(c.velocity, physDt);
      c.position.y = THREE.MathUtils.clamp(c.position.y, -0.15, 0.15);
      c.rig.group.position.copy(c.position);
    }
  }

  private updateUncontrolledTumor(dt: number): void {
    const dividingCount = this.uncontrolledCells.filter((c) => c.state === 'dividing').length;

    // Trigger generational waves: 1 -> 2 -> 4 -> 8 -> 16 -> 32 -> 44+
    if (this.status === 'running' && this.uncontrolledCells.length < UNCONTROLLED_MAX_CELLS) {
      this.waveCooldown -= dt;
      if (this.waveCooldown <= 0) {
        const idleCells = this.uncontrolledCells.filter((c) => c.state === 'idle' && c.cooldown <= 0);
        // Early generations (1->2->4->8->16) divide synchronously for unmistakable textbook exponential progression!
        const maxSimultaneous =
          this.uncontrolledCells.length <= 8
            ? this.uncontrolledCells.length
            : Math.min(8, UNCONTROLLED_MAX_CELLS - this.uncontrolledCells.length);

        const slotsAvailable = Math.max(0, maxSimultaneous - dividingCount);
        const batch = idleCells.slice(0, slotsAvailable);

        for (const cell of batch) {
          cell.state = 'dividing';
          cell.divisionProgress = 0;
          // 3D random division axes -> causes disordered multi-layered 3D tumor stacking!
          const theta = Math.random() * Math.PI * 2;
          const phi = (Math.random() - 0.5) * Math.PI * 0.72;
          cell.divisionAxis
            .set(Math.cos(theta) * Math.cos(phi), Math.sin(phi) * 0.85, Math.sin(theta) * Math.cos(phi))
            .normalize();
        }
        if (batch.length > 0) {
          this.waveCooldown = this.uncontrolledCells.length <= 4 ? 0.45 : 0.3;
        }
      }
    }

    const newlySpawned: Array<{ pos: THREE.Vector3; colorIndex: number; gen: number; vel: THREE.Vector3 }> = [];
    const toRemove: SimCellEntity[] = [];

    for (const cell of this.uncontrolledCells) {
      if (cell.cooldown > 0 && this.status === 'running') {
        cell.cooldown = Math.max(0, cell.cooldown - dt);
      }

      if (cell.state === 'dividing' && this.status === 'running') {
        cell.divisionProgress += dt / cell.divisionDuration;

        if (cell.divisionProgress >= 1.0) {
          const offset = 0.68 * cell.baseRadius;
          _vecA.copy(cell.divisionAxis).multiplyScalar(offset);
          const posA = cell.position.clone().sub(_vecA);
          const posB = cell.position.clone().add(_vecA);
          const pushA = cell.divisionAxis.clone().multiplyScalar(-1.0);
          const pushB = cell.divisionAxis.clone().multiplyScalar(1.0);

          const nextGen = cell.generation + 1;
          if (nextGen > this.uncontrolledGeneration) {
            this.uncontrolledGeneration = nextGen;
          }

          newlySpawned.push({
            pos: posA,
            colorIndex: cell.colorIndex,
            gen: nextGen,
            vel: pushA,
          });
          newlySpawned.push({
            pos: posB,
            colorIndex: (cell.colorIndex + 1) % TUMOR_PALETTE.length,
            gen: nextGen,
            vel: pushB,
          });
          toRemove.push(cell);
          continue;
        }
      }

      cell.currentScale = THREE.MathUtils.damp(cell.currentScale, cell.targetScale, 5.2, Math.max(dt, 0.016));
      cell.rig.group.scale.setScalar(cell.currentScale);

      if (cell.state === 'dividing') {
        _quat.setFromUnitVectors(_unitX, cell.divisionAxis);
        cell.rig.group.quaternion.slerp(_quat, 0.18);
      }

      applyMitosisVisualState(
        cell.rig,
        cell.state === 'dividing' ? cell.divisionProgress : 0.04,
        this.visualTime,
        'uncontrolled'
      );
    }

    for (const dead of toRemove) {
      this.uncontrolledScene.remove(dead.rig.group);
      dead.rig.dispose();
      const idx = this.uncontrolledCells.indexOf(dead);
      if (idx !== -1) this.uncontrolledCells.splice(idx, 1);
    }

    for (const s of newlySpawned) {
      if (this.uncontrolledCells.length >= UNCONTROLLED_MAX_CELLS) break;
      const child = this.spawnUncontrolledCell(s.pos, s.colorIndex, s.gen, 0.74);
      child.velocity.copy(s.vel);
      child.cooldown = this.uncontrolledCells.length <= 8 ? 0.55 : 0.85 + Math.random() * 0.9;
    }

    // Compact 3D tumor-cluster physics: cells pile up tightly in all 3 axes (X, Y, Z), losing normal flat order
    const physDt = Math.min(Math.max(dt, 0.016), 0.05);
    for (let i = 0; i < this.uncontrolledCells.length; i++) {
      const a = this.uncontrolledCells[i];
      // Strong radial cohesion pulls proliferating cells into a dense abnormal lump
      a.velocity.addScaledVector(a.position, -1.05 * physDt);

      for (let j = i + 1; j < this.uncontrolledCells.length; j++) {
        const b = this.uncontrolledCells[j];
        _vecB.subVectors(a.position, b.position);
        const dist = _vecB.length() || 0.001;
        // Tighter packing than normal cells so they visibly clump together into a tumor mass
        const minDist = (a.baseRadius + b.baseRadius) * 0.84;
        if (dist < minDist) {
          const push = (minDist - dist) * 5.2 * physDt;
          _vecB.divideScalar(dist).multiplyScalar(push);
          a.velocity.add(_vecB);
          b.velocity.sub(_vecB);
        }
      }
    }

    let maxExtent = 1.2;
    for (const c of this.uncontrolledCells) {
      c.velocity.multiplyScalar(0.84);
      c.position.addScaledVector(c.velocity, physDt);
      c.position.y = Math.max(c.position.y, -1.05);
      c.rig.group.position.copy(c.position);
      const r = c.position.length() + c.baseRadius;
      if (r > maxExtent) maxExtent = r;
    }

    // Update tumor status text & subtle mass outline halo
    const count = this.uncontrolledCells.length;
    if (count === 1) {
      this.uncontrolledStatusText =
        this.status === 'running'
          ? 'Thế hệ 1: Tế bào ban đầu vượt qua điểm kiểm soát và bắt đầu phân chia thành 2 tế bào.'
          : '1 tế bào ban đầu sẵn sàng phân chia liên tục không được kiểm soát.';
    } else if (count < 8) {
      this.uncontrolledStatusText = `Tăng sinh nhanh chóng (${count} tế bào) — Các tế bào con lập tức tiếp tục phân chia.`;
    } else if (count < 16) {
      this.uncontrolledStatusText = `Số lượng tế bào tăng vọt (${count} tế bào) — Bắt đầu tập trung thành cụm dày đặc.`;
    } else {
      this.uncontrolledStatusText = `Khối tế bào bất thường (${count} tế bào) — Các tế bào xếp chồng mất trật tự, hình thành khối u.`;
    }

    if (count >= 12) {
      this.tumorHaloMesh.visible = true;
      const targetHaloScale = Math.max(1.0, (maxExtent * 0.42));
      this.tumorHaloMesh.scale.setScalar(
        THREE.MathUtils.damp(this.tumorHaloMesh.scale.x, targetHaloScale, 2.5, physDt)
      );
      this.tumorHaloMesh.rotation.y += physDt * 0.14;
      const hMat = this.tumorHaloMesh.material as THREE.MeshPhysicalMaterial;
      hMat.opacity = THREE.MathUtils.damp(hMat.opacity, 0.11, 2.0, physDt);
    } else {
      this.tumorHaloMesh.visible = false;
    }
  }

  private updateSingleCellScene(dt: number): void {
    if (this.viewMode === 'cell-inspect') {
      this.singleMainRig.group.visible = true;
      this.singleDaughterLeft.group.visible = false;
      this.singleDaughterRight.group.visible = false;
      this.singleMainRig.group.rotation.y += dt * 0.18;
      applyMitosisVisualState(this.singleMainRig, 0.04, this.visualTime, 'normal');
      return;
    }

    if (this.viewMode === 'division-stages') {
      if (this.status === 'running' && this.singleAutoPlay) {
        this.singleProgress += dt * 0.11;
        if (this.singleProgress > 1.0) {
          this.singleProgress = 0.0;
        }
      }

      if (this.singleProgress < 0.90) {
        this.singleMainRig.group.visible = true;
        this.singleDaughterLeft.group.visible = false;
        this.singleDaughterRight.group.visible = false;
        // Map [0, 0.90] to full pinch [0, 0.98]
        const mappedP = this.singleProgress / 0.90;
        applyMitosisVisualState(this.singleMainRig, mappedP, this.visualTime, 'normal');
      } else {
        // Final separation phase [0.90, 1.0]: 2 crisp independent daughter cells drift smoothly apart!
        const sepT = THREE.MathUtils.smoothstep(this.singleProgress, 0.90, 1.0);
        this.singleMainRig.group.visible = false;
        this.singleDaughterLeft.group.visible = true;
        this.singleDaughterRight.group.visible = true;

        const sepDist = THREE.MathUtils.lerp(1.18, 1.95, sepT);
        const daughterScale = THREE.MathUtils.lerp(1.02, 1.22, sepT);
        this.singleDaughterLeft.group.position.set(-sepDist, 0, 0);
        this.singleDaughterRight.group.position.set(sepDist, 0, 0);
        this.singleDaughterLeft.group.scale.setScalar(daughterScale);
        this.singleDaughterRight.group.scale.setScalar(daughterScale);

        applyMitosisVisualState(this.singleDaughterLeft, 0.03, this.visualTime, 'normal');
        applyMitosisVisualState(this.singleDaughterRight, 0.03, this.visualTime, 'normal');
      }
    }
  }

  private projectPointToPanePercent(
    worldPos: THREE.Vector3,
    camera: THREE.PerspectiveCamera
  ): { x: number; y: number; visible: boolean } {
    _projVec.copy(worldPos).project(camera);
    const visible = _projVec.z >= -1 && _projVec.z <= 1;
    const x = (_projVec.x * 0.5 + 0.5) * 100;
    const y = (-_projVec.y * 0.5 + 0.5) * 100;
    return {
      x: THREE.MathUtils.clamp(x, 8, 92),
      y: THREE.MathUtils.clamp(y, 12, 86),
      visible: visible && x > 2 && x < 98 && y > 4 && y < 94,
    };
  }

  private computeAnnotations(): ProjectedAnnotation[] {
    if (!this.showAnnotations) return [];
    const results: ProjectedAnnotation[] = [];

    if (this.viewMode === 'cell-inspect') {
      const cellCenter = this.singleMainRig.group.position;
      const pts: Array<{ id: string; label: string; detail: string; offset: [number, number, number]; accent: ProjectedAnnotation['accent'] }> = [
        { id: 'membrane', label: 'Màng tế bào', detail: 'Lớp màng bán thấm trong suốt bao bọc và tiếp nhận tín hiệu', offset: [1.35, 0.72, 0.1], accent: 'sky' },
        { id: 'cytoplasm', label: 'Tế bào chất', detail: 'Môi trường nội bào chứa các bào quan', offset: [-1.15, -0.58, 0.3], accent: 'teal' },
        { id: 'nucleus', label: 'Nhân tế bào', detail: 'Trung tâm điều khiển hoạt động sống & chứa vật chất di truyền', offset: [0.05, 0.32, 0.45], accent: 'sky' },
        { id: 'centrosome', label: 'Trung thể', detail: 'Cấu trúc hình thành thoi phân bào khi tế bào phân chia', offset: [-0.72, 0.55, 0.2], accent: 'amber' },
        { id: 'mitochondria', label: 'Ti thể & Bào quan', detail: 'Cung cấp năng lượng cho quá trình sinh trưởng và phân chia', offset: [0.85, -0.62, 0.25], accent: 'teal' },
      ];
      for (const item of pts) {
        _vecC.set(cellCenter.x + item.offset[0], cellCenter.y + item.offset[1], cellCenter.z + item.offset[2]);
        const p = this.projectPointToPanePercent(_vecC, this.singleCamera);
        results.push({ id: item.id, label: item.label, detail: item.detail, x: p.x, y: p.y, pane: 'full', accent: item.accent, visible: p.visible });
      }
      return results;
    }

    if (this.viewMode === 'division-stages') {
      const p = this.singleProgress;
      if (p < 0.90) {
        const mapped = p / 0.90;
        const pts: Array<{ id: string; label: string; detail: string; pos: [number, number, number]; accent: ProjectedAnnotation['accent'] }> = [];
        if (mapped < 0.34) {
          pts.push({ id: 'dna-dup', label: 'Nhân đôi vật chất di truyền', detail: 'Chuẩn bị bộ nhiễm sắc thể kép', pos: [0, 0.55, 0.2], accent: 'sky' });
          if (mapped > 0.18) {
            pts.push({ id: 'checkpoint', label: 'Điểm kiểm soát', detail: 'Kiểm tra an toàn trước khi phân chia', pos: [1.45, -0.35, 0], accent: 'teal' });
          }
        } else if (mapped < 0.76) {
          pts.push({ id: 'spindle', label: 'Thoi phân bào', detail: 'Kéo nhiễm sắc thể về hai cực', pos: [-1.1, 0.72, 0], accent: 'amber' });
          pts.push({ id: 'chromo', label: 'Vật chất di truyền (NST)', detail: 'Phân li đồng đều về hai cực tế bào', pos: [0.1, -0.45, 0.3], accent: 'rose' });
        } else {
          pts.push({ id: 'furrow', label: 'Eo thắt màng tế bào', detail: 'Thắt sâu chia tế bào chất làm hai', pos: [0, 0.85, 0], accent: 'amber' });
          pts.push({ id: 'two-nuclei', label: 'Hai nhân tế bào mới', detail: 'Mỗi nhân mang đầy đủ vật chất di truyền', pos: [1.15, -0.35, 0.2], accent: 'teal' });
        }
        for (const item of pts) {
          _vecC.set(item.pos[0], item.pos[1], item.pos[2]);
          const pr = this.projectPointToPanePercent(_vecC, this.singleCamera);
          results.push({ id: item.id, label: item.label, detail: item.detail, x: pr.x, y: pr.y, pane: 'full', accent: item.accent, visible: pr.visible });
        }
      } else {
        const pL = this.projectPointToPanePercent(this.singleDaughterLeft.group.position, this.singleCamera);
        const pR = this.projectPointToPanePercent(this.singleDaughterRight.group.position, this.singleCamera);
        results.push({ id: 'd1', label: 'Tế bào con 1', detail: 'Nhận đủ vật chất di truyền', x: pL.x, y: pL.y - 16, pane: 'full', accent: 'teal', visible: pL.visible });
        results.push({ id: 'd2', label: 'Tế bào con 2', detail: 'Nhận đủ vật chất di truyền', x: pR.x, y: pR.y - 16, pane: 'full', accent: 'teal', visible: pR.visible });
      }
      return results;
    }

    // Annotations for Normal & Uncontrolled tissue views
    if (this.viewMode === 'compare' || this.viewMode === 'normal') {
      const pane: 'left' | 'full' = this.viewMode === 'compare' ? 'left' : 'full';
      const activeDiv = this.normalCells.find((c) => c.state === 'dividing');
      const damaged = this.normalCells.find((c) => c.state === 'damaged' || c.state === 'apoptosis');
      if (damaged) {
        _vecC.copy(damaged.position).add(new THREE.Vector3(0, 1.15, 0));
        const pr = this.projectPointToPanePercent(_vecC, this.normalCamera);
        results.push({
          id: 'norm-damaged',
          label: 'Loại bỏ tế bào tổn thương',
          detail: 'Không sửa chữa được → bị loại bỏ',
          x: pr.x,
          y: pr.y,
          pane,
          accent: 'amber',
          visible: pr.visible,
        });
      } else if (activeDiv) {
        _vecC.copy(activeDiv.position).add(new THREE.Vector3(0, 1.25, 0));
        const pr = this.projectPointToPanePercent(_vecC, this.normalCamera);
        results.push({
          id: 'norm-div',
          label: activeDiv.divisionProgress < 0.36 ? 'Điểm kiểm soát chu kỳ' : 'Phân chia có kiểm soát',
          detail: 'Tạo hai tế bào con khỏe mạnh',
          x: pr.x,
          y: pr.y,
          pane,
          accent: 'teal',
          visible: pr.visible,
        });
      } else if (this.normalCells.length >= NORMAL_TARGET_COUNT) {
        _vecC.set(0, 1.1, 0);
        const pr = this.projectPointToPanePercent(_vecC, this.normalCamera);
        results.push({
          id: 'norm-bal',
          label: 'Số lượng tế bào vừa đủ',
          detail: 'Dừng phân chia, giữ trật tự mô',
          x: pr.x,
          y: pr.y,
          pane,
          accent: 'teal',
          visible: pr.visible,
        });
      }
    }

    if (this.viewMode === 'compare' || this.viewMode === 'uncontrolled') {
      const pane: 'right' | 'full' = this.viewMode === 'compare' ? 'right' : 'full';
      const count = this.uncontrolledCells.length;
      if (count >= 12) {
        _vecC.set(0, 2.35, 0);
        const pr = this.projectPointToPanePercent(_vecC, this.uncontrolledCamera);
        results.push({
          id: 'tumor-mass',
          label: 'Khối u (khối tế bào bất thường)',
          detail: 'Tăng sinh liên tục, xếp chồng mất trật tự',
          x: pr.x,
          y: pr.y,
          pane,
          accent: 'rose',
          visible: pr.visible,
        });
      } else if (count >= 2) {
        _vecC.set(0, 1.5, 0);
        const pr = this.projectPointToPanePercent(_vecC, this.uncontrolledCamera);
        results.push({
          id: 'tumor-grow',
          label: `Tăng sinh liên tục (${count} tế bào)`,
          detail: 'Bỏ qua cơ chế kiểm soát phân chia',
          x: pr.x,
          y: pr.y,
          pane,
          accent: 'rose',
          visible: pr.visible,
        });
      }
    }

    return results;
  }

  private getCurrentSingleStageIndex(): number {
    const p = this.singleProgress;
    if (p < 0.2) return 0;
    if (p < 0.35) return 1;
    if (p < 0.55) return 2;
    if (p < 0.72) return 3;
    if (p < 0.88) return 4;
    return 5;
  }

  private emitSnapshot(force: boolean = false): void {
    const now = performance.now();
    if (!force && now - this.lastUiEmitTime < 110) return;
    this.lastUiEmitTime = now;

    this.callbacks.onSnapshot({
      elapsedTime: this.elapsedSimTime,
      normalCount: this.normalCells.filter((c) => c.state !== 'apoptosis').length,
      normalTarget: NORMAL_TARGET_COUNT,
      normalRemovedCount: this.normalRemovedCount,
      normalDivisions: this.normalDivisions,
      normalStatusText: this.normalStatusText,
      normalCheckpointState: this.normalCheckpointState,
      uncontrolledCount: this.uncontrolledCells.length,
      uncontrolledGeneration: this.uncontrolledGeneration,
      uncontrolledStatusText: this.uncontrolledStatusText,
      tumorFormed: this.uncontrolledCells.length >= 12,
      singleStageIndex: this.getCurrentSingleStageIndex(),
      singleProgress: this.singleProgress,
      annotations: this.computeAnnotations(),
    });
  }

  private renderViewports(): void {
    const width = this.container.clientWidth;
    const height = this.container.clientHeight;
    if (width <= 0 || height <= 0) return;

    if (this.viewMode === 'compare') {
      const halfW = Math.floor(width / 2);

      // Left viewport: Normal controlled cell division
      this.normalControls.update();
      this.renderer.setViewport(0, 0, halfW, height);
      this.renderer.setScissor(0, 0, halfW, height);
      this.renderer.render(this.normalScene, this.normalCamera);

      // Right viewport: Uncontrolled proliferation & tumor formation
      this.uncontrolledControls.update();
      this.renderer.setViewport(halfW, 0, width - halfW, height);
      this.renderer.setScissor(halfW, 0, width - halfW, height);
      this.renderer.render(this.uncontrolledScene, this.uncontrolledCamera);
    } else if (this.viewMode === 'normal') {
      this.normalControls.update();
      this.renderer.setViewport(0, 0, width, height);
      this.renderer.setScissor(0, 0, width, height);
      this.renderer.render(this.normalScene, this.normalCamera);
    } else if (this.viewMode === 'uncontrolled') {
      this.uncontrolledControls.update();
      this.renderer.setViewport(0, 0, width, height);
      this.renderer.setScissor(0, 0, width, height);
      this.renderer.render(this.uncontrolledScene, this.uncontrolledCamera);
    } else {
      this.singleControls.update();
      this.renderer.setViewport(0, 0, width, height);
      this.renderer.setScissor(0, 0, width, height);
      this.renderer.render(this.singleScene, this.singleCamera);
    }
  }

  private loop = (): void => {
    if (this.disposed) return;

    const now = performance.now();
    const rawDt = Math.min((now - this.lastFrameTimestamp) / 1000, 0.08);
    this.lastFrameTimestamp = now;

    this.visualTime += rawDt;
    const simDt = this.status === 'running' ? rawDt * this.speed : 0;

    if (this.status === 'running' && (this.viewMode === 'compare' || this.viewMode === 'normal' || this.viewMode === 'uncontrolled')) {
      this.elapsedSimTime += simDt;
    }

    this.updateNormalTissue(simDt);
    this.updateUncontrolledTumor(simDt);
    this.updateSingleCellScene(this.viewMode === 'division-stages' ? simDt : rawDt);

    // Emit chart sample every 0.8 simulated seconds
    if (
      this.status === 'running' &&
      this.elapsedSimTime - this.lastChartSampleTime >= 0.75
    ) {
      this.lastChartSampleTime = this.elapsedSimTime;
      this.callbacks.onChartSample({
        time: Number(this.elapsedSimTime.toFixed(1)),
        normalCount: this.normalCells.filter((c) => c.state !== 'apoptosis').length,
        uncontrolledCount: this.uncontrolledCells.length,
      });
    }

    this.renderViewports();
    this.emitSnapshot(false);

    scheduleNextFrame(this.renderer, this.loop, (id) => {
      this.timerId = id;
    });
  };

  public dispose(): void {
    this.disposed = true;
    window.cancelAnimationFrame(this.timerId);
    window.clearTimeout(this.timerId);
    this.resizeObserver.disconnect();

    this.normalCells.forEach((c) => c.rig.dispose());
    this.uncontrolledCells.forEach((c) => c.rig.dispose());
    this.singleMainRig.dispose();
    this.singleDaughterLeft.dispose();
    this.singleDaughterRight.dispose();
    this.tumorHaloMesh.geometry.dispose();
    (this.tumorHaloMesh.material as THREE.Material).dispose();

    this.normalControls.dispose();
    this.uncontrolledControls.dispose();
    this.singleControls.dispose();
    this.envMap.dispose();
    this.renderer.dispose();

    if (this.renderer.domElement.parentNode) {
      this.renderer.domElement.parentNode.removeChild(this.renderer.domElement);
    }
  }
}
