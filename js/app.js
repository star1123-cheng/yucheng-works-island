import {
  SITE_CONFIG,
  ISLANDS,
  ANIMAL_COMPANIONS,
  OUTFIT_COLORS,
  getAllSelfMadeWorks
} from '../data/works.js';
import { IslandScene } from './scene.js';

const STORAGE_KEYS = {
  visited: 'yc_island_visited_v1',
  visitor: 'yc_island_visitor_v1',
  time: 'yc_island_time_v1'
};

const allWorks = getAllSelfMadeWorks();
const trackableIslandIds = ISLANDS.filter(i => !i.isHub).map(i => i.id);

// State
let visitedIslands = new Set();
let visitorProfile = null;
let currentIslandId = null;
let tourActive = false;
let tourIndex = 0;
let tourTimer = null;
let tourPlaying = true;
let sceneCtrl = null;

// Safe storage helpers
function loadState() {
  try {
    const rawVisited = localStorage.getItem(STORAGE_KEYS.visited);
    if (rawVisited) {
      const parsed = JSON.parse(rawVisited);
      if (Array.isArray(parsed)) visitedIslands = new Set(parsed);
    }
    const rawVisitor = localStorage.getItem(STORAGE_KEYS.visitor);
    if (rawVisitor) visitorProfile = JSON.parse(rawVisitor);
  } catch (e) {
    // ignore storage failures in private mode
  }
}

function saveVisited() {
  try {
    localStorage.setItem(STORAGE_KEYS.visited, JSON.stringify([...visitedIslands]));
  } catch (e) {}
}

function saveVisitor(profile) {
  visitorProfile = profile;
  try {
    localStorage.setItem(STORAGE_KEYS.visitor, JSON.stringify(profile));
  } catch (e) {}
}

// Toast
let toastTimeout = null;
function showToast(msg) {
  const el = document.getElementById('toastBox');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => el.classList.remove('show'), 2400);
}

// Clipboard helper
function copyLink(url) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(url).then(() => showToast('已複製作品網址 📋')).catch(() => fallbackCopy(url));
  } else {
    fallbackCopy(url);
  }
}

function fallbackCopy(text) {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  try {
    document.execCommand('copy');
    showToast('已複製作品網址 📋');
  } catch (e) {
    showToast('請手動複製連結');
  }
  document.body.removeChild(ta);
}

// Generate offline SVG QR code safely using pinned qrcode-generator@1.4.4
function createQrSvgElement(url) {
  const wrap = document.createElement('div');
  wrap.className = 'qr-svg-wrap';
  if (typeof window.qrcode === 'function') {
    try {
      const qr = window.qrcode(0, 'M');
      qr.addData(url);
      qr.make();
      const count = qr.getModuleCount();
      const cell = 4;
      const margin = 12;
      const size = count * cell + margin * 2;
      const svgNS = 'http://www.w3.org/2000/svg';
      const svg = document.createElementNS(svgNS, 'svg');
      svg.setAttribute('viewBox', `0 0 ${size} ${size}`);
      svg.setAttribute('width', '148');
      svg.setAttribute('height', '148');
      svg.setAttribute('role', 'img');
      svg.setAttribute('aria-label', '作品網址 QR Code');

      const bg = document.createElementNS(svgNS, 'rect');
      bg.setAttribute('width', String(size));
      bg.setAttribute('height', String(size));
      bg.setAttribute('fill', '#ffffff');
      svg.appendChild(bg);

      let pathD = '';
      for (let r = 0; r < count; r++) {
        for (let c = 0; c < count; c++) {
          if (qr.isDark(r, c)) {
            const x = margin + c * cell;
            const y = margin + r * cell;
            pathD += `M${x} ${y}h${cell}v${cell}h-${cell}z`;
          }
        }
      }
      const path = document.createElementNS(svgNS, 'path');
      path.setAttribute('d', pathD);
      path.setAttribute('fill', '#352F29');
      svg.appendChild(path);
      wrap.appendChild(svg);
      return wrap;
    } catch (e) {
      // fall through to message
    }
  }
  const fallback = document.createElement('div');
  fallback.className = 'qr-caption';
  fallback.textContent = '無法載入離線 QR 模組，請直接點擊複製連結。';
  wrap.appendChild(fallback);
  return wrap;
}

