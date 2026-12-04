import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { ISLANDS, ANIMAL_COMPANIONS, OUTFIT_COLORS } from '../data/works.js';

// 六角座標常數（Pointy-top axial coordinates）
const HEX_RADIUS = 5.4;
const HEX_SPACING = 12.2;

function axialToWorld(q, r) {
  const wx = HEX_SPACING * (Math.sqrt(3) * (q + r / 2)) * 0.62;
  const wz = HEX_SPACING * (1.5 * r) * 0.62;
  return new THREE.Vector3(wx, 0, wz);
}

// 四段日夜光影預設（延續雲霧藍、暖沙米、奶霜白、岩灰療癒系）
const TIME_PRESETS = {
  dawn: {
    sky: 0xd9cfc5,
    fog: 0xd9cfc5,
    ocean: 0x8ea7ba,
    ambient: 0xf7e7d8,
    ambientInt: 0.72,
    sun: 0xf3c299,
    sunInt: 1.05,
    sunPos: [26, 16, -20],
    hemiSky: 0xf5e5d8,
    hemiGround: 0x8e847a,
    lampGlow: 0.55
  },
  day: {
    sky: 0x9eb9cd,
    fog: 0x9eb9cd,
    ocean: 0x7da1bc,
    ambient: 0xf5f1ea,
    ambientInt: 0.82,
    sun: 0xfff8ec,
    sunInt: 1.25,
    sunPos: [22, 34, 18],
    hemiSky: 0xdbe9f2,
    hemiGround: 0xb8a894,
    lampGlow: 0.08
  },
  sunset: {
    sky: 0xc9a992,
    fog: 0xc9a992,
    ocean: 0x6f859b,
    ambient: 0xefd3ba,
    ambientInt: 0.64,
    sun: 0xe89c6b,
    sunInt: 1.15,
    sunPos: [-28, 14, 18],
    hemiSky: 0xe6be9e,
    hemiGround: 0x6b6058,
    lampGlow: 0.85
  },
  night: {
    sky: 0x1e2a38,
    fog: 0x1e2a38,
    ocean: 0x1a2c3d,
    ambient: 0x5c7794,
    ambientInt: 0.45,
    sun: 0x9ebcd4,
    sunInt: 0.52,
    sunPos: [-16, 26, -22],
    hemiSky: 0x4b6885,
    hemiGround: 0x2a2623,
    lampGlow: 1.65
  }
};

export class IslandScene {
  constructor(stageEl, labelLayerEl, callbacks = {}) {
    this.stageEl = stageEl;
    this.labelLayerEl = labelLayerEl;
    this.callbacks = callbacks;

    this.clock = new THREE.Clock();
    this.islandGroups = new Map();
    this.islandCenters = new Map();
    this.islandMeshes = [];
    this.pinElements = new Map();
    this.glowMaterials = [];
    this.animatedProps = [];
    this.villagers = [];
    this.clouds = [];
    this.airships = [];
    this.bridgeGroup = new THREE.Group();
    this.villagerGroup = new THREE.Group();
    this.visitorAvatar = null;
    this.visitorTargetIsland = 'island-00';

    this.hoveredIslandId = null;
    this.activeIslandId = null;
    this.currentTime = 'day';
    this.showVillagers = true;
    this.showBridges = true;

    // Camera animation targets (dynamically framed to keep all 7 pins comfortably inside viewport)
    this.camAnim = null;
    this.defaultCamPos = this._computeOverviewCamPos();
    this.defaultTarget = new THREE.Vector3(0, 0.4, -2.2);

    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.pointerDownPos = { x: 0, y: 0 };

    this._initRenderer();
    this._initLighting();
    this._buildOcean();
    this._buildArchipelago();
    this._buildBridges();
    this._buildClouds();
    this._buildAirships();
    this._buildVillagers();
    this._bindEvents();

    this.setTimeOfDay('day', true);
    this._animate();
  }

  _computeOverviewCamPos() {
    const aspect = window.innerWidth / Math.max(window.innerHeight, 1);
    const scale = aspect < 1.0 ? 1.48 : (aspect < 1.35 ? 1.28 : 1.08);
    return new THREE.Vector3(0, 27 * scale, 31 * scale);
  }

  _initRenderer() {
    const w = window.innerWidth;
    const h = window.innerHeight;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(TIME_PRESETS.day.sky);
    this.scene.fog = new THREE.FogExp2(TIME_PRESETS.day.fog, 0.0115);

    this.camera = new THREE.PerspectiveCamera(40, w / h, 0.5, 220);
    this.camera.position.copy(this.defaultCamPos);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    this.stageEl.appendChild(this.renderer.domElement);

    this.labelRenderer = new CSS2DRenderer();
    this.labelRenderer.setSize(w, h);
    this.labelRenderer.domElement.style.position = 'absolute';
    this.labelRenderer.domElement.style.top = '0';
    this.labelRenderer.domElement.style.left = '0';
    this.labelRenderer.domElement.style.pointerEvents = 'none';
    this.labelLayerEl.appendChild(this.labelRenderer.domElement);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.065;
    this.controls.maxPolarAngle = Math.PI / 2.22;
    this.controls.minPolarAngle = 0.22;
    this.controls.minDistance = 11;
    this.controls.maxDistance = 58;
    this.controls.target.copy(this.defaultTarget);
  }

