import './style.css';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { EXHIBITS } from './data/exhibits.js';
import { buildExhibitionHall } from './hall/buildHall.js';
import { buildVitrine } from './hall/buildVitrine.js';

const canvas = document.getElementById('gallery-canvas');
const titleEl = document.getElementById('exhibit-title');
const metaEl = document.getElementById('exhibit-meta');
const descEl = document.getElementById('exhibit-desc');
const hintEl = document.getElementById('control-hint');
const trackEl = document.getElementById('vitrine-track');
const loadingCurtain = document.getElementById('loading-curtain');
const loadingLabel = document.getElementById('loading-label');

const btnModeInspect = document.getElementById('btn-mode-inspect');
const btnModeHall = document.getElementById('btn-mode-hall');
const btnToggleGlass = document.getElementById('btn-toggle-glass');
const btnToggleRotate = document.getElementById('btn-toggle-rotate');
const btnResetView = document.getElementById('btn-reset-view');
const btnAddGuide = document.getElementById('btn-add-guide');
const guideDialog = document.getElementById('guide-dialog');
const btnCloseGuide = document.getElementById('btn-close-guide');

// ---------------------------------------------------------------------------
// 1. Renderer, Tone Mapping & Gallery Atmosphere
// ---------------------------------------------------------------------------
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: 'high-performance',
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xdce2ea);
scene.fog = new THREE.Fog(0xdce2ea, 18, 46);

const pmrem = new THREE.PMREMGenerator(renderer);
const roomEnv = new RoomEnvironment();
scene.environment = pmrem.fromScene(roomEnv, 0.04).texture;
roomEnv.dispose();
pmrem.dispose();

// 宏大展厅天光与主方向日光（带柔和大面积阴影）
const hemiLight = new THREE.HemisphereLight(0xf6f8fc, 0x9aa4b4, 0.85);
scene.add(hemiLight);

const sunKey = new THREE.DirectionalLight(0xfff7e8, 1.55);
sunKey.position.set(6.5, 13.5, 8.5);
sunKey.castShadow = true;
sunKey.shadow.mapSize.set(2048, 2048);
sunKey.shadow.camera.near = 1;
sunKey.shadow.camera.far = 42;
sunKey.shadow.camera.left = -16;
sunKey.shadow.camera.right = 16;
sunKey.shadow.camera.top = 18;
sunKey.shadow.camera.bottom = -18;
sunKey.shadow.bias = -0.0005;
scene.add(sunKey);

const fillLight = new THREE.DirectionalLight(0xdfe8f7, 0.65);
fillLight.position.set(-8.0, 6.0, -5.0);
scene.add(fillLight);

// ---------------------------------------------------------------------------
// 2. Camera & 360-Degree Damped Orbit Controls
// ---------------------------------------------------------------------------
const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.08, 90);
camera.position.set(0.78, 1.54, 1.72);

const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.dampingFactor = 0.065;
controls.enablePan = true;
controls.minDistance = 0.72;
controls.maxDistance = 24.0;
controls.maxPolarAngle = Math.PI * 0.492;
controls.autoRotate = false;
controls.autoRotateSpeed = 0.85;

// ---------------------------------------------------------------------------
// 3. Build Architectural Exhibition Hall & All Glass Collector Vitrines
// ---------------------------------------------------------------------------
buildExhibitionHall(scene);

const vitrinesById = new Map();
const hitTargets = [];

for (const exhibit of EXHIBITS) {
  const vitrine = buildVitrine(exhibit);
  scene.add(vitrine.root);
  vitrinesById.set(exhibit.id, { exhibit, vitrine, modelRoot: null });
  hitTargets.push(vitrine.hitMesh);
}

// ---------------------------------------------------------------------------
// 4. Load Active GLB Exhibits Inside Their Transparent Collector Boxes
// ---------------------------------------------------------------------------
const gltfLoader = new GLTFLoader();
gltfLoader.setMeshoptDecoder(MeshoptDecoder);