// Passport UI
function updatePassportUI() {
  const count = trackableIslandIds.filter(id => visitedIslands.has(id)).length;
  const total = trackableIslandIds.length;
  const pill = document.getElementById('passportPill');
  if (pill) {
    pill.textContent = `探索護照 ${count} / ${total}`;
  }
  const modalInfo = document.getElementById('passportModalInfo');
  if (modalInfo) {
    modalInfo.textContent = count === total
      ? `🎉 太棒了！你已完整探索全部 ${total} 座島嶼！探索進度僅保存於本機瀏覽器，不上傳個資。`
      : `目前已探索 ${count} / ${total} 座主題島嶼。點選海面上的浮島即可蓋下探索章（僅存於本機，不上傳個資）。`;
  }
  if (sceneCtrl) sceneCtrl.setVisitedIslands(visitedIslands);
}

// Render Island Detail Drawer (100% DOM API, zero innerHTML XSS risk)
function openIslandDrawer(islandId) {
  const island = ISLANDS.find(i => i.id === islandId);
  if (!island) return;

  currentIslandId = island.id;
  if (!island.isHub) {
    visitedIslands.add(island.id);
    saveVisited();
    updatePassportUI();
  }

  // Update URL hash cleanly without scrolling
  if (window.location.hash !== '#' + island.id) {
    history.replaceState(null, '', '#' + island.id);
  }

  if (sceneCtrl) sceneCtrl.focusIsland(island.id);

  const drawer = document.getElementById('islandDrawer');
  const codeEl = document.getElementById('drawerCode');
  const zoneEl = document.getElementById('drawerZone');
  const titleEl = document.getElementById('drawerTitle');
  const subEl = document.getElementById('drawerSubtitle');
  const bodyEl = document.getElementById('drawerBody');

  codeEl.textContent = 'ISLAND ' + island.code;
  codeEl.style.background = island.badgeColor;
  zoneEl.textContent = island.zone;
  titleEl.textContent = island.name;
  subEl.textContent = island.subtitle;

  bodyEl.replaceChildren();

  // If Hub Island (00), show guided entry shortcuts + dashboard link
  if (island.isHub && island.quickPaths) {
    const label = document.createElement('div');
    label.className = 'popover-label';
    label.textContent = '⛵ 選擇今天想出發的方向';
    bodyEl.appendChild(label);

    const wrap = document.createElement('div');
    wrap.className = 'quick-paths';
    island.quickPaths.forEach((qp) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'quick-path-btn';
      const spanText = document.createElement('span');
      spanText.textContent = qp.label;
      const arrow = document.createElement('span');
      arrow.textContent = '→';
      btn.append(spanText, arrow);
      btn.addEventListener('click', () => openIslandDrawer(qp.targetIsland));
      wrap.appendChild(btn);
    });
    bodyEl.appendChild(wrap);

    // Portal shortcut card
    const portalHint = document.createElement('div');
    portalHint.className = 'work-card';
    const pTitle = document.createElement('div');
    pTitle.className = 'work-name';
    pTitle.textContent = '🧭 想找更多 157 款教學 AI 工具？';
    const pDesc = document.createElement('p');
    pDesc.className = 'work-desc';
    pDesc.textContent = '本座作品島專收祐誠老師 19 款原創自製網站；完整 157 款教育 AI 工具彙整請前往智慧儀表板。';
    const pAct = document.createElement('div');
    pAct.className = 'work-actions';
    const pLink = document.createElement('a');
    pLink.className = 'btn-primary';
    pLink.href = SITE_CONFIG.dashboardUrl;
    pLink.target = '_blank';
    pLink.rel = 'noopener noreferrer';
    pLink.textContent = '前往 AI 教學工具儀表板 ↗';
    pAct.appendChild(pLink);
    portalHint.append(pTitle, pDesc, pAct);
    bodyEl.appendChild(portalHint);
  }

  // Render Works on this island
  island.works.forEach((work) => {
    const card = document.createElement('article');
    card.className = 'work-card';

    const top = document.createElement('div');
    top.className = 'work-card-top';

    const iconBox = document.createElement('div');
    iconBox.className = 'work-icon-box';
    iconBox.textContent = work.icon;

    const metaWrap = document.createElement('div');
    const nameEl = document.createElement('h3');
    nameEl.className = 'work-name';
    nameEl.textContent = work.name;

    const hostEl = document.createElement('span');
    hostEl.className = 'work-host';
    hostEl.textContent = work.hostType;

    metaWrap.append(nameEl, hostEl);
    top.append(iconBox, metaWrap);

    const descEl = document.createElement('p');
    descEl.className = 'work-desc';
    descEl.textContent = work.fullDesc || work.shortDesc;

    const tagsWrap = document.createElement('div');
    tagsWrap.className = 'work-tags';
    (work.tags || []).forEach((tag) => {
      const span = document.createElement('span');
      span.className = 'work-tag';
      span.textContent = '#' + tag;
      tagsWrap.appendChild(span);
    });

    const actions = document.createElement('div');
    actions.className = 'work-actions';

    const openBtn = document.createElement('a');
    openBtn.className = 'btn-primary';
    openBtn.href = work.url;
    openBtn.target = '_blank';
    openBtn.rel = 'noopener noreferrer';
    openBtn.textContent = '開啟作品 ↗';

    const previewBtn = document.createElement('button');
    previewBtn.type = 'button';
    previewBtn.className = 'btn-secondary';
    previewBtn.textContent = '👁️ 預覽';
    previewBtn.addEventListener('click', () => openPreviewModal(work));

    const copyBtn = document.createElement('button');
    copyBtn.type = 'button';
    copyBtn.className = 'btn-secondary';
    copyBtn.textContent = '📋 複製';
    copyBtn.addEventListener('click', () => copyLink(work.url));

    const qrPanel = document.createElement('div');
    qrPanel.className = 'qr-panel';
    let qrRendered = false;

    const qrBtn = document.createElement('button');
    qrBtn.type = 'button';
    qrBtn.className = 'btn-secondary';
    qrBtn.textContent = '📱 QR Code';
    qrBtn.addEventListener('click', () => {
      if (!qrRendered) {
        qrPanel.appendChild(createQrSvgElement(work.url));
        const cap = document.createElement('div');
        cap.className = 'qr-caption';
        cap.textContent = `掃描開啟「${work.name}」`;
        qrPanel.appendChild(cap);
        qrRendered = true;
      }
      qrPanel.classList.toggle('open');
    });

    actions.append(openBtn, previewBtn, copyBtn, qrBtn);
    card.append(top, descEl, tagsWrap, actions, qrPanel);
    bodyEl.appendChild(card);
  });

  drawer.classList.add('open');
}