  _initLighting() {
    this.ambientLight = new THREE.AmbientLight(0xf5f1ea, 0.82);
    this.scene.add(this.ambientLight);

    this.hemiLight = new THREE.HemisphereLight(0xdbe9f2, 0xb8a894, 0.45);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff8ec, 1.25);
    this.sunLight.position.set(22, 34, 18);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.width = 2048;
    this.sunLight.shadow.mapSize.height = 2048;
    this.sunLight.shadow.camera.near = 5;
    this.sunLight.shadow.camera.far = 100;
    const d = 28;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.scene.add(this.sunLight);
  }

  _buildOcean() {
    const seaGeo = new THREE.PlaneGeometry(260, 260, 48, 48);
    seaGeo.rotateX(-Math.PI / 2);
    this.seaGeo = seaGeo;
    this.seaBaseY = new Float32Array(seaGeo.attributes.position.count);

    this.oceanMat = new THREE.MeshStandardMaterial({
      color: TIME_PRESETS.day.ocean,
      roughness: 0.42,
      metalness: 0.08,
      flatShading: true
    });
    const ocean = new THREE.Mesh(seaGeo, this.oceanMat);
    ocean.position.y = -1.15;
    ocean.receiveShadow = true;
    this.scene.add(ocean);

    // Subtle architectural grid lines floating gently on ocean (echoing the 44px graph paper motif)
    const grid = new THREE.GridHelper(180, 56, 0xf5f1ea, 0xf5f1ea);
    grid.position.y = -1.08;
    grid.material.opacity = 0.12;
    grid.material.transparent = true;
    this.scene.add(grid);
    this.oceanGrid = grid;
  }

  _createHexGeometry(radius, height) {
    const shape = new THREE.Shape();
    for (let i = 0; i < 6; i++) {
      const angle = (Math.PI / 3) * i - Math.PI / 6;
      const x = Math.cos(angle) * radius;
      const y = Math.sin(angle) * radius;
      if (i === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    }
    shape.closePath();

    const extrude = new THREE.ExtrudeGeometry(shape, {
      depth: height,
      bevelEnabled: true,
      bevelThickness: 0.16,
      bevelSize: 0.14,
      bevelSegments: 2
    });
    extrude.rotateX(-Math.PI / 2);
    return extrude;
  }

  _makeGlowMat(colorHex, initialIntensity = 0.2) {
    const mat = new THREE.MeshStandardMaterial({
      color: colorHex,
      emissive: colorHex,
      emissiveIntensity: initialIntensity,
      roughness: 0.35
    });
    this.glowMaterials.push(mat);
    return mat;
  }

  _buildArchipelago() {
    ISLANDS.forEach((island) => {
      const pos = axialToWorld(island.q, island.r);
      const group = new THREE.Group();
      group.position.set(pos.x, 0, pos.z);
      group.userData = { islandId: island.id, baseY: 0 };

      // 1. Stone underwater base
      const baseGeo = this._createHexGeometry(HEX_RADIUS * 0.92, 1.5);
      const baseMat = new THREE.MeshStandardMaterial({
        color: island.cliffColor,
        roughness: 0.85,
        flatShading: true
      });
      const baseMesh = new THREE.Mesh(baseGeo, baseMat);
      baseMesh.position.y = -1.45;
      baseMesh.receiveShadow = true;
      baseMesh.castShadow = true;
      baseMesh.userData.islandId = island.id;
      group.add(baseMesh);

      // 2. Rim / beach trim
      const rimGeo = this._createHexGeometry(HEX_RADIUS, 0.42 + island.elevation);
      const rimMat = new THREE.MeshStandardMaterial({
        color: island.rimColor,
        roughness: 0.72,
        flatShading: true
      });
      const rimMesh = new THREE.Mesh(rimGeo, rimMat);
      rimMesh.position.y = -0.18;
      rimMesh.receiveShadow = true;
      rimMesh.castShadow = true;
      rimMesh.userData.islandId = island.id;
      group.add(rimMesh);

      // 3. Top plaza surface
      const topY = 0.42 + island.elevation;
      const topGeo = this._createHexGeometry(HEX_RADIUS * 0.89, 0.14);
      const topMat = new THREE.MeshStandardMaterial({
        color: island.topColor,
        roughness: 0.78,
        flatShading: true
      });
      const topMesh = new THREE.Mesh(topGeo, topMat);
      topMesh.position.y = topY - 0.05;
      topMesh.receiveShadow = true;
      topMesh.userData.islandId = island.id;
      group.add(topMesh);

      this.islandMeshes.push(baseMesh, rimMesh, topMesh);

      // 4. Delicate glass fence posts & tiny streetlamps around perimeter
      this._addPerimeterDetails(group, topY + 0.25, island);

      // 5. Themed 3D Landmark
      this._addLandmark(group, island.landmark, topY + 0.25);

      // 6. Stylized low-poly trees / foliage
      this._addFoliage(group, topY + 0.25, island);

      // 7. Floating interactive CSS2D pill label
      const pin = document.createElement('button');
      pin.className = 'island-pin';
      pin.type = 'button';
      pin.dataset.islandId = island.id;

      const codeSpan = document.createElement('span');
      codeSpan.className = 'pin-code';
      codeSpan.style.background = island.badgeColor;
      codeSpan.textContent = island.code;

      const nameSpan = document.createElement('span');
      nameSpan.textContent = island.name;

      pin.appendChild(codeSpan);
      pin.appendChild(nameSpan);

      const selfWorkCount = (island.works || []).filter(w => !w.isPortalLink).length;
      if (!island.isHub && selfWorkCount > 0) {
        const countSpan = document.createElement('span');
        countSpan.className = 'pin-count';
        countSpan.textContent = selfWorkCount + '件';
        pin.appendChild(countSpan);
      }

      pin.addEventListener('click', (e) => {
        e.stopPropagation();
        if (this.callbacks.onSelectIsland) {
          this.callbacks.onSelectIsland(island.id);
        }
      });

      const labelObj = new CSS2DObject(pin);
      labelObj.position.set(0, topY + 3.4, 0);
      group.add(labelObj);

      this.pinElements.set(island.id, pin);
      this.islandGroups.set(island.id, group);
      this.islandCenters.set(island.id, new THREE.Vector3(pos.x, topY + 0.25, pos.z));
      this.scene.add(group);
    });
  }

  _addPerimeterDetails(group, y, island) {
    const postMat = new THREE.MeshStandardMaterial({ color: 0xf5f1ea, roughness: 0.5 });
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0xcfe0ec,
      transparent: true,
      opacity: 0.35,
      roughness: 0.2
    });
    const lampMat = this._makeGlowMat(0xf5ca7b, 0.15);

    const r = HEX_RADIUS * 0.86;
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI / 3) * i - Math.PI / 6;
      const px = Math.cos(a) * r;
      const pz = Math.sin(a) * r;

      // Corner lamp post on every other corner
      if (i % 2 === 0) {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.95, 6), postMat);
        pole.position.set(px, y + 0.48, pz);
        pole.castShadow = true;
        group.add(pole);

        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), lampMat);
        bulb.position.set(px, y + 1.0, pz);
        group.add(bulb);
      } else {
        // Subtle low glass corner bollard
        const bollard = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.35, 0.16), glassMat);
        bollard.position.set(px, y + 0.18, pz);
        group.add(bollard);
      }
    }
  }

  _addTree(group, x, y, z, scale = 1, crownColor = 0x7da09b) {
    const tGroup = new THREE.Group();
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.1 * scale, 0.16 * scale, 0.75 * scale, 6),
      new THREE.MeshStandardMaterial({ color: 0x8e7965, roughness: 0.9 })
    );
    trunk.position.y = 0.38 * scale;
    trunk.castShadow = true;
    tGroup.add(trunk);

    const crown1 = new THREE.Mesh(
      new THREE.ConeGeometry(0.62 * scale, 1.15 * scale, 6),
      new THREE.MeshStandardMaterial({ color: crownColor, roughness: 0.75, flatShading: true })
    );
    crown1.position.y = 1.1 * scale;
    crown1.castShadow = true;
    tGroup.add(crown1);

    const crown2 = new THREE.Mesh(
      new THREE.ConeGeometry(0.45 * scale, 0.85 * scale, 6),
      new THREE.MeshStandardMaterial({ color: crownColor, roughness: 0.75, flatShading: true })
    );
    crown2.position.y = 1.65 * scale;
    crown2.castShadow = true;
    tGroup.add(crown2);

    tGroup.position.set(x, y, z);
    group.add(tGroup);
  }

  _addFoliage(group, y, island) {
    const palette = [0x82a39e, 0x9ab3a8, 0xcab89d, 0x7b96ab];
    const spots = [
      [-2.7, -1.6, 0.9],
      [2.6, -1.9, 0.82],
      [-2.4, 2.1, 0.78],
      [2.8, 1.7, 0.95]
    ];
    spots.forEach(([x, z, s], idx) => {
      if (island.landmark === 'lighthouse' && idx === 1) return;
      this._addTree(group, x, y, z, s, palette[(idx + island.q + 6) % palette.length]);
    });
  }

  _addLandmark(group, type, y) {
    const cream = new THREE.MeshStandardMaterial({ color: 0xf5f1ea, roughness: 0.65, flatShading: true });
    const blue = new THREE.MeshStandardMaterial({ color: 0x90afc5, roughness: 0.55, flatShading: true });
    const blueDeep = new THREE.MeshStandardMaterial({ color: 0x5a829e, roughness: 0.55, flatShading: true });
    const sand = new THREE.MeshStandardMaterial({ color: 0xd9c9b1, roughness: 0.7, flatShading: true });
    const grey = new THREE.MeshStandardMaterial({ color: 0x8e847a, roughness: 0.75, flatShading: true });
    const windowGlow = this._makeGlowMat(0xf7cf86, 0.25);

    if (type === 'lighthouse') {
      // 00 序章港灣：海霧白藍燈塔 + 羅盤廣場
      const plaza = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.45, 0.14, 16), sand);
      plaza.position.y = y + 0.07;
      plaza.receiveShadow = true;
      group.add(plaza);

      const towerBase = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 1.05, 1.8, 8), cream);
      towerBase.position.y = y + 1.0;
      towerBase.castShadow = true;
      group.add(towerBase);

      const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.78, 0.85, 8), blue);
      stripe.position.y = y + 2.3;
      stripe.castShadow = true;
      group.add(stripe);

      const towerTop = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.68, 0.8, 8), cream);
      towerTop.position.y = y + 3.1;
      towerTop.castShadow = true;
      group.add(towerTop);

      const balcony = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.75, 0.18, 8), grey);
      balcony.position.y = y + 3.55;
      group.add(balcony);

      const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.65, 8), windowGlow);
      lantern.position.y = y + 3.95;
      group.add(lantern);

      const roof = new THREE.Mesh(new THREE.ConeGeometry(0.72, 0.75, 8), blueDeep);
      roof.position.y = y + 4.62;
      roof.castShadow = true;
      group.add(roof);

      // Rotating lighthouse light cone
      const beamGroup = new THREE.Group();
      beamGroup.position.set(0, y + 3.95, 0);
      const beamMat = new THREE.MeshBasicMaterial({
        color: 0xffe4ad,
        transparent: true,
        opacity: 0.18,
        side: THREE.DoubleSide,
        depthWrite: false
      });
      const beam = new THREE.Mesh(new THREE.ConeGeometry(1.1, 4.5, 12, 1, true), beamMat);
      beam.rotation.z = Math.PI / 2;
      beam.position.x = 2.4;
      beamGroup.add(beam);
      group.add(beamGroup);
      this.animatedProps.push({ obj: beamGroup, type: 'spinY', speed: 0.65 });
    }

    if (type === 'arena') {
      // 01 課堂冒險島：雙旗競技小城堡 + 彩色漂浮立方塊
      const castle = new THREE.Mesh(new THREE.BoxGeometry(2.5, 1.5, 2.0), cream);
      castle.position.set(0, y + 0.75, -0.2);
      castle.castShadow = true;
      group.add(castle);

      const door = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.9, 0.12), windowGlow);
      door.position.set(0, y + 0.45, 0.82);
      group.add(door);

      [-1.1, 1.1].forEach((tx, idx) => {
        const turret = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.5, 2.2, 8), idx === 0 ? blue : sand);
        turret.position.set(tx, y + 1.1, -0.2);
        turret.castShadow = true;
        group.add(turret);

        const cap = new THREE.Mesh(new THREE.ConeGeometry(0.58, 0.85, 8), blueDeep);
        cap.position.set(tx, y + 2.6, -0.2);
        cap.castShadow = true;
        group.add(cap);
      });

      // Floating rotating game trophy star
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.5, 0), windowGlow);
      gem.position.set(0, y + 2.65, -0.2);
      group.add(gem);
      this.animatedProps.push({ obj: gem, type: 'bobSpin', baseY: y + 2.65, speed: 1.5 });
    }

    if (type === 'mystery') {
      // 02 推理密室島：推理鐘樓工坊 + 巨型放大鏡
      const house = new THREE.Mesh(new THREE.BoxGeometry(2.0, 2.4, 2.0), sand);
      house.position.set(-0.3, y + 1.2, 0);
      house.castShadow = true;
      group.add(house);

      const roof = new THREE.Mesh(new THREE.ConeGeometry(1.75, 1.3, 4), grey);
      roof.rotation.y = Math.PI / 4;
      roof.position.set(-0.3, y + 3.05, 0);
      roof.castShadow = true;
      group.add(roof);

      const clockFace = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.1, 16), windowGlow);
      clockFace.rotation.x = Math.PI / 2;
      clockFace.position.set(-0.3, y + 1.85, 1.02);
      group.add(clockFace);

      // Magnifying glass sculpture
      const magGroup = new THREE.Group();
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.65, 0.12, 8, 20), blueDeep);
      const lens = new THREE.Mesh(
        new THREE.CylinderGeometry(0.58, 0.58, 0.06, 16),
        new THREE.MeshStandardMaterial({ color: 0xcbe3f2, transparent: true, opacity: 0.55 })
      );
      lens.rotation.x = Math.PI / 2;
      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 1.1, 8), grey);
      handle.position.set(0, -1.1, 0);
      magGroup.add(ring, lens, handle);
      magGroup.position.set(1.6, y + 1.9, 0.5);
      magGroup.rotation.z = -0.3;
      group.add(magGroup);
      this.animatedProps.push({ obj: magGroup, type: 'bob', baseY: y + 1.9, speed: 1.3 });
    }

    if (type === 'classroom') {
      // 03 班級經營島：暖沙教室屋 + 黑板 + 音波柱 (Noise Point)
      const room = new THREE.Mesh(new THREE.BoxGeometry(2.7, 1.45, 1.9), cream);
      room.position.set(-0.3, y + 0.72, -0.3);
      room.castShadow = true;
      group.add(room);

      const roof = new THREE.Mesh(new THREE.ConeGeometry(2.35, 1.0, 4), blue);
      roof.rotation.y = Math.PI / 4;
      roof.position.set(-0.3, y + 1.95, -0.3);
      roof.castShadow = true;
      group.add(roof);

      const board = new THREE.Mesh(
        new THREE.BoxGeometry(1.3, 0.7, 0.1),
        new THREE.MeshStandardMaterial({ color: 0x3b5949, roughness: 0.85 })
      );
      board.position.set(-0.3, y + 0.82, 0.68);
      group.add(board);

      const win1 = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.42, 0.1), windowGlow);
      win1.position.set(1.06, y + 0.82, -0.3);
      win1.rotation.y = Math.PI / 2;
      group.add(win1);

      // Equalizer sound bars
      [0.7, 1.25, 0.95].forEach((h, i) => {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.28, h, 0.28), i === 1 ? blueDeep : sand);
        bar.position.set(1.55 + i * 0.42, y + h / 2, 0.95);
        bar.castShadow = true;
        group.add(bar);
        this.animatedProps.push({ obj: bar, type: 'eq', baseH: h, phase: i * 1.4 });
      });
    }

    if (type === 'studio') {
      // 04 設計閱讀島：翻開的雙語精裝書 + 漂浮四色色塊
      const bookGroup = new THREE.Group();
      const leftPage = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.16, 1.85), cream);
      leftPage.position.set(-0.68, 0.12, 0);
      leftPage.rotation.z = 0.22;
      leftPage.castShadow = true;

      const rightPage = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.16, 1.85), cream);
      rightPage.position.set(0.68, 0.12, 0);
      rightPage.rotation.z = -0.22;
      rightPage.castShadow = true;

      const cover = new THREE.Mesh(new THREE.BoxGeometry(2.75, 0.12, 1.98), blueDeep);
      cover.position.y = -0.02;
      cover.castShadow = true;
      bookGroup.add(cover, leftPage, rightPage);
      bookGroup.position.set(-0.2, y + 0.35, 0.2);
      bookGroup.rotation.y = 0.3;
      group.add(bookGroup);

      // Four floating palette cubes (ColorRealm)
      const swatchColors = [0x90afc5, 0xd9c9b1, 0xf5f1ea, 0x8e847a];
      swatchColors.forEach((col, i) => {
        const cube = new THREE.Mesh(
          new THREE.BoxGeometry(0.55, 0.55, 0.55),
          new THREE.MeshStandardMaterial({ color: col, roughness: 0.4 })
        );
        const angle = (Math.PI / 2) * i + 0.4;
        cube.position.set(Math.cos(angle) * 1.35, y + 1.95 + (i % 2) * 0.3, Math.sin(angle) * 1.35);
        cube.castShadow = true;
        group.add(cube);
        this.animatedProps.push({ obj: cube, type: 'bobSpin', baseY: cube.position.y, speed: 1.1 + i * 0.15 });
      });
    }

    if (type === 'sanctuary') {
      // 05 寧靜生活島：玻璃茶亭 + 暖光燈籠
      const floor = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.9, 0.22, 6), sand);
      floor.position.y = y + 0.11;
      floor.receiveShadow = true;
      group.add(floor);

      const glassCore = new THREE.Mesh(
        new THREE.CylinderGeometry(1.1, 1.1, 1.35, 6),
        new THREE.MeshStandardMaterial({
          color: 0xf7dfae,
          emissive: 0xf5c878,
          emissiveIntensity: 0.35,
          transparent: true,
          opacity: 0.72,
          roughness: 0.2
        })
      );
      glassCore.position.y = y + 0.88;
      this.glowMaterials.push(glassCore.material);
      group.add(glassCore);

      const teaRoof = new THREE.Mesh(new THREE.ConeGeometry(2.05, 0.95, 6), grey);
      teaRoof.position.y = y + 2.02;
      teaRoof.castShadow = true;
      group.add(teaRoof);

      const finial = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 10), windowGlow);
      finial.position.y = y + 2.6;
      group.add(finial);
    }

    if (type === 'portal') {
      // 06 工具全覽港：跨海圓拱傳送門 + 碼頭
      const base = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.25, 1.6), sand);
      base.position.y = y + 0.12;
      base.receiveShadow = true;
      group.add(base);

      const arch = new THREE.Mesh(new THREE.TorusGeometry(1.35, 0.2, 8, 24), blueDeep);
      arch.position.set(0, y + 1.55, 0);
      arch.castShadow = true;
      group.add(arch);

      const portalGlow = new THREE.Mesh(
        new THREE.CircleGeometry(1.16, 24),
        new THREE.MeshBasicMaterial({
          color: 0xa6cbe3,
          transparent: true,
          opacity: 0.42,
          side: THREE.DoubleSide
        })
      );
      portalGlow.position.set(0, y + 1.55, 0);
      group.add(portalGlow);
      this.animatedProps.push({ obj: portalGlow, type: 'pulseScale', speed: 1.6 });
    }
  }

  _buildBridges() {
    const bridgePairs = [
      ['island-00', 'island-01'],
      ['island-00', 'island-02'],
      ['island-00', 'island-03'],
      ['island-00', 'island-04'],
      ['island-00', 'island-05'],
      ['island-00', 'island-06'],
      ['island-01', 'island-02'],
      ['island-02', 'island-03'],
      ['island-03', 'island-04'],
      ['island-04', 'island-05'],
      ['island-05', 'island-06'],
      ['island-06', 'island-01']
    ];

    const plankMat = new THREE.MeshStandardMaterial({ color: 0x5a829e, roughness: 0.65, flatShading: true });
    const railMat = new THREE.MeshStandardMaterial({ color: 0xf5f1ea, roughness: 0.5 });
    const lanternMat = this._makeGlowMat(0xf5ca7b, 0.2);

    this.bridgePaths = [];

    bridgePairs.forEach(([idA, idB]) => {
      const a = this.islandCenters.get(idA);
      const b = this.islandCenters.get(idB);
      if (!a || !b) return;

      const dir = new THREE.Vector3().subVectors(b, a);
      const totalDist = dir.length();
      const mid = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5);
      const angle = Math.atan2(dir.x, dir.z);

      const spanLen = Math.max(2.2, totalDist - HEX_RADIUS * 1.65);
      const bGroup = new THREE.Group();
      bGroup.position.set(mid.x, Math.min(a.y, b.y) - 0.15, mid.z);
      bGroup.rotation.y = angle;

      // Arched plank segments
      const steps = 7;
      for (let i = 0; i < steps; i++) {
        const t = (i / (steps - 1)) - 0.5;
        const archY = Math.cos(t * Math.PI) * 0.45;
        const seg = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.14, spanLen / steps + 0.08), plankMat);
        seg.position.set(0, archY, t * spanLen);
        seg.castShadow = true;
        seg.receiveShadow = true;
        bGroup.add(seg);
      }

      // Side rails & center bridge lanterns
      [-0.56, 0.56].forEach((rx) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.62, 6), railMat);
        post.position.set(rx, 0.72, 0);
        bGroup.add(post);

        const glow = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 6), lanternMat);
        glow.position.set(rx, 1.06, 0);
        bGroup.add(glow);
      });

      this.bridgeGroup.add(bGroup);
      this.bridgePaths.push({ a: a.clone(), b: b.clone() });
    });

    this.scene.add(this.bridgeGroup);
  }

  _buildClouds() {
    const cloudMat = new THREE.MeshStandardMaterial({
      color: 0xf5f1ea,
      roughness: 0.9,
      flatShading: true,
      transparent: true,
      opacity: 0.84
    });

    for (let i = 0; i < 8; i++) {
      const cGroup = new THREE.Group();
      const puffs = 3 + (i % 2);
      for (let p = 0; p < puffs; p++) {
        const r = 1.1 + ((p + i) % 3) * 0.35;
        const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), cloudMat);
        puff.position.set((p - 1) * 1.15, (p % 2) * 0.25, ((p * 7) % 3 - 1) * 0.4);
        puff.scale.set(1.2, 0.62, 0.9);
        cGroup.add(puff);
      }
      const angle = (Math.PI * 2 * i) / 8;
      const dist = 24 + (i % 3) * 7;
      cGroup.position.set(Math.cos(angle) * dist, 11 + (i % 3) * 2.2, Math.sin(angle) * dist);
      this.scene.add(cGroup);
      this.clouds.push({ group: cGroup, angle, dist, speed: 0.025 + (i % 3) * 0.008, baseY: cGroup.position.y });
    }
  }

  _buildAirships() {
    // Two charming mini cloud-blue / warm-sand hover boats circling gently above the archipelago
    const colors = [0x90afc5, 0xd9c9b1];
    colors.forEach((col, idx) => {
      const ship = new THREE.Group();
      const hull = new THREE.Mesh(
        new THREE.ConeGeometry(0.42, 1.35, 6),
        new THREE.MeshStandardMaterial({ color: col, roughness: 0.5, flatShading: true })
      );
      hull.rotation.x = Math.PI / 2;
      hull.castShadow = true;
      ship.add(hull);

      const sail = new THREE.Mesh(
        new THREE.BoxGeometry(0.08, 0.62, 0.48),
        new THREE.MeshStandardMaterial({ color: 0xf5f1ea, roughness: 0.6 })
      );
      sail.position.set(0, 0.45, -0.05);
      ship.add(sail);

      this.scene.add(ship);
      this.airships.push({
        group: ship,
        radius: 17.5 + idx * 4.5,
        height: 4.8 + idx * 1.6,
        speed: idx === 0 ? 0.22 : -0.17,
        phase: idx * Math.PI
      });
    });
  }

  _buildVillagers() {
    const outfits = [0x90afc5, 0xd9c9b1, 0x5a829e, 0x8e847a, 0xc79f79];
    const headMat = new THREE.MeshStandardMaterial({ color: 0xf5e3d0, roughness: 0.6 });

    for (let i = 0; i < 10; i++) {
      const v = new THREE.Group();
      const body = new THREE.Mesh(
        new THREE.CylinderGeometry(0.16, 0.22, 0.45, 7),
        new THREE.MeshStandardMaterial({ color: outfits[i % outfits.length], roughness: 0.7 })
      );
      body.position.y = 0.24;
      body.castShadow = true;
      v.add(body);

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 8, 8), headMat);
      head.position.y = 0.6;
      head.castShadow = true;
      v.add(head);

      const path = this.bridgePaths[i % this.bridgePaths.length];
      this.villagerGroup.add(v);
      this.villagers.push({
        group: v,
        pathIndex: i % this.bridgePaths.length,
        t: (i * 0.19) % 1,
        dir: i % 2 === 0 ? 1 : -1,
        speed: 0.085 + (i % 3) * 0.02
      });
    }
    this.scene.add(this.villagerGroup);
  }

  spawnVisitor(animalId, outfitId, nickname = '') {
    if (this.visitorAvatar) {
      this.scene.remove(this.visitorAvatar.group);
      if (this.visitorAvatar.labelEl && this.visitorAvatar.labelEl.parentNode) {
        this.visitorAvatar.labelEl.parentNode.removeChild(this.visitorAvatar.labelEl);
      }
      this.visitorAvatar = null;
    }

    const animal = ANIMAL_COMPANIONS.find(a => a.id === animalId) || ANIMAL_COMPANIONS[0];
    const outfit = OUTFIT_COLORS.find(c => c.id === outfitId) || OUTFIT_COLORS[0];

    const g = new THREE.Group();
    const cloak = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.34, 0.56, 8),
      new THREE.MeshStandardMaterial({ color: outfit.num, roughness: 0.55 })
    );
    cloak.position.y = 0.3;
    cloak.castShadow = true;
    g.add(cloak);

    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.26, 10, 10),
      new THREE.MeshStandardMaterial({ color: animal.bodyColor, roughness: 0.65 })
    );
    head.position.y = 0.74;
    head.castShadow = true;
    g.add(head);

    // Cute ears
    [-0.16, 0.16].forEach((ex) => {
      const ear = new THREE.Mesh(
        new THREE.ConeGeometry(0.09, 0.2, 5),
        new THREE.MeshStandardMaterial({ color: animal.bodyColor, roughness: 0.65 })
      );
      ear.position.set(ex, 0.98, 0);
      g.add(ear);
    });

    // Subtle ground ring glow
    const halo = new THREE.Mesh(
      new THREE.RingGeometry(0.36, 0.52, 20),
      new THREE.MeshBasicMaterial({ color: 0xf5ca7b, side: THREE.DoubleSide, transparent: true, opacity: 0.75 })
    );
    halo.rotation.x = -Math.PI / 2;
    halo.position.y = 0.04;
    g.add(halo);

    const tagEl = document.createElement('div');
    tagEl.className = 'visitor-tag';
    tagEl.textContent = animal.emoji + ' ' + (nickname ? nickname : animal.name);
    const tagObj = new CSS2DObject(tagEl);
    tagObj.position.set(0, 1.38, 0);
    g.add(tagObj);

    const targetCenter = this.islandCenters.get(this.activeIslandId || 'island-00') || new THREE.Vector3(0, 0.7, 0);
    g.position.set(targetCenter.x + 1.4, targetCenter.y, targetCenter.z + 1.4);
    this.scene.add(g);

    this.visitorAvatar = {
      group: g,
      labelEl: tagEl,
      baseY: targetCenter.y,
      targetPos: new THREE.Vector3(targetCenter.x + 1.4, targetCenter.y, targetCenter.z + 1.4)
    };
  }

  moveVisitorToIsland(islandId) {
    if (!this.visitorAvatar) return;
    const center = this.islandCenters.get(islandId);
    if (!center) return;
    this.visitorAvatar.targetPos.set(center.x + 1.4, center.y, center.z + 1.4);
    this.visitorAvatar.baseY = center.y;
  }

  setVisitedIslands(visitedSet) {
    this.pinElements.forEach((pin, id) => {
      if (visitedSet.has(id)) pin.classList.add('visited');
      else pin.classList.remove('visited');
    });
  }

  setTimeOfDay(mode, instant = false) {
    const preset = TIME_PRESETS[mode] || TIME_PRESETS.day;
    this.currentTime = mode;
    document.body.dataset.time = mode;

    this.scene.background = new THREE.Color(preset.sky);
    this.scene.fog.color.setHex(preset.fog);
    this.oceanMat.color.setHex(preset.ocean);
    this.ambientLight.color.setHex(preset.ambient);
    this.ambientLight.intensity = preset.ambientInt;
    this.sunLight.color.setHex(preset.sun);
    this.sunLight.intensity = preset.sunInt;
    this.sunLight.position.set(...preset.sunPos);
    this.hemiLight.color.setHex(preset.hemiSky);
    this.hemiLight.groundColor.setHex(preset.hemiGround);

    this.glowMaterials.forEach((mat) => {
      mat.emissiveIntensity = preset.lampGlow;
    });
  }

  toggleVillagers(flag) {
    this.showVillagers = flag;
    this.villagerGroup.visible = flag;
  }

  toggleBridges(flag) {
    this.showBridges = flag;
    this.bridgeGroup.visible = flag;
  }

  focusIsland(islandId) {
    const center = this.islandCenters.get(islandId);
    if (!center) return;

    this.activeIslandId = islandId;
    this.pinElements.forEach((pin, id) => {
      pin.classList.toggle('active', id === islandId);
    });

    this.moveVisitorToIsland(islandId);

    // Fly camera smoothly to an inviting isometric angle overlooking the island
    const isMobile = window.innerWidth <= 900;
    const offset = isMobile
      ? new THREE.Vector3(7.5, 11.5, 12.5)
      : new THREE.Vector3(7.0, 10.5, 11.5);
    const targetLook = center.clone().add(new THREE.Vector3(isMobile ? 0 : 1.8, 0.8, 0));
    const endPos = center.clone().add(offset);

    this._flyCamera(endPos, targetLook, 850);
  }

  resetOverview() {
    this.activeIslandId = null;
    this.pinElements.forEach(pin => pin.classList.remove('active'));
    this.defaultCamPos = this._computeOverviewCamPos();
    this._flyCamera(this.defaultCamPos.clone(), this.defaultTarget.clone(), 800);
  }

  setTopView() {
    this._flyCamera(new THREE.Vector3(0, 42, 4), new THREE.Vector3(0, 0, 0), 800);
  }

  _flyCamera(endPos, endTarget, duration = 800) {
    this.camAnim = {
      startPos: this.camera.position.clone(),
      endPos,
      startTarget: this.controls.target.clone(),
      endTarget,
      startTime: performance.now(),
      duration
    };
  }

  _bindEvents() {
    window.addEventListener('resize', () => this._onResize());

    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', (e) => {
      this.pointerDownPos = { x: e.clientX, y: e.clientY };
      this.camAnim = null; // user manual orbit cancels fly-to immediately
    });

    dom.addEventListener('pointermove', (e) => {
      const rect = dom.getBoundingClientRect();
      this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      this.raycaster.setFromCamera(this.pointer, this.camera);
      const hits = this.raycaster.intersectObjects(this.islandMeshes, false);
      const hitId = hits.length > 0 ? hits[0].object.userData.islandId : null;
      this.hoveredIslandId = hitId;
      dom.style.cursor = hitId ? 'pointer' : 'grab';
    });

    dom.addEventListener('pointerup', (e) => {
      const dx = e.clientX - this.pointerDownPos.x;
      const dy = e.clientY - this.pointerDownPos.y;
      if (Math.hypot(dx, dy) > 7) return; // ignore drags

      const rect = dom.getBoundingClientRect();
      this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      this.raycaster.setFromCamera(this.pointer, this.camera);
      const hits = this.raycaster.intersectObjects(this.islandMeshes, false);
      if (hits.length > 0) {
        const islandId = hits[0].object.userData.islandId;
        if (islandId && this.callbacks.onSelectIsland) {
          this.callbacks.onSelectIsland(islandId);
        }
      }
    });
  }

  _onResize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.labelRenderer.setSize(w, h);
  }

  _animate() {
    requestAnimationFrame(() => this._animate());
    const dt = Math.min(this.clock.getDelta(), 0.05);
    const t = this.clock.getElapsedTime();

    // 1. Camera fly-to tween
    if (this.camAnim) {
      const p = Math.min((performance.now() - this.camAnim.startTime) / this.camAnim.duration, 1);
      const ease = 1 - Math.pow(1 - p, 3);
      this.camera.position.lerpVectors(this.camAnim.startPos, this.camAnim.endPos, ease);
      this.controls.target.lerpVectors(this.camAnim.startTarget, this.camAnim.endTarget, ease);
      if (p >= 1) this.camAnim = null;
    }

    // 2. Gentle island hover lift & subtle breathing float
    this.islandGroups.forEach((group, id) => {
      const isHighlight = id === this.hoveredIslandId || id === this.activeIslandId;
      const targetY = isHighlight ? 0.38 : Math.sin(t * 0.9 + group.position.x * 0.25) * 0.08;
      group.position.y += (targetY - group.position.y) * 0.1;
    });

    // 3. Landmark animations
    this.animatedProps.forEach((p) => {
      if (p.type === 'spinY') {
        p.obj.rotation.y += dt * p.speed;
      } else if (p.type === 'bobSpin') {
        p.obj.rotation.y += dt * p.speed;
        p.obj.position.y = p.baseY + Math.sin(t * 2.1 + p.speed) * 0.16;
      } else if (p.type === 'bob') {
        p.obj.position.y = p.baseY + Math.sin(t * 1.8) * 0.14;
      } else if (p.type === 'eq') {
        const s = 0.65 + (Math.sin(t * 3.2 + p.phase) * 0.5 + 0.5) * 0.65;
        p.obj.scale.y = s;
      } else if (p.type === 'pulseScale') {
        const s = 0.94 + Math.sin(t * p.speed) * 0.06;
        p.obj.scale.set(s, s, 1);
      }
    });

    // 4. Drifting clouds
    this.clouds.forEach((c) => {
      c.angle += dt * c.speed;
      c.group.position.x = Math.cos(c.angle) * c.dist;
      c.group.position.z = Math.sin(c.angle) * c.dist;
      c.group.position.y = c.baseY + Math.sin(t * 0.6 + c.angle) * 0.3;
    });

    // 5. Circling hover boats
    this.airships.forEach((s) => {
      const a = t * s.speed + s.phase;
      const nx = Math.cos(a) * s.radius;
      const nz = Math.sin(a) * s.radius;
      s.group.position.set(nx, s.height + Math.sin(t * 1.8 + s.phase) * 0.28, nz);
      const ahead = a + (s.speed > 0 ? 0.05 : -0.05);
      s.group.lookAt(Math.cos(ahead) * s.radius, s.group.position.y, Math.sin(ahead) * s.radius);
    });

    // 6. Strolling villagers
    if (this.showVillagers && this.bridgePaths.length > 0) {
      this.villagers.forEach((v) => {
        v.t += dt * v.speed * v.dir;
        if (v.t > 0.9) { v.t = 0.9; v.dir = -1; }
        if (v.t < 0.1) { v.t = 0.1; v.dir = 1; }
        const path = this.bridgePaths[v.pathIndex];
        const pos = new THREE.Vector3().lerpVectors(path.a, path.b, v.t);
        const hop = Math.abs(Math.sin(t * 8 + v.pathIndex)) * 0.09;
        const archLift = Math.sin(v.t * Math.PI) * 0.22;
        v.group.position.set(pos.x, pos.y + archLift + hop, pos.z);
      });
    }

    // 7. Visitor animal companion gentle glide + hop
    if (this.visitorAvatar) {
      this.visitorAvatar.group.position.lerp(this.visitorAvatar.targetPos, 0.07);
      const hop = Math.abs(Math.sin(t * 4.2)) * 0.18;
      this.visitorAvatar.group.position.y = this.visitorAvatar.baseY + hop;
      this.visitorAvatar.group.rotation.y = Math.sin(t * 1.2) * 0.4;
    }

    this.controls.update();
    this.renderer.render(this.scene, this.camera);
    this.labelRenderer.render(this.scene, this.camera);
  }
}