function resolveAssetUrl(path) {
  if (!path || /^https?:\/\//i.test(path)) return path;
  const base = import.meta.env.BASE_URL || './';
  const cleanBase = base.endsWith('/') ? base : `${base}/`;
  const cleanPath = path.replace(/^\/+/, '');
  return `${cleanBase}${cleanPath}`;
}

async function loadAllActiveExhibits() {
  const activeEntries = [...vitrinesById.values()].filter((e) => e.exhibit.status === 'active' && e.exhibit.modelUrl);
  let loadedCount = 0;

  for (const entry of activeEntries) {
    const { exhibit, vitrine } = entry;
    try {
      const modelSrc = resolveAssetUrl(exhibit.modelUrl);
      const gltf = await gltfLoader.loadAsync(modelSrc, (ev) => {
        if (ev.total) {
          const pct = Math.min(99, Math.round((ev.loaded / ev.total) * 100));
          loadingLabel.textContent = `正在加载 ${exhibit.name} (${pct}%)…`;
        }
      });

      const model = gltf.scene;
      // 统一开启阴影与物理光泽增益
      model.traverse((child) => {
        if (child.isMesh) {
          child.castShadow = true;
          child.receiveShadow = true;
          if (child.material) {
            child.material.envMapIntensity = 0.92;
          }
        }
      });

      // 自动测量包围盒，等比缩放并精准居中放置在展柜垫台表面
      model.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(model);
      const size = box.getSize(new THREE.Vector3());
      const center = box.getCenter(new THREE.Vector3());

      const maxDim = Math.max(size.y, 1e-4);
      const scale = exhibit.targetHeight / maxDim;
      model.scale.setScalar(scale);

      // 缩放后重新定位使脚底紧贴 y=0，X/Z 居中于展柜正中，并绕中心做展示朝向偏转
      model.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);

      const wrapper = new THREE.Group();
      wrapper.rotation.y = exhibit.initialRotationY || 0;
      wrapper.add(model);
      vitrine.exhibitAnchor.add(wrapper);
      entry.modelRoot = wrapper;
    } catch (err) {
      console.error(`Failed loading exhibit ${exhibit.id}:`, err);
      descEl.textContent = `加载模型 ${exhibit.modelUrl} 时出现异常：${err.message || err}`;
    } finally {
      loadedCount += 1;
      if (loadedCount >= activeEntries.length) {
        loadingCurtain.classList.add('is-hidden');
      }
    }
  }

  if (activeEntries.length === 0) {
    loadingCurtain.classList.add('is-hidden');
  }
}

// ---------------------------------------------------------------------------
// 5. Smooth Camera Transitions (Inspect Vitrine 360° vs Hall Overview)
// ---------------------------------------------------------------------------
let activeExhibitId = EXHIBITS[0].id;
let viewMode = 'inspect'; // 'inspect' | 'hall'
let glassVisible = true;
let cameraAnim = null;

function animateCameraTo(targetPos, lookTarget, durationMs = 780) {
  cameraAnim = {
    startPos: camera.position.clone(),
    startTarget: controls.target.clone(),
    endPos: targetPos.clone(),
    endTarget: lookTarget.clone(),
    startTime: performance.now(),
    duration: durationMs,
  };
}

function focusExhibit(id, instant = false) {
  const entry = vitrinesById.get(id);
  if (!entry) return;
  activeExhibitId = id;
  viewMode = 'inspect';

  const { exhibit, vitrine } = entry;
  const target = vitrine.centerTarget.clone();
  // 首帧聚焦角度跟随展柜朝向（带柔和 3/4 透视），完整呈现在透明玻璃收藏盒中
  const rotY = exhibit.initialRotationY || 0;
  const camOffset = new THREE.Vector3(0.46, 0.26, 1.68).applyAxisAngle(new THREE.Vector3(0, 1, 0), rotY);
  const desiredCam = target.clone().add(camOffset);

  controls.minDistance = 0.72;
  controls.maxDistance = 12.0;

  if (instant) {
    camera.position.copy(desiredCam);
    controls.target.copy(target);
    controls.update();
  } else {
    animateCameraTo(desiredCam, target);
  }

  updateUI(exhibit);
}

function focusHallOverview() {
  viewMode = 'hall';
  const overviewTarget = new THREE.Vector3(0, 1.35, -9.2);
  // 处于两侧立柱(|x|=7.4)内侧的宏伟中庭走廊上方，视线完全无柱体遮挡，一览全部 7 座透明收藏柜
  const overviewPos = new THREE.Vector3(5.0, 5.2, 9.8);
  controls.minDistance = 2.0;
  controls.maxDistance = 28.0;
  animateCameraTo(overviewPos, overviewTarget, 920);
  updateModeButtons();
  hintEl.textContent = '展厅全景巡览中 · 拖拽可环视整座大厅，点击任意透明玻璃展柜可近距离检视';
}

function updateModeButtons() {
  btnModeInspect.classList.toggle('is-active', viewMode === 'inspect');
  btnModeHall.classList.toggle('is-active', viewMode === 'hall');
}

function updateUI(exhibit) {
  titleEl.textContent = exhibit.name;
  metaEl.textContent = `${exhibit.era} · ${exhibit.materialNote} · ${exhibit.slotNumber} 号展柜`;
  descEl.textContent = exhibit.description;
  hintEl.textContent =
    exhibit.status === 'active'
      ? '左键拖拽 360° 旋转完整模型 · 滚轮缩放检视细节 · 点击厅内其他玻璃展柜可切换展位'
      : '该透明收藏柜已就绪，可通过右上角「扩展示例」接入新的 .glb 展品模型';

  updateModeButtons();

  for (const btn of trackEl.querySelectorAll('.vitrine-slot-btn')) {
    btn.classList.toggle('is-active', btn.dataset.id === exhibit.id);
  }
}

