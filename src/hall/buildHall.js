import * as THREE from 'three';

/**
 * 构建宏伟现代美术馆级展厅建筑空间：
 * 24m 宽 × 42m 纵深 × 11.5m 挑高天窗采光中庭 + 两侧对称柱廊 + 后部半圆展亭墙面
 */
export function buildExhibitionHall(scene) {
  const hallGroup = new THREE.Group();
  hallGroup.name = 'ExhibitionHall';

  // 1. 细腻建筑磨石子/灰调石灰岩展厅地面（带微弱高级反射质感）
  const floorGeo = new THREE.PlaneGeometry(34, 52);
  const floorTex = createArchitecturalFloorTexture();
  const floorMat = new THREE.MeshStandardMaterial({
    map: floorTex,
    roughness: 0.34,
    metalness: 0.06,
    envMapIntensity: 0.85,
  });
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, -11);
  floor.receiveShadow = true;
  hallGroup.add(floor);

  // 地面中央主轴黄铜嵌边导引线（微凸出地面 2mm 避免 z-fighting）
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0xc5952e,
    roughness: 0.28,
    metalness: 0.85,
  });
  for (const xPos of [-2.2, 2.2]) {
    const stripGeo = new THREE.BoxGeometry(0.035, 0.004, 34);
    const strip = new THREE.Mesh(stripGeo, trimMat);
    strip.position.set(xPos, 0.002, -10.5);
    hallGroup.add(strip);
  }

  // 主展位环形底座垫台微台阶（首座 01 号皮卡丘主亭区）
  const daisGeo = new THREE.CylinderGeometry(2.05, 2.18, 0.05, 64);
  const daisMat = new THREE.MeshStandardMaterial({
    color: 0xc9cfd8,
    roughness: 0.42,
    metalness: 0.05,
  });
  const dais = new THREE.Mesh(daisGeo, daisMat);
  dais.position.set(0, 0.025, 0);
  dais.receiveShadow = true;
  hallGroup.add(dais);

  const daisRingGeo = new THREE.RingGeometry(2.02, 2.06, 64);
  const daisRing = new THREE.Mesh(daisRingGeo, trimMat);
  daisRing.rotation.x = -Math.PI / 2;
  daisRing.position.set(0, 0.052, 0);
  hallGroup.add(daisRing);

  // 2. 建筑壁柱、外墙与挑高天窗横梁（柱廊纵深跨越 z = +6m 至 z = -28m）
  const wallMat = new THREE.MeshStandardMaterial({
    color: 0xe6eaf0,
    roughness: 0.86,
    metalness: 0.02,
  });
  const pierMat = new THREE.MeshStandardMaterial({
    color: 0xd9dfe8,
    roughness: 0.72,
    metalness: 0.04,
  });
  const darkTrimMat = new THREE.MeshStandardMaterial({
    color: 0x222630,
    roughness: 0.45,
    metalness: 0.45,
  });

  // 左右外墙与后方压轴主墙
  const sideWallGeo = new THREE.BoxGeometry(0.6, 12.2, 52);
  for (const xSide of [-11.8, 11.8]) {
    const wall = new THREE.Mesh(sideWallGeo, wallMat);
    wall.position.set(xSide, 6.0, -11);
    wall.receiveShadow = true;
    hallGroup.add(wall);
  }

  const backWall = new THREE.Mesh(new THREE.BoxGeometry(24.5, 12.2, 0.8), wallMat);
  backWall.position.set(0, 6.0, -32);
  backWall.receiveShadow = true;
  hallGroup.add(backWall);

  // 入口身后远景封闭墙面，保证 360° 任意旋转始终身处宏大封闭展厅内
  const frontWall = new THREE.Mesh(new THREE.BoxGeometry(24.5, 12.2, 0.8), wallMat);
  frontWall.position.set(0, 6.0, 14);
  hallGroup.add(frontWall);

  // 对称大型方柱列 + 天花横梁
  const pierGeo = new THREE.BoxGeometry(0.95, 11.5, 0.95);
  const pierCapGeo = new THREE.BoxGeometry(1.12, 0.24, 1.12);
  const beamGeo = new THREE.BoxGeometry(16.0, 0.65, 0.65);

  for (let z = 6.5; z >= -26.5; z -= 5.5) {
    for (const xCol of [-7.4, 7.4]) {
      const pier = new THREE.Mesh(pierGeo, pierMat);
      pier.position.set(xCol, 5.75, z);
      pier.castShadow = true;
      pier.receiveShadow = true;
      hallGroup.add(pier);

      const base = new THREE.Mesh(pierCapGeo, darkTrimMat);
      base.position.set(xCol, 0.12, z);
      hallGroup.add(base);
    }

    const beam = new THREE.Mesh(beamGeo, pierMat);
    beam.position.set(0, 11.2, z);
    hallGroup.add(beam);
  }

  // 纵贯大厅的柔光天窗灯带（提供美术馆顶部自然漫射天光感）
  const skylightMat = new THREE.MeshBasicMaterial({ color: 0xf9fbff });
  for (const xSky of [-4.2, 4.2]) {
    const skyStrip = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 38), skylightMat);
    skyStrip.rotation.x = Math.PI / 2;
    skyStrip.position.set(xSky, 11.55, -10.5);
    hallGroup.add(skyStrip);
  }
  const centerSky = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 38), skylightMat);
  centerSky.rotation.x = Math.PI / 2;
  centerSky.position.set(0, 11.6, -10.5);
  hallGroup.add(centerSky);

  // 后墙暖色装饰建筑洗墙壁龛框
  const featureFrame = new THREE.Mesh(new THREE.BoxGeometry(7.2, 6.8, 0.18), darkTrimMat);
  featureFrame.position.set(0, 4.4, -31.55);
  hallGroup.add(featureFrame);

  const featureInner = new THREE.Mesh(
    new THREE.BoxGeometry(6.7, 6.3, 0.2),
    new THREE.MeshStandardMaterial({ color: 0xd0d6e0, roughness: 0.78 })
  );
  featureInner.position.set(0, 4.4, -31.50);
  hallGroup.add(featureInner);

  scene.add(hallGroup);
  return hallGroup;
}

function createArchitecturalFloorTexture() {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#cfd5df';
  ctx.fillRect(0, 0, size, size);

  // 微细水磨石质感颗粒
  for (let i = 0; i < 4200; i += 1) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 0.6 + Math.random() * 1.4;
    const v = Math.random() > 0.5 ? 'rgba(255,255,255,0.22)' : 'rgba(92,102,118,0.16)';
    ctx.fillStyle = v;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // 优雅石材拼缝线
  ctx.strokeStyle = 'rgba(72, 82, 98, 0.22)';
  ctx.lineWidth = 2;
  const step = size / 4;
  for (let i = 0; i <= 4; i += 1) {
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

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(10, 15);
  tex.anisotropy = 8;
  return tex;
}
