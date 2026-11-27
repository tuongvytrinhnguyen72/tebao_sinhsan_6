import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {
  Box,
  Layers,
  Minimize2,
  RotateCcw,
  Scissors,
  Sprout,
  Tag,
  X,
} from 'lucide-react';
import { createSpecializedCell3D } from '../three/cellFactory';
import {
  createDetailedPlantCell3D,
  createPlantMeristemTissue3D,
  PLANT_ORGANELLES,
  type PlantCellRig,
  type PlantOrganelleId,
} from '../three/plantCellBuilder';
import {
  createLabStageDisc,
  createStudioEnvironment,
  createStudioRenderer,
  isSoftwareGl,
  scheduleNextFrame,
  setupMicroscopyLighting,
} from '../three/webglUtils';
import {
  SPECIALIZED_CELLS_DATA,
  type SpecializedCellType,
} from '../types/simulation';

type PlantSubMode = 'anatomy' | 'meristem';
type PlantCameraPreset = 'cutaway' | 'overview' | 'front' | 'top';

interface ProjectedLabel {
  id: PlantOrganelleId;
  name: string;
  accentHex: string;
  x: number; // % 0..100
  y: number; // % 0..100
  visible: boolean;
}

const ALL_ORGANELLE_IDS: PlantOrganelleId[] = [
  'cell-wall',
  'cell-membrane',
  'cytoplasm',
  'vacuole',
  'nucleus',
  'chloroplast',
  'mitochondrion',
  'er',
  'golgi',
  'ribosome',
];

const SHORT_ORGANELLE_LABELS: Record<PlantOrganelleId, string> = {
  'cell-wall': 'Thành tế bào',
  'cell-membrane': 'Màng sinh chất',
  cytoplasm: 'Tế bào chất',
  vacuole: 'Không bào trung tâm',
  nucleus: 'Nhân tế bào',
  chloroplast: 'Lục lạp',
  mitochondrion: 'Ti thể',
  er: 'Lưới nội chất',
  golgi: 'Bộ máy Golgi',
  ribosome: 'Ribosome',
};

const CAMERA_PRESETS: Record<
  PlantCameraPreset,
  { pos: [number, number, number]; target: [number, number, number] }
> = {
  cutaway: { pos: [0.15, 3.65, 4.45], target: [0, 0.1, 0] },
  overview: { pos: [2.85, 3.15, 4.15], target: [0, 0.05, 0] },
  front: { pos: [0, 1.35, 5.2], target: [0, 0.1, 0] },
  top: { pos: [0, 5.55, 0.65], target: [0, 0.1, 0] },
};

// Reusable math vectors outside render loop (zero per-frame GC)
const _worldAnchor = new THREE.Vector3();
const _proj = new THREE.Vector3();
const _raycaster = new THREE.Raycaster();
const _pointer = new THREE.Vector2();