// 构建底部展柜导航栏
function buildVitrineDock() {
  for (const exhibit of EXHIBITS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `vitrine-slot-btn ${exhibit.status === 'reserved' ? 'is-reserved' : ''}`;
    btn.dataset.id = exhibit.id;

    const num = document.createElement('span');
    num.className = 'slot-num';
    num.textContent = exhibit.status === 'active' ? `${exhibit.slotNumber} · 展陈中` : `${exhibit.slotNumber} · 预留`;

    const name = document.createElement('span');
    name.className = 'slot-name';
    name.textContent = exhibit.status === 'active'
      ? (exhibit.shortName || exhibit.name.split('·')[0].trim())
      : `待展柜 ${exhibit.slotNumber}`;

    btn.appendChild(num);
    btn.appendChild(name);
    btn.addEventListener('click', () => focusExhibit(exhibit.id));
    trackEl.appendChild(btn);
  }
}

// ---------------------------------------------------------------------------
// 6. Raycast Click-to-Select Glass Display Cases in Hall
// ---------------------------------------------------------------------------
const raycaster = new THREE.Raycaster();
const pointerDownPos = new THREE.Vector2();

canvas.addEventListener('pointerdown', (e) => {
  pointerDownPos.set(e.clientX, e.clientY);
  // 用户交互时立即取消平滑补间，避免抢鼠标控制权
  cameraAnim = null;
});

canvas.addEventListener('pointerup', (e) => {
  const moved = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
  if (moved > 5) return; // 拖动旋转不触发点击切换

  const rect = canvas.getBoundingClientRect();
  const ndc = new THREE.Vector2(
    ((e.clientX - rect.left) / rect.width) * 2 - 1,
    -((e.clientY - rect.top) / rect.height) * 2 + 1
  );
  raycaster.setFromCamera(ndc, camera);
  const hits = raycaster.intersectObjects(hitTargets, false);
  if (hits.length > 0) {
    const clickedId = hits[0].object.userData.exhibitId;
    if (clickedId && (clickedId !== activeExhibitId || viewMode === 'hall')) {
      focusExhibit(clickedId);
    }
  }
});

// ---------------------------------------------------------------------------
// 7. Toolbar Controls & Modal
// ---------------------------------------------------------------------------
btnModeInspect.addEventListener('click', () => focusExhibit(activeExhibitId));
btnModeHall.addEventListener('click', () => focusHallOverview());

btnToggleGlass.addEventListener('click', () => {
  glassVisible = !glassVisible;
  btnToggleGlass.classList.toggle('is-active', glassVisible);
  btnToggleGlass.setAttribute('aria-pressed', String(glassVisible));
  for (const { vitrine } of vitrinesById.values()) {
    vitrine.glassAssembly.visible = glassVisible;
  }
});

btnToggleRotate.addEventListener('click', () => {
  controls.autoRotate = !controls.autoRotate;
  btnToggleRotate.classList.toggle('is-active', controls.autoRotate);
  btnToggleRotate.setAttribute('aria-pressed', String(controls.autoRotate));
});

btnResetView.addEventListener('click', () => {
  if (viewMode === 'hall') {
    focusHallOverview();
  } else {
    focusExhibit(activeExhibitId);
  }
});

btnAddGuide.addEventListener('click', () => guideDialog.showModal());
btnCloseGuide.addEventListener('click', () => guideDialog.close());
guideDialog.addEventListener('click', (e) => {
  if (e.target === guideDialog) guideDialog.close();
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// ---------------------------------------------------------------------------
// 8. Boot & Render Loop
// ---------------------------------------------------------------------------
buildVitrineDock();
focusExhibit(EXHIBITS[0].id, true);
loadAllActiveExhibits();

function animate(now) {
  requestAnimationFrame(animate);

  if (cameraAnim) {
    const elapsed = now - cameraAnim.startTime;
    const rawT = Math.min(1, elapsed / cameraAnim.duration);
    // Cubic ease-out
    const t = 1 - Math.pow(1 - rawT, 3);
    camera.position.lerpVectors(cameraAnim.startPos, cameraAnim.endPos, t);
    controls.target.lerpVectors(cameraAnim.startTarget, cameraAnim.endTarget, t);
    if (rawT >= 1) {
      cameraAnim = null;
    }
  }

  controls.update();
  renderer.render(scene, camera);
}

requestAnimationFrame(animate);