function closeIslandDrawer(resetCam = false) {
  const drawer = document.getElementById('islandDrawer');
  drawer.classList.remove('open');
  currentIslandId = null;
  if (window.location.hash) {
    history.replaceState(null, '', window.location.pathname + window.location.search);
  }
  if (resetCam && sceneCtrl) {
    sceneCtrl.resetOverview();
  }
}

function navigateAdjacentIsland(delta) {
  const idx = ISLANDS.findIndex(i => i.id === currentIslandId);
  const nextIdx = idx === -1 ? 0 : (idx + delta + ISLANDS.length) % ISLANDS.length;
  openIslandDrawer(ISLANDS[nextIdx].id);
}

// Guided Tour
function startTour() {
  tourActive = true;
  tourPlaying = true;
  tourIndex = 0;
  document.getElementById('tourBanner').classList.add('show');
  document.getElementById('btnDockTour').classList.add('active');
  stepTour(0);
}

function stepTour(idx) {
  tourIndex = (idx + ISLANDS.length) % ISLANDS.length;
  const island = ISLANDS[tourIndex];
  document.getElementById('tourStatus').textContent = `導覽 ${tourIndex + 1}/${ISLANDS.length}：${island.name}`;
  openIslandDrawer(island.id);
  scheduleNextTour();
}