export const SpecializedCellsSection: React.FC = () => {
  const [selectedType, setSelectedType] = useState<SpecializedCellType>('plant');
  const [plantSubMode, setPlantSubMode] = useState<PlantSubMode>('anatomy');
  const [isCutaway, setIsCutaway] = useState<boolean>(true);
  const [isExploded, setIsExploded] = useState<boolean>(false);
  const [showLabels, setShowLabels] = useState<boolean>(false);
  const [selectedOrganelle, setSelectedOrganelle] = useState<PlantOrganelleId | null>(null);
  const [projectedLabels, setProjectedLabels] = useState<ProjectedLabel[]>([]);
  const [selectedPinPos, setSelectedPinPos] = useState<{ x: number; y: number; visible: boolean } | null>(null);

  // Meristem tissue interactive speed & live readout
  const [meristemSpeed, setMeristemSpeed] = useState<number>(1.0);
  const [meristemReadout, setMeristemReadout] = useState<{ count: number; stage: string }>({
    count: 6,
    stage: 'Tế bào mô phân sinh chuẩn bị phân chia',
  });

  const hostRef = useRef<HTMLDivElement | null>(null);

  // Refs synced to imperative Three.js loop without tearing down WebGL canvas
  const selectedTypeRef = useRef<SpecializedCellType>(selectedType);
  const plantSubModeRef = useRef<PlantSubMode>(plantSubMode);
  const isCutawayRef = useRef<boolean>(isCutaway);
  const isExplodedRef = useRef<boolean>(isExploded);
  const showLabelsRef = useRef<boolean>(showLabels);
  const selectedOrganelleRef = useRef<PlantOrganelleId | null>(selectedOrganelle);
  const meristemSpeedRef = useRef<number>(meristemSpeed);

  selectedTypeRef.current = selectedType;
  plantSubModeRef.current = plantSubMode;
  isCutawayRef.current = isCutaway;
  isExplodedRef.current = isExploded;
  showLabelsRef.current = showLabels;
  selectedOrganelleRef.current = selectedOrganelle;
  meristemSpeedRef.current = meristemSpeed;

  const actionsRef = useRef<{
    syncScene: () => void;
    flyTo: (pos: THREE.Vector3, target: THREE.Vector3) => void;
    focusOrganelle: (id: PlantOrganelleId | null) => void;
    resetView: () => void;
  } | null>(null);

  useEffect(() => {
    const container = hostRef.current;
    if (!container) return;

    const renderer = createStudioRenderer();
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.appendChild(renderer.domElement);

    const envMap = createStudioEnvironment(renderer);
    const scene = new THREE.Scene();
    scene.environment = envMap;
    setupMicroscopyLighting(scene, 0x0d1626);
    const labStageDisc = createLabStageDisc(renderer, 7.2, 'rgba(56, 189, 248, 0.12)');
    scene.add(labStageDisc);

    // Subtle soft bounce fill light so colors stay rich and legible against dark background
    const plantStudioBounce = new THREE.HemisphereLight(0xf8fafc, 0x0f172a, 0.45);
    scene.add(plantStudioBounce);

    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 80);
    camera.position.set(...CAMERA_PRESETS.cutaway.pos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.065;
    controls.minDistance = 1.65;
    controls.maxDistance = 13.5;
    controls.target.set(...CAMERA_PRESETS.cutaway.target);

    // Smooth camera transition targets (cleared immediately on user drag)
    let camAnimActive = false;
    const camGoalPos = new THREE.Vector3(...CAMERA_PRESETS.cutaway.pos);
    const camGoalTarget = new THREE.Vector3(...CAMERA_PRESETS.cutaway.target);

    const onControlStart = () => {
      camAnimActive = false;
    };
    controls.addEventListener('start', onControlStart);

    // Active scene model handles
    let plantRig: PlantCellRig | null = null;
    let meristemRig: ReturnType<typeof createPlantMeristemTissue3D> | null = null;
    let otherCellRig: ReturnType<typeof createSpecializedCell3D> | null = null;

    const clearModels = () => {
      if (plantRig) {
        scene.remove(plantRig.root);
        plantRig.dispose();
        plantRig = null;
      }
      if (meristemRig) {
        scene.remove(meristemRig.group);
        meristemRig.dispose();
        meristemRig = null;
      }
      if (otherCellRig) {
        scene.remove(otherCellRig.group);
        otherCellRig.dispose();
        otherCellRig = null;
      }
    };

    const flyTo = (pos: THREE.Vector3, target: THREE.Vector3) => {
      camGoalPos.copy(pos);
      camGoalTarget.copy(target);
      camAnimActive = true;
    };

    const syncScene = () => {
      clearModels();
      const type = selectedTypeRef.current;

      if (type === 'plant') {
        if (plantSubModeRef.current === 'anatomy') {
          // Deep obsidian-black background so vivid textbook plant cell colors stand out cleanly
          scene.background = new THREE.Color(0x070b14);
          scene.fog = new THREE.FogExp2(0x070b14, 0.016);
          labStageDisc.visible = true;
          plantStudioBounce.visible = true;

          plantRig = createDetailedPlantCell3D();
          plantRig.setCutaway(isCutawayRef.current);
          plantRig.setExploded(isExplodedRef.current);
          plantRig.setSelectedOrganelle(selectedOrganelleRef.current);
          scene.add(plantRig.root);
          flyTo(
            new THREE.Vector3(...CAMERA_PRESETS.cutaway.pos),
            new THREE.Vector3(...CAMERA_PRESETS.cutaway.target)
          );
        } else {
          scene.background = new THREE.Color(0x070b14);
          scene.fog = new THREE.FogExp2(0x070b14, 0.02);
          labStageDisc.visible = true;
          plantStudioBounce.visible = false;

          meristemRig = createPlantMeristemTissue3D();
          scene.add(meristemRig.group);
          flyTo(new THREE.Vector3(0.4, 1.5, 5.15), new THREE.Vector3(0, 0.05, 0));
        }
      } else {
        scene.background = new THREE.Color(0x070b14);
        scene.fog = new THREE.FogExp2(0x070b14, 0.02);
        labStageDisc.visible = true;
        plantStudioBounce.visible = false;

        otherCellRig = createSpecializedCell3D(type);
        scene.add(otherCellRig.group);
        flyTo(
          new THREE.Vector3(0, 1.25, type === 'neuron' ? 5.6 : 4.7),
          new THREE.Vector3(0, 0, 0)
        );
      }
    };

    const focusOrganelle = (id: PlantOrganelleId | null) => {
      if (!plantRig) return;
      plantRig.setSelectedOrganelle(id);
      if (id) {
        const focus = plantRig.getFocusCameraTarget(id);
        if (focus) {
          flyTo(focus.pos, focus.target);
        }
      }
    };

    const resetView = () => {
      if (selectedTypeRef.current === 'plant') {
        if (plantSubModeRef.current === 'anatomy') {
          const preset = isCutawayRef.current ? CAMERA_PRESETS.cutaway : CAMERA_PRESETS.overview;
          flyTo(new THREE.Vector3(...preset.pos), new THREE.Vector3(...preset.target));
        } else {
          flyTo(new THREE.Vector3(0.4, 1.5, 5.15), new THREE.Vector3(0, 0.05, 0));
        }
      } else {
        flyTo(
          new THREE.Vector3(0, 1.25, selectedTypeRef.current === 'neuron' ? 5.6 : 4.7),
          new THREE.Vector3(0, 0, 0)
        );
      }
    };

    actionsRef.current = { syncScene, flyTo, focusOrganelle, resetView };
    syncScene();

    // Pointer click raycasting for interactive 3D plant organelle selection (distinguishes click vs orbit drag)
    let pointerDownX = 0;
    let pointerDownY = 0;

    const onPointerDown = (e: PointerEvent) => {
      pointerDownX = e.clientX;
      pointerDownY = e.clientY;
    };

    const onPointerUp = (e: PointerEvent) => {
      if (selectedTypeRef.current !== 'plant' || plantSubModeRef.current !== 'anatomy' || !plantRig) {
        return;
      }
      const distSq = (e.clientX - pointerDownX) ** 2 + (e.clientY - pointerDownY) ** 2;
      if (distSq > 36) return; // User dragged to orbit camera, do not treat as click

      const rect = renderer.domElement.getBoundingClientRect();
      _pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      _raycaster.setFromCamera(_pointer, camera);
      const hits = _raycaster.intersectObjects(plantRig.pickableMeshes, false);

      // Prefer specific internal organelles over semi-transparent cytoplasm/wall if overlapping
      let picked: PlantOrganelleId | null = null;
      if (hits.length > 0) {
        const preferred = hits.find((h) => {
          const id = h.object.userData.organelleId as PlantOrganelleId | undefined;
          return id && id !== 'cytoplasm' && id !== 'cell-wall';
        });
        const chosen = preferred || hits[0];
        picked = (chosen.object.userData.organelleId as PlantOrganelleId) || null;
      }

      if (picked) {
        setSelectedOrganelle(picked);
        focusOrganelle(picked);
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    const resize = () => {
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    let disposed = false;
    let timerId = 0;
    let lastTs = performance.now();
    const startTs = lastTs;
    let lastUiSync = 0;

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min((now - lastTs) / 1000, 0.08);
      lastTs = now;
      const elapsed = (now - startTs) / 1000;

      if (camAnimActive) {
        const lambda = 6.2;
        camera.position.x = THREE.MathUtils.damp(camera.position.x, camGoalPos.x, lambda, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, camGoalPos.y, lambda, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, camGoalPos.z, lambda, dt);
        controls.target.x = THREE.MathUtils.damp(controls.target.x, camGoalTarget.x, lambda, dt);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, camGoalTarget.y, lambda, dt);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, camGoalTarget.z, lambda, dt);

        if (
          camera.position.distanceToSquared(camGoalPos) < 0.0008 &&
          controls.target.distanceToSquared(camGoalTarget) < 0.0008
        ) {
          camAnimActive = false;
        }
      }

      if (plantRig) {
        plantRig.setCutaway(isCutawayRef.current);
        plantRig.setExploded(isExplodedRef.current);
        plantRig.update(dt, elapsed);
      } else if (meristemRig) {
        meristemRig.update(dt, elapsed, meristemSpeedRef.current);
      } else if (otherCellRig) {
        otherCellRig.update(elapsed);
      }

      controls.update();
      renderer.render(scene, camera);

      // Throttle projected DOM labels & meristem telemetry (~14Hz) to avoid React churn
      if (now - lastUiSync > 70) {
        lastUiSync = now;

        if (plantRig && selectedTypeRef.current === 'plant' && plantSubModeRef.current === 'anatomy') {
          const selId = selectedOrganelleRef.current;
          if (selId) {
            plantRig.getWorldAnchor(selId, _worldAnchor);
            _proj.copy(_worldAnchor).project(camera);
            const x = (_proj.x * 0.5 + 0.5) * 100;
            const y = (-_proj.y * 0.5 + 0.5) * 100;
            const visible = _proj.z >= -1 && _proj.z <= 1 && x > 2 && x < 98 && y > 4 && y < 96;
            setSelectedPinPos({ x, y, visible });
          } else {
            setSelectedPinPos(null);
          }

          if (showLabelsRef.current) {
            const nextLabels: ProjectedLabel[] = ALL_ORGANELLE_IDS.map((id) => {
              plantRig!.getWorldAnchor(id, _worldAnchor);
              _proj.copy(_worldAnchor).project(camera);
              const x = (_proj.x * 0.5 + 0.5) * 100;
              const y = (-_proj.y * 0.5 + 0.5) * 100;
              const visible = _proj.z >= -1 && _proj.z <= 1 && x > 5 && x < 95 && y > 8 && y < 92;
              return {
                id,
                name: SHORT_ORGANELLE_LABELS[id],
                accentHex: PLANT_ORGANELLES[id].accentHex,
                x,
                y,
                visible,
              };
            });
            setProjectedLabels(nextLabels);
          }
        } else if (meristemRig && selectedTypeRef.current === 'plant' && plantSubModeRef.current === 'meristem') {
          setMeristemReadout({
            count: meristemRig.getCellCount(),
            stage: meristemRig.getStageLabel(),
          });
        }
      }

      scheduleNextFrame(renderer, tick, (id) => {
        timerId = id;
      });
    };
    tick();

    return () => {
      disposed = true;
      actionsRef.current = null;
      window.cancelAnimationFrame(timerId);
      window.clearTimeout(timerId);
      ro.disconnect();
      controls.removeEventListener('start', onControlStart);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      clearModels();
      controls.dispose();
      envMap.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode) {
        renderer.domElement.parentNode.removeChild(renderer.domElement);
      }
    };
  }, []);

  const handleSelectCellType = useCallback((type: SpecializedCellType) => {
    setSelectedType(type);
    selectedTypeRef.current = type;
    if (type !== 'plant') {
      setSelectedOrganelle(null);
      selectedOrganelleRef.current = null;
      setSelectedPinPos(null);
    }
    actionsRef.current?.syncScene();
  }, []);

  const handleSwitchPlantSubMode = useCallback((mode: PlantSubMode) => {
    setPlantSubMode(mode);
    plantSubModeRef.current = mode;
    setSelectedOrganelle(null);
    selectedOrganelleRef.current = null;
    setSelectedPinPos(null);
    actionsRef.current?.syncScene();
  }, []);

  const handleCameraPreset = useCallback((preset: PlantCameraPreset) => {
    if (preset === 'overview') {
      setIsCutaway(false);
      isCutawayRef.current = false;
      setIsExploded(false);
      isExplodedRef.current = false;
    } else if (preset === 'cutaway') {
      setIsCutaway(true);
      isCutawayRef.current = true;
    }
    const cfg = CAMERA_PRESETS[preset];
    actionsRef.current?.flyTo(new THREE.Vector3(...cfg.pos), new THREE.Vector3(...cfg.target));
  }, []);

  const handleToggleExploded = useCallback(() => {
    setIsExploded((prev) => {
      const next = !prev;
      isExplodedRef.current = next;
      if (next) {
        setIsCutaway(true);
        isCutawayRef.current = true;
        actionsRef.current?.flyTo(new THREE.Vector3(2.8, 3.7, 5.15), new THREE.Vector3(0, 0.25, 0));
      } else {
        actionsRef.current?.flyTo(
          new THREE.Vector3(...CAMERA_PRESETS.cutaway.pos),
          new THREE.Vector3(...CAMERA_PRESETS.cutaway.target)
        );
      }
      return next;
    });
  }, []);

  const handlePickOrganelle = useCallback((id: PlantOrganelleId | null) => {
    setSelectedOrganelle(id);
    selectedOrganelleRef.current = id;
    if (id) {
      setIsCutaway(true);
      isCutawayRef.current = true;
    }
    actionsRef.current?.focusOrganelle(id);
    if (!id) {
      setSelectedPinPos(null);
    }
  }, []);

  const handleResetCamera = useCallback(() => {
    setSelectedOrganelle(null);
    selectedOrganelleRef.current = null;
    setSelectedPinPos(null);
    actionsRef.current?.focusOrganelle(null);
    actionsRef.current?.resetView();
  }, []);

  const activeInfo =
    SPECIALIZED_CELLS_DATA.find((item) => item.id === selectedType) ||
    SPECIALIZED_CELLS_DATA[0];

  const activeOrganelleMeta = selectedOrganelle ? PLANT_ORGANELLES[selectedOrganelle] : null;
  const isPlantAnatomy = selectedType === 'plant' && plantSubMode === 'anatomy';
  const isPlantMeristem = selectedType === 'plant' && plantSubMode === 'meristem';

  return (
    <section
      id="cac-loai-te-bao"
      className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl">
          <h2 className="text-lg font-bold tracking-tight text-slate-900 sm:text-xl">
            Không phải tất cả tế bào đều có khả năng sinh sản
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-slate-600">
            Khả năng phân chia phụ thuộc vào mức độ biệt hóa và chức năng sinh học của từng loại tế bào trong cơ thể sinh vật. Chọn từng mô hình 3D bên dưới để xoay, phóng to và tìm hiểu cấu tạo.
          </p>
        </div>

        {/* Interactive Cell Type Selector Tabs (Plant / Neuron / Red Blood Cell preserved) */}
        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
          {SPECIALIZED_CELLS_DATA.map((cell) => {
            const active = cell.id === selectedType;
            return (
              <button
                key={cell.id}
                type="button"
                onClick={() => handleSelectCellType(cell.id)}
                className={`h-9 rounded-md px-3.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {cell.title}
              </button>
            );
          })}
        </div>
      </div>

      {/* Balanced 2-column split with items-stretch (preserves right-hand textbook panel!) */}
      <div className="mt-5 grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
        {/* Left Column: Upgraded 3D Interactive Stage + Controls */}
        <div className="flex flex-col gap-3 lg:col-span-7">
          <div className="relative min-h-[410px] flex-1 overflow-hidden rounded-xl border border-slate-800 bg-[#0d1626] sm:min-h-[460px]">
            <div
              ref={hostRef}
              className="absolute inset-0 h-full w-full cursor-grab active:cursor-grabbing"
            />

            {/* Top-left static model title overlay */}
            <div className="pointer-events-none absolute top-3 left-3 z-20 rounded-md border border-slate-700/80 bg-[#0d1626]/92 px-3 py-1.5 text-xs font-semibold text-slate-100">
              {isPlantMeristem
                ? 'Mô hình 3D · Vùng mô phân sinh (đầu rễ / chồi)'
                : `Mô hình 3D · ${activeInfo.title}`}
            </div>

            {/* Interactive prompt hint for Plant Cell */}
            {isPlantAnatomy && !activeOrganelleMeta && (
              <div className="pointer-events-none absolute bottom-3 left-3 z-20 rounded-md border border-slate-700/75 bg-[#0d1626]/90 px-3 py-1.5 text-[11px] text-slate-200">
                Nhấn trực tiếp vào từng bào quan để phóng to &amp; xem cấu tạo, chức năng
              </div>
            )}

            {/* Meristem live readout overlay */}
            {isPlantMeristem && (
              <div className="pointer-events-none absolute right-3 bottom-3 left-3 z-20 rounded-lg border border-emerald-700/70 bg-[#0b1915]/92 px-3.5 py-2.5 text-xs text-emerald-100">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-emerald-300">{meristemReadout.stage}</span>
                  <span className="font-mono text-xs text-white tabular-nums">
                    Số tế bào quan sát: {meristemReadout.count}
                  </span>
                </div>
                <p className="mt-1 text-[11px] leading-relaxed text-slate-300">
                  Một số tế bào ở mô phân sinh như đầu rễ và chồi vẫn giữ khả năng phân chia, tạo tế bào mới giúp cây lớn lên.
                </p>
              </div>
            )}

            {/* 3D-Projected SVG Leader Line + Organelle Inspector Card when an organelle is clicked */}
            {isPlantAnatomy && activeOrganelleMeta && (
              <>
                {selectedPinPos?.visible && (
                  <svg
                    className="pointer-events-none absolute inset-0 z-20 h-full w-full"
                    viewBox="0 0 100 100"
                    preserveAspectRatio="none"
                  >
                    <line
                      x1={selectedPinPos.x}
                      y1={selectedPinPos.y}
                      x2={26}
                      y2={76}
                      stroke={activeOrganelleMeta.accentHex}
                      strokeWidth={0.45}
                      strokeDasharray="1.4 0.9"
                    />
                    <circle
                      cx={selectedPinPos.x}
                      cy={selectedPinPos.y}
                      r={1.15}
                      fill={activeOrganelleMeta.accentHex}
                      stroke="#ffffff"
                      strokeWidth={0.35}
                    />
                  </svg>
                )}

                <div className="absolute bottom-3 left-3 z-30 max-w-[310px] rounded-lg border border-slate-600/90 bg-[#0b1322]/95 p-3.5 text-slate-100 shadow-lg">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div
                        className="text-xs font-bold tracking-wide"
                        style={{ color: activeOrganelleMeta.accentHex }}
                      >
                        {activeOrganelleMeta.name}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handlePickOrganelle(null)}
                      aria-label="Đóng thông tin bào quan"
                      className="inline-flex h-6 w-6 items-center justify-center rounded text-slate-400 transition-colors hover:bg-slate-800 hover:text-white"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="mt-2 space-y-1.5 text-[11px] leading-relaxed text-slate-200">
                    <p>
                      <strong className="font-semibold text-white">Cấu tạo:</strong>{' '}
                      {activeOrganelleMeta.structure}
                    </p>
                    <p>
                      <strong className="font-semibold text-white">Chức năng:</strong>{' '}
                      {activeOrganelleMeta.functionText}
                    </p>
                  </div>
                </div>
              </>
            )}

            {/* All 3D Organelle Name Pins when "Hiển thị tên bào quan" is ON */}
            {isPlantAnatomy && showLabels && (
              <div className="pointer-events-none absolute inset-0 z-20">
                {projectedLabels.map((lbl) => {
                  if (!lbl.visible) return null;
                  const isCurrent = lbl.id === selectedOrganelle;
                  return (
                    <button
                      key={lbl.id}
                      type="button"
                      onClick={() => handlePickOrganelle(lbl.id)}
                      style={{ left: `${lbl.x}%`, top: `${lbl.y}%` }}
                      className={`pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 rounded border px-2 py-0.5 text-[10px] font-semibold shadow-md transition-transform hover:scale-105 whitespace-nowrap ${
                        isCurrent
                          ? 'border-white bg-slate-900 text-white'
                          : 'border-slate-600/80 bg-[#0b1322]/90 text-slate-100 hover:border-slate-400'
                      }`}
                    >
                      {lbl.name}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Interaction hint (bottom-right) */}
            {!isPlantMeristem && (
              <div className="pointer-events-none absolute right-3 bottom-3 z-20 hidden rounded-md border border-slate-700/70 bg-[#0d1626]/85 px-2.5 py-1 text-[11px] text-slate-300 sm:block">
                Kéo xoay 360° · Cuộn phóng to
              </div>
            )}
          </div>

          {/* Plant Cell Specialized Controls Dock (Zero Canvas Occlusion) */}
          {selectedType === 'plant' && (
            <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50/90 p-3">
              {/* Row 1: Camera Presets, Exploded Mode, Labels, Meristem Mode */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {isPlantAnatomy && (
                    <>
                      <button
                        type="button"
                        onClick={() => handleCameraPreset('overview')}
                        className={`inline-flex h-8 items-center gap-1 rounded-md border px-2.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                          !isCutaway && !isExploded
                            ? 'border-teal-700 bg-teal-700 text-white'
                            : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <Box className="h-3.5 w-3.5" />
                        <span>Toàn cảnh</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleCameraPreset('cutaway')}
                        className={`inline-flex h-8 items-center gap-1 rounded-md border px-2.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                          isCutaway && !isExploded
                            ? 'border-teal-700 bg-teal-700 text-white'
                            : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <Scissors className="h-3.5 w-3.5" />
                        <span>Mặt cắt</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleCameraPreset('front')}
                        className="inline-flex h-8 items-center rounded-md border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 whitespace-nowrap shrink-0"
                      >
                        Phía trước
                      </button>

                      <button
                        type="button"
                        onClick={() => handleCameraPreset('top')}
                        className="inline-flex h-8 items-center rounded-md border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 whitespace-nowrap shrink-0"
                      >
                        Phía trên
                      </button>

                      <button
                        type="button"
                        onClick={handleToggleExploded}
                        className={`inline-flex h-8 items-center gap-1 rounded-md border px-2.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                          isExploded
                            ? 'border-amber-600 bg-amber-600 text-white hover:bg-amber-700'
                            : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-100'
                        }`}
                      >
                        {isExploded ? (
                          <>
                            <Minimize2 className="h-3.5 w-3.5" />
                            <span>Lắp ráp lại</span>
                          </>
                        ) : (
                          <>
                            <Layers className="h-3.5 w-3.5" />
                            <span>Tách cấu trúc 3D</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => setShowLabels((v) => !v)}
                        aria-pressed={showLabels}
                        className={`inline-flex h-8 items-center gap-1 rounded-md border px-2.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                          showLabels
                            ? 'border-teal-600 bg-teal-50 text-teal-900'
                            : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <Tag className="h-3.5 w-3.5" />
                        <span>Hiển thị tên bào quan</span>
                      </button>
                    </>
                  )}

                  <button
                    type="button"
                    onClick={handleResetCamera}
                    className="inline-flex h-8 items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 whitespace-nowrap shrink-0"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Reset camera</span>
                  </button>
                </div>

                {/* Meristem Region Lesson Switch */}
                <button
                  type="button"
                  onClick={() =>
                    handleSwitchPlantSubMode(isPlantMeristem ? 'anatomy' : 'meristem')
                  }
                  className={`inline-flex h-8 items-center gap-1.5 rounded-md border px-3 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    isPlantMeristem
                      ? 'border-emerald-700 bg-emerald-700 text-white hover:bg-emerald-800'
                      : 'border-emerald-600 bg-emerald-50 text-emerald-900 hover:bg-emerald-100'
                  }`}
                >
                  <Sprout className="h-3.5 w-3.5" />
                  <span>
                    {isPlantMeristem
                      ? 'Quay lại tế bào trưởng thành'
                      : 'Quan sát vùng mô phân sinh'}
                  </span>
                </button>
              </div>

              {/* Row 2: Quick Organelle Selector (for anatomy mode) OR Speed Slider (for meristem mode) */}
              {isPlantAnatomy ? (
                <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-200/80 pt-2.5">
                  <span className="mr-1 text-[11px] font-medium text-slate-500">
                    Chọn nhanh bào quan:
                  </span>
                  {ALL_ORGANELLE_IDS.map((id) => {
                    const active = selectedOrganelle === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => handlePickOrganelle(active ? null : id)}
                        className={`h-7 rounded border px-2 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                          active
                            ? 'border-slate-900 bg-slate-900 text-white'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-slate-400 hover:text-slate-950'
                        }`}
                      >
                        {SHORT_ORGANELLE_LABELS[id]}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200/80 pt-2.5">
                  <span className="text-xs text-slate-600">
                    Quan sát quá trình phân chia tạo vách ngăn ở mô phân sinh đầu rễ và chồi.
                  </span>
                  <div className="flex items-center gap-2">
                    <label
                      htmlFor="meristem-speed-slider"
                      className="text-xs font-medium text-slate-700 whitespace-nowrap"
                    >
                      Tốc độ mô phỏng:
                    </label>
                    <input
                      id="meristem-speed-slider"
                      type="range"
                      min={0.25}
                      max={2.5}
                      step={0.25}
                      value={meristemSpeed}
                      onChange={(e) => setMeristemSpeed(parseFloat(e.target.value))}
                      className="bio-slider w-28"
                    />
                    <span className="w-10 text-right font-mono text-xs font-semibold text-slate-900 tabular-nums">
                      {meristemSpeed.toFixed(2)}×
                    </span>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Column: Preserved Textbook Scientific Description Panel */}
        <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-5 lg:col-span-5">
          <div>
            <div className="text-xs font-medium text-slate-500">
              Khả năng sinh sản ·{' '}
              <span
                className={
                  activeInfo.canDivide === 'partial'
                    ? 'font-semibold text-teal-800'
                    : 'font-semibold text-amber-800'
                }
              >
                {activeInfo.reproductionAbility}
              </span>
            </div>

            <h3 className="mt-2 text-lg font-bold text-slate-900">{activeInfo.title}</h3>

            <ul className="mt-3 space-y-2.5 text-sm leading-relaxed text-slate-700">
              {activeInfo.summaryPoints.map((pt, idx) => (
                <li key={idx} className="flex items-start gap-2.5">
                  <span
                    className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-500"
                    aria-hidden="true"
                  />
                  <span>{pt}</span>
                </li>
              ))}
            </ul>

            <div className="mt-5 border-t border-slate-200 pt-4">
              <div className="text-xs font-semibold text-slate-800">
                Đặc điểm cấu tạo quan sát được trên mô hình 3D
              </div>
              <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-slate-600">
                {activeInfo.structureHighlights.map((hl, idx) => (
                  <li key={idx}>• {hl}</li>
                ))}
              </ul>
            </div>

            {selectedType === 'plant' && activeOrganelleMeta && (
              <div className="mt-5 rounded-lg border border-slate-200 bg-white p-3.5">
                <div className="text-xs font-bold text-slate-900">
                  Đang quan sát: {activeOrganelleMeta.name}
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-700">
                  <strong className="font-semibold text-slate-900">Cấu tạo:</strong>{' '}
                  {activeOrganelleMeta.structure}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-slate-700">
                  <strong className="font-semibold text-slate-900">Chức năng:</strong>{' '}
                  {activeOrganelleMeta.functionText}
                </p>
              </div>
            )}
          </div>

          <p className="mt-5 border-t border-slate-200 pt-3.5 text-xs leading-relaxed text-slate-600">
            <strong className="font-semibold text-slate-800">Ghi nhớ SGK:</strong>{' '}
            {activeInfo.textbookNote}
          </p>
        </div>
      </div>
    </section>
  );
};
