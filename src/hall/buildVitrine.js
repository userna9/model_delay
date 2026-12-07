import * as THREE from 'three';

/**
 * 构建美术馆级透明玻璃收藏盒 / 藏品展柜
 * - 下层为多层哑光黑曜石底座 + 拉丝黄铜饰条 + 内嵌丝绒展示托盘
 * - 上层为 4 面水晶级高透钢化玻璃罩 + 纤细金属角柱 + 顶部内置柔光灯条与专享射灯
 */
export function buildVitrine(exhibit) {
  const [w, caseH, d] = exhibit.caseSize;
  const plinthH = exhibit.plinthHeight;

  const root = new THREE.Group();
  root.name = `Vitrine_${exhibit.slotNumber}`;
  root.position.set(...exhibit.position);

  // 共享高精度材质
  const obsidianMat = new THREE.MeshStandardMaterial({
    color: 0x1a1e27,
    roughness: 0.44,
    metalness: 0.16,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xc9962b,
    roughness: 0.28,
    metalness: 0.86,
  });
  const deckMat = new THREE.MeshStandardMaterial({
    color: exhibit.status === 'active' ? 0x222631 : 0x292e3b,
    roughness: 0.86,
    metalness: 0.04,
  });

  // 1. 踢脚阴影收口底台
  const kickGeo = new THREE.BoxGeometry(w - 0.08, 0.08, d - 0.08);
  const kick = new THREE.Mesh(kickGeo, new THREE.MeshStandardMaterial({ color: 0x101319, roughness: 0.6 }));
  kick.position.y = 0.04;
  kick.castShadow = true;
  kick.receiveShadow = true;
  root.add(kick);

  // 2. 主石材立柱底座
  const bodyH = plinthH - 0.11;
  const plinthGeo = new THREE.BoxGeometry(w, bodyH, d);
  const plinth = new THREE.Mesh(plinthGeo, obsidianMat);
  plinth.position.y = 0.08 + bodyH * 0.5;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  root.add(plinth);

  // 拉丝黄铜腰线收边
  const brassCollarGeo = new THREE.BoxGeometry(w + 0.014, 0.022, d + 0.014);
  const brassCollar = new THREE.Mesh(brassCollarGeo, brassMat);
  brassCollar.position.y = plinthH - 0.025;
  root.add(brassCollar);

  // 展示垫台（模型站立基准面 y = deckTopY）
  const deckH = 0.032;
  const deckGeo = new THREE.BoxGeometry(w - 0.04, deckH, d - 0.04);
  const deck = new THREE.Mesh(deckGeo, deckMat);
  deck.position.y = plinthH + deckH * 0.5 - 0.012;
  deck.receiveShadow = true;
  root.add(deck);

  const deckTopY = plinthH + deckH - 0.012;

  // 中心微凸圆托盘
  const padGeo = new THREE.CylinderGeometry(Math.min(w, d) * 0.34, Math.min(w, d) * 0.36, 0.012, 48);
  const padMat = new THREE.MeshStandardMaterial({
    color: exhibit.status === 'active' ? 0x2c3240 : 0x252a35,
    roughness: 0.78,
    metalness: 0.08,
  });
  const pad = new THREE.Mesh(padGeo, padMat);
  pad.position.y = deckTopY + 0.006;
  pad.receiveShadow = true;
  root.add(pad);

  const surfaceY = deckTopY + 0.012;

  // 预留展位中心光学标线
  if (exhibit.status === 'reserved') {
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xd1a23f,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.22, 0.235, 48), ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = surfaceY + 0.002;
    root.add(ring);
  }

  // 前侧黄铜小铭牌
  const plaqueGeo = new THREE.BoxGeometry(0.32, 0.075, 0.014);
  const plaque = new THREE.Mesh(plaqueGeo, brassMat);
  plaque.position.set(0, plinthH - 0.14, d * 0.5 + 0.006);
  root.add(plaque);

  // 3. 透明收藏玻璃盒外罩（可整体切换显隐）
  const glassAssembly = new THREE.Group();
  glassAssembly.name = `GlassCase_${exhibit.slotNumber}`;

  const gw = w - 0.036;
  const gd = d - 0.036;
  const frameThick = 0.015;
  const canopyH = 0.048;

  // 顶部金属灯箱盖框
  const canopyGeo = new THREE.BoxGeometry(gw + 0.01, canopyH, gd + 0.01);
  const canopy = new THREE.Mesh(canopyGeo, obsidianMat);
  canopy.position.y = deckTopY + caseH + canopyH * 0.5;
  canopy.castShadow = true;
  glassAssembly.add(canopy);

  // 顶部灯箱黄铜外圈装饰条
  const topTrim = new THREE.Mesh(new THREE.BoxGeometry(gw + 0.02, 0.012, gd + 0.02), brassMat);
  topTrim.position.y = deckTopY + caseH + 0.006;
  glassAssembly.add(topTrim);

  // 顶盖内嵌环形暖白光灯板
  const ledGeo = new THREE.PlaneGeometry(gw * 0.72, gd * 0.72);
  const ledMat = new THREE.MeshBasicMaterial({
    color: 0xfff9ee,
    side: THREE.DoubleSide,
  });
  const ledPanel = new THREE.Mesh(ledGeo, ledMat);
  ledPanel.rotation.x = Math.PI / 2;
  ledPanel.position.y = deckTopY + caseH - 0.002;
  glassAssembly.add(ledPanel);

  // 底部与顶部四根纤细金属包边角柱
  const cornerPostGeo = new THREE.BoxGeometry(frameThick, caseH, frameThick);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const post = new THREE.Mesh(cornerPostGeo, obsidianMat);
      post.position.set(sx * (gw * 0.5 - frameThick * 0.3), deckTopY + caseH * 0.5, sz * (gd * 0.5 - frameThick * 0.3));
      glassAssembly.add(post);
    }
  }

  // 四面水晶级高透光学玻璃板（不糊掉内部绒毛法线，同时保留真实玻璃边缘高光与菲涅尔反射）
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xf4faff,
    transparent: true,
    opacity: 0.11,
    roughness: 0.04,
    metalness: 0.05,
    ior: 1.5,
    reflectivity: 0.9,
    clearcoat: 1.0,
    clearcoatRoughness: 0.025,
    envMapIntensity: 1.45,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const edgeLineMat = new THREE.LineBasicMaterial({
    color: 0xe6f2ff,
    transparent: true,
    opacity: 0.38,
  });

  // 创建透明玻璃框（上下保留极薄倒角高光边，四面使用独立平面以保证视角旋转反射自然）
  const paneSpecs = [
    { size: [gw - frameThick, caseH - 0.01], pos: [0, deckTopY + caseH * 0.5, gd * 0.5], rotY: 0 },
    { size: [gw - frameThick, caseH - 0.01], pos: [0, deckTopY + caseH * 0.5, -gd * 0.5], rotY: Math.PI },
    { size: [gd - frameThick, caseH - 0.01], pos: [gw * 0.5, deckTopY + caseH * 0.5, 0], rotY: Math.PI / 2 },
    { size: [gd - frameThick, caseH - 0.01], pos: [-gw * 0.5, deckTopY + caseH * 0.5, 0], rotY: -Math.PI / 2 },
  ];

  for (const spec of paneSpecs) {
    const pGeo = new THREE.PlaneGeometry(spec.size[0], spec.size[1]);
    const pane = new THREE.Mesh(pGeo, glassMat);
    pane.position.set(...spec.pos);
    pane.rotation.y = spec.rotY;
    pane.renderOrder = 10;
    glassAssembly.add(pane);

    const edges = new THREE.EdgesGeometry(pGeo);
    const line = new THREE.LineSegments(edges, edgeLineMat);
    line.position.copy(pane.position);
    line.rotation.copy(pane.rotation);
    glassAssembly.add(line);
  }

  root.add(glassAssembly);

  // 4. 展柜内部专属照明（主展柜使用真实聚光灯照亮藏品，预留位仅配轻柔轮廓点光源以保持高帧率）
  let vitrineLight = null;
  if (exhibit.status === 'active') {
    vitrineLight = new THREE.SpotLight(0xfff8eb, 7.5, 5.0, Math.PI / 3.4, 0.55, 1.2);
    vitrineLight.position.set(0.25, deckTopY + caseH - 0.06, 0.38);
    vitrineLight.target.position.set(0, surfaceY + 0.35, 0);
    vitrineLight.castShadow = true;
    vitrineLight.shadow.mapSize.set(1024, 1024);
    vitrineLight.shadow.bias = -0.0004;
    root.add(vitrineLight);
    root.add(vitrineLight.target);

    // 展柜背面与底部柔光补光，保证 360° 旋转看背面条纹和尾巴时依然明亮立体
    const rimLight = new THREE.PointLight(0xfff4dd, 2.2, 3.2, 1.6);
    rimLight.position.set(-0.32, surfaceY + 0.85, -0.45);
    root.add(rimLight);
  } else {
    const slotGlow = new THREE.PointLight(0xf6ecd6, 1.2, 2.6, 1.8);
    slotGlow.position.set(0, deckTopY + caseH - 0.14, 0);
    root.add(slotGlow);
  }

  // 5. 展品挂载容器（居中位于旋转垫台上方）
  const exhibitAnchor = new THREE.Group();
  exhibitAnchor.name = `ExhibitAnchor_${exhibit.slotNumber}`;
  exhibitAnchor.position.set(0, surfaceY, 0);
  root.add(exhibitAnchor);

  // 6. 透明射线拾取碰撞盒，便于点击展厅内任意玻璃柜直接切换相机过去
  const hitMesh = new THREE.Mesh(
    new THREE.BoxGeometry(w, plinthH + caseH, d),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitMesh.position.y = (plinthH + caseH) * 0.5;
  hitMesh.userData.exhibitId = exhibit.id;
  root.add(hitMesh);

  return {
    root,
    glassAssembly,
    exhibitAnchor,
    hitMesh,
    surfaceY,
    centerTarget: new THREE.Vector3(
      exhibit.position[0],
      surfaceY + (exhibit.targetHeight || 0.72) * 0.46,
      exhibit.position[2]
    ),
  };
}