function scheduleNextTour() {
  clearTimeout(tourTimer);
  if (tourActive && tourPlaying) {
    tourTimer = setTimeout(() => stepTour(tourIndex + 1), 6500);
  }
}

function stopTour() {
  tourActive = false;
  clearTimeout(tourTimer);
  document.getElementById('tourBanner').classList.remove('show');
  document.getElementById('btnDockTour').classList.remove('active');
}

// Search Modal
function renderSearchResults(query = '') {
  const container = document.getElementById('searchResults');
  container.replaceChildren();
  const q = query.trim().toLowerCase();

  const matches = allWorks.filter((w) => {
    if (!q) return true;
    const hay = `${w.name} ${w.shortDesc} ${w.fullDesc} ${w.islandName} ${w.zone} ${(w.tags || []).join(' ')}`.toLowerCase();
    return hay.includes(q);
  });

  if (matches.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'passport-box';
    empty.textContent = '找不到符合條件的自製作品，請嘗試其他關鍵字（例如：遊戲、班級、配色、論文）。';
    container.appendChild(empty);
    return;
  }

  matches.forEach((w) => {
    const row = document.createElement('div');
    row.className = 'search-item';

    const info = document.createElement('div');
    info.className = 'search-item-info';

    const title = document.createElement('div');
    title.className = 'search-item-title';
    title.textContent = `${w.icon} ${w.name}`;

    const desc = document.createElement('div');
    desc.className = 'search-item-desc';
    desc.textContent = `${w.islandCode} ${w.islandName} ・ ${w.shortDesc}`;

    info.append(title, desc);

    const acts = document.createElement('div');
    acts.className = 'search-item-actions';

    const flyBtn = document.createElement('button');
    flyBtn.type = 'button';
    flyBtn.className = 'btn-secondary';
    flyBtn.textContent = '登島';
    flyBtn.addEventListener('click', () => {
      document.getElementById('searchModal').classList.remove('open');
      openIslandDrawer(w.islandId);
    });

    const previewBtn = document.createElement('button');
    previewBtn.type = 'button';
    previewBtn.className = 'btn-secondary';
    previewBtn.textContent = '👁️ 預覽';
    previewBtn.addEventListener('click', () => {
      document.getElementById('searchModal').classList.remove('open');
      openPreviewModal(w);
    });

    const goLink = document.createElement('a');
    goLink.className = 'btn-primary';
    goLink.style.minWidth = 'auto';
    goLink.style.padding = '8px 12px';
    goLink.href = w.url;
    goLink.target = '_blank';
    goLink.rel = 'noopener noreferrer';
    goLink.textContent = '開啟 ↗';

    acts.append(flyBtn, previewBtn, goLink);
    row.append(info, acts);
    container.appendChild(row);
  });
}

// Visitor Check-in Modal
function initVisitorModal() {
  const animalGrid = document.getElementById('animalPickerGrid');
  const colorRow = document.getElementById('outfitColorRow');
  const nickInput = document.getElementById('visitorNickname');

  let selectedAnimal = visitorProfile?.animalId || ANIMAL_COMPANIONS[0].id;
  let selectedOutfit = visitorProfile?.outfitId || OUTFIT_COLORS[0].id;
  if (visitorProfile?.nickname) nickInput.value = visitorProfile.nickname;

  function renderPickers() {
    animalGrid.replaceChildren();
    ANIMAL_COMPANIONS.forEach((a) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'animal-card' + (a.id === selectedAnimal ? ' selected' : '');
      const em = document.createElement('span');
      em.className = 'animal-emoji';
      em.textContent = a.emoji;
      const nm = document.createElement('span');
      nm.className = 'animal-name';
      nm.textContent = a.name;
      btn.append(em, nm);
      btn.addEventListener('click', () => {
        selectedAnimal = a.id;
        renderPickers();
      });
      animalGrid.appendChild(btn);
    });

    colorRow.replaceChildren();
    OUTFIT_COLORS.forEach((c) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'color-swatch-btn' + (c.id === selectedOutfit ? ' selected' : '');
      const dot = document.createElement('span');
      dot.className = 'swatch-dot';
      dot.style.background = c.hex;
      const lbl = document.createElement('span');
      lbl.textContent = c.name;
      btn.append(dot, lbl);
      btn.addEventListener('click', () => {
        selectedOutfit = c.id;
        renderPickers();
      });
      colorRow.appendChild(btn);
    });
  }

  renderPickers();

  document.getElementById('btnConfirmCheckin').addEventListener('click', () => {
    const cleanNick = nickInput.value.trim().slice(0, 12);
    const profile = { animalId: selectedAnimal, outfitId: selectedOutfit, nickname: cleanNick };
    saveVisitor(profile);
    if (sceneCtrl) sceneCtrl.spawnVisitor(selectedAnimal, selectedOutfit, cleanNick);
    document.getElementById('visitorModal').classList.remove('open');
    const aObj = ANIMAL_COMPANIONS.find(a => a.id === selectedAnimal);
    showToast(`${aObj ? aObj.emoji : '🏝️'} 歡迎登島！小夥伴已降落於群島上`);
  });
}

// Website Live Preview Modal Controller
let activePreviewWork = null;
let activePreviewVp = 'desktop';

function renderPreviewIframe(work) {
  const stage = document.getElementById('previewStage');
  const forceBtn = document.getElementById('btnForceIframe');
  const note = document.getElementById('previewFootNote');
  stage.replaceChildren();
  forceBtn.style.display = 'none';

  const shell = document.createElement('div');
  shell.id = 'previewFrameShell';
  shell.className = 'preview-frame-shell' + (activePreviewVp === 'tablet' ? ' vp-tablet' : (activePreviewVp === 'mobile' ? ' vp-mobile' : ''));

  const loader = document.createElement('div');
  loader.className = 'preview-loading';
  loader.textContent = '⏳ 正在載入互動預覽畫面...';

  const iframe = document.createElement('iframe');
  iframe.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox');
  iframe.setAttribute('referrerpolicy', 'no-referrer');
  iframe.title = work.name;
  iframe.src = work.url;
  iframe.addEventListener('load', () => {
    loader.style.display = 'none';
  });

  shell.append(loader, iframe);
  stage.appendChild(shell);
  note.textContent = '提示：可直接在視窗內互動試用；右上角可切換桌面／平板／手機寬度，或點「新分頁開啟 ↗」。';
}

function renderPreviewFallback(work) {
  const stage = document.getElementById('previewStage');
  const forceBtn = document.getElementById('btnForceIframe');
  const note = document.getElementById('previewFootNote');
  stage.replaceChildren();
  forceBtn.style.display = 'inline-flex';

  const card = document.createElement('div');
  card.className = 'preview-fallback-card';

  const ico = document.createElement('div');
  ico.className = 'preview-fallback-icon';
  ico.textContent = work.icon || '🌐';

  const title = document.createElement('h3');
  title.className = 'work-name';
  title.style.fontSize = '1.18rem';
  title.textContent = work.name;

  const desc = document.createElement('p');
  desc.className = 'preview-fallback-desc';
  desc.textContent = work.fullDesc || work.shortDesc;

  const qrWrap = document.createElement('div');
  qrWrap.className = 'preview-qr-wrap';
  qrWrap.appendChild(createQrSvgElement(work.url));

  const tip = document.createElement('div');
  tip.className = 'preview-fallback-note';
  tip.textContent = `此作品託管於 ${work.hostType}，該平台啟用瀏覽器防內嵌安全政策（X-Frame-Options / CSP），為避免顯示空白框已自動呈現摘要與 QR Code。`;

  const openCta = document.createElement('a');
  openCta.className = 'btn-primary';
  openCta.href = work.url;
  openCta.target = '_blank';
  openCta.rel = 'noopener noreferrer';
  openCta.style.flex = 'none';
  openCta.style.padding = '10px 24px';
  openCta.textContent = '🚀 立即在新分頁開啟完整作品 ↗';

  card.append(ico, title, desc, qrWrap, tip, openCta);
  stage.appendChild(card);
  note.textContent = '來源平台限制 iframe 嵌入，您可以直接掃描 QR Code 或點擊按鈕於新分頁開啟。';
}

function openPreviewModal(work) {
  activePreviewWork = work;
  document.getElementById('previewIcon').textContent = work.icon || '🌐';
  document.getElementById('previewModalTitle').textContent = work.name;
  document.getElementById('previewHostBadge').textContent = work.hostType || 'Web App';
  document.getElementById('previewOpenNew').href = work.url;

  if (work.embeddable === false) {
    renderPreviewFallback(work);
  } else {
    renderPreviewIframe(work);
  }
  document.getElementById('previewModal').classList.add('open');
}

function closePreviewModal() {
  document.getElementById('previewModal').classList.remove('open');
  document.getElementById('previewStage').replaceChildren();
  activePreviewWork = null;
}

// Bootstrap App
function boot() {
  loadState();

  const stage = document.getElementById('stage');
  const labelLayer = document.getElementById('labelLayer');

  try {
    sceneCtrl = new IslandScene(stage, labelLayer, {
      onSelectIsland: (id) => {
        stopTour();
        openIslandDrawer(id);
      }
    });
  } catch (err) {
    // Graceful WebGL fallback
    const loaderText = document.getElementById('loadingText');
    if (loaderText) {
      loaderText.textContent = '此裝置不支援 3D WebGL，請改用「作品總覽文字版」瀏覽。';
    }
    return;
  }

  // Restore saved time & visitor
  try {
    const savedTime = localStorage.getItem(STORAGE_KEYS.time);
    if (savedTime && ['dawn', 'day', 'sunset', 'night'].includes(savedTime)) {
      sceneCtrl.setTimeOfDay(savedTime, true);
      document.querySelectorAll('.time-btn').forEach(b => {
        b.classList.toggle('active', b.dataset.time === savedTime);
      });
    }
  } catch (e) {}

  if (visitorProfile) {
    sceneCtrl.spawnVisitor(visitorProfile.animalId, visitorProfile.outfitId, visitorProfile.nickname || '');
  }

  updatePassportUI();
  initVisitorModal();
  renderSearchResults('');

  // Bind HUD controls
  document.getElementById('btnCollapseHero').addEventListener('click', () => {
    const card = document.getElementById('heroCard');
    card.classList.toggle('compact');
    document.getElementById('btnCollapseHero').textContent = card.classList.contains('compact') ? '＋' : '－';
  });

  document.getElementById('btnDrawerClose').addEventListener('click', () => {
    stopTour();
    closeIslandDrawer(false);
  });

  document.getElementById('btnPrevIsland').addEventListener('click', () => {
    stopTour();
    navigateAdjacentIsland(-1);
  });

  document.getElementById('btnNextIsland').addEventListener('click', () => {
    stopTour();
    navigateAdjacentIsland(1);
  });

  // Bottom Dock
  const morePop = document.getElementById('morePopover');

  document.getElementById('btnDockOverview').addEventListener('click', () => {
    stopTour();
    morePop.classList.remove('open');
    closeIslandDrawer(true);
  });

  document.getElementById('btnDockHub').addEventListener('click', () => {
    stopTour();
    morePop.classList.remove('open');
    openIslandDrawer('island-00');
  });

  document.getElementById('btnDockSearch').addEventListener('click', () => {
    morePop.classList.remove('open');
    document.getElementById('searchModal').classList.add('open');
    setTimeout(() => document.getElementById('searchInput').focus(), 120);
  });

  document.getElementById('btnDockTour').addEventListener('click', () => {
    morePop.classList.remove('open');
    if (tourActive) stopTour();
    else startTour();
  });

  document.getElementById('btnDockMore').addEventListener('click', (e) => {
    e.stopPropagation();
    morePop.classList.toggle('open');
  });

  document.addEventListener('click', (e) => {
    if (!morePop.contains(e.target) && e.target.id !== 'btnDockMore') {
      morePop.classList.remove('open');
    }
  });

  // Tour controls
  document.getElementById('btnTourTogglePlay').addEventListener('click', (e) => {
    tourPlaying = !tourPlaying;
    e.currentTarget.textContent = tourPlaying ? '暫停' : '繼續';
    if (tourPlaying) scheduleNextTour();
    else clearTimeout(tourTimer);
  });

  document.getElementById('btnTourNext').addEventListener('click', () => stepTour(tourIndex + 1));
  document.getElementById('btnTourStop').addEventListener('click', () => stopTour());

  // More popover options
  document.querySelectorAll('.time-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const mode = btn.dataset.time;
      document.querySelectorAll('.time-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      sceneCtrl.setTimeOfDay(mode);
      try { localStorage.setItem(STORAGE_KEYS.time, mode); } catch (e) {}
    });
  });

  document.getElementById('btnTopView').addEventListener('click', () => {
    morePop.classList.remove('open');
    closeIslandDrawer(false);
    sceneCtrl.setTopView();
  });

  document.getElementById('btnToggleVillagers').addEventListener('click', (e) => {
    const active = e.currentTarget.classList.toggle('active');
    sceneCtrl.toggleVillagers(active);
  });

  document.getElementById('btnToggleBridges').addEventListener('click', (e) => {
    const active = e.currentTarget.classList.toggle('active');
    sceneCtrl.toggleBridges(active);
  });

  // Modals
  document.getElementById('btnOpenCheckin').addEventListener('click', () => {
    updatePassportUI();
    document.getElementById('visitorModal').classList.add('open');
  });

  document.getElementById('btnCloseVisitor').addEventListener('click', () => {
    document.getElementById('visitorModal').classList.remove('open');
  });

  document.getElementById('btnCloseSearch').addEventListener('click', () => {
    document.getElementById('searchModal').classList.remove('open');
  });

  document.getElementById('searchInput').addEventListener('input', (e) => {
    renderSearchResults(e.target.value);
  });

  ['searchModal', 'visitorModal', 'previewModal'].forEach((id) => {
    const modal = document.getElementById(id);
    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        if (id === 'previewModal') closePreviewModal();
        else modal.classList.remove('open');
      }
    });
  });

  document.getElementById('btnClosePreview').addEventListener('click', closePreviewModal);
  document.getElementById('previewCopyBtn').addEventListener('click', () => {
    if (activePreviewWork) copyLink(activePreviewWork.url);
  });
  document.getElementById('btnForceIframe').addEventListener('click', () => {
    if (activePreviewWork) renderPreviewIframe(activePreviewWork);
  });
  document.getElementById('previewVpSwitch').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-vp]');
    if (!btn) return;
    activePreviewVp = btn.dataset.vp;
    document.querySelectorAll('#previewVpSwitch .vp-btn').forEach(b => b.classList.toggle('active', b === btn));
    const shell = document.getElementById('previewFrameShell');
    if (shell) {
      shell.className = 'preview-frame-shell' + (activePreviewVp === 'tablet' ? ' vp-tablet' : (activePreviewVp === 'mobile' ? ' vp-mobile' : ''));
    }
  });

  // Keyboard Escape
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closePreviewModal();
      document.getElementById('searchModal').classList.remove('open');
      document.getElementById('visitorModal').classList.remove('open');
      morePop.classList.remove('open');
      stopTour();
      closeIslandDrawer(false);
    }
  });

  // URL Hash direct open (e.g. #island-01)
  if (window.location.hash) {
    const target = window.location.hash.slice(1);
    if (ISLANDS.some(i => i.id === target)) {
      setTimeout(() => openIslandDrawer(target), 650);
    }
  }

  // Reveal scene smoothly
  setTimeout(() => {
    document.getElementById('loadingOverlay').classList.add('hidden');
  }, 420);
}

boot();
