import { ChristmasAudioEngine } from './audio.js';
import { ChristmasTreeScene, THEMES } from './scene.js';
import { HandGestureController } from './gestures.js';

const GESTURE_META = {
  OPEN_PALM: {
    emoji: '✋',
    title: '星尘绽放 · 宇宙银河',
    desc: '圣诞树化作漫天璀璨星尘，移动手掌引导星河旋转',
  },
  FIST: {
    emoji: '✊',
    title: '魔法凝聚 · 圣诞树归位',
    desc: '万千星光瞬间汇聚成闪耀的圣诞树',
  },
  POINT: {
    emoji: '☝️',
    title: '魔法光轨 · 自由旋转',
    desc: '挥动指尖绘制星尘光轨并加速旋转',
  },
  VICTORY: {
    emoji: '✌️',
    title: '切换梦幻主题色',
    desc: '已切换全新的圣诞光影配色方案',
  },
  PINCH: {
    emoji: '🤏',
    title: '聚焦许愿之星',
    desc: '镜头拉近凝视树顶璀璨的伯利恒之星',
  },
  THUMBS_UP: {
    emoji: '👍',
    title: '圣诞烟花 & 极光暴雪',
    desc: '绚丽烟花绽放，漫天飞雪随风起舞！',
  },
};

// DOM Elements
const canvasContainer = document.getElementById('canvas-container');
const btnCamera = document.getElementById('btn-camera');
const cameraBtnLabel = document.getElementById('camera-btn-label');
const btnMusic = document.getElementById('btn-music');
const musicIcon = document.getElementById('music-icon');
const musicLabel = document.getElementById('music-label');
const btnCodeAura = document.getElementById('btn-code-aura');
const btnHudToggle = document.getElementById('btn-hud-toggle');
const btnHudRestore = document.getElementById('btn-hud-restore');
const themeGrid = document.getElementById('theme-grid');
const trackList = document.getElementById('track-list');
const volumeSlider = document.getElementById('volume-slider');
const webcamVideo = document.getElementById('webcam-video');
const handCanvas = document.getElementById('hand-canvas');
const cameraPlaceholder = document.getElementById('camera-placeholder');
const cameraStatus = document.getElementById('camera-status');
const detectedBadge = document.getElementById('detected-badge');
const gestureDock = document.getElementById('gesture-dock');
const gestureToast = document.getElementById('gesture-toast');
const toastEmoji = document.getElementById('toast-emoji');
const toastTitle = document.getElementById('toast-title');
const toastDesc = document.getElementById('toast-desc');

// Core Engines
const scene = new ChristmasTreeScene(canvasContainer);
const audio = new ChristmasAudioEngine();

let toastTimer = null;
let isFocusStar = false;
let isPointMode = false;

function showToast(emoji, title, desc, duration = 2600) {
  toastEmoji.textContent = emoji;
  toastTitle.textContent = title;
  toastDesc.textContent = desc;
  gestureToast.classList.add('show');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    gestureToast.classList.remove('show');
  }, duration);
}

let activePosture = 'FIST';

function setActiveGestureButton(gestureName) {
  const isOneShot = gestureName === 'VICTORY' || gestureName === 'THUMBS_UP';
  if (!isOneShot) {
    activePosture = gestureName;
  }
  gestureDock.querySelectorAll('.gesture-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.gesture === (isOneShot ? gestureName : activePosture));
  });
  if (isOneShot) {
    setTimeout(() => {
      gestureDock.querySelectorAll('.gesture-btn').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.gesture === activePosture);
      });
    }, 650);
  }
}

function updateThemeUI(themeKey) {
  themeGrid.querySelectorAll('.theme-chip').forEach((chip) => {
    chip.classList.toggle('active', chip.dataset.theme === themeKey);
  });
}

function updateMusicUI() {
  if (audio.isPlaying) {
    btnMusic.classList.add('active');
    musicIcon.textContent = '⏸️';
    musicLabel.textContent = '暂停音乐';
  } else {
    btnMusic.classList.remove('active');
    musicIcon.textContent = '🎵';
    musicLabel.textContent = '播放圣诞音乐';
  }
  trackList.querySelectorAll('.track-item').forEach((item) => {
    const idx = Number(item.dataset.track);
    item.classList.toggle('active', idx === audio.currentTrackIndex);
    item.classList.toggle('playing', idx === audio.currentTrackIndex && audio.isPlaying);
  });
}

/** Unified Gesture Action Dispatcher (used by Camera, Buttons, and Keyboard) */
function executeGesture(gestureName, { fromCamera = false } = {}) {
  const meta = GESTURE_META[gestureName];
  if (!meta) return;

  setActiveGestureButton(gestureName);

  switch (gestureName) {
    case 'OPEN_PALM':
      isFocusStar = false;
      isPointMode = false;
      scene.setFocusStar(false);
      scene.setExploded(true);
      scene.rotYVelocity = 0.36;
      audio.playSparkleChime(true);
      showToast(meta.emoji, meta.title, meta.desc);
      break;

    case 'FIST':
      isFocusStar = false;
      isPointMode = false;
      scene.setFocusStar(false);
      scene.setExploded(false);
      scene.rotYVelocity = 0.24;
      audio.playSparkleChime(false);
      showToast(meta.emoji, meta.title, meta.desc);
      break;

    case 'POINT':
      isPointMode = true;
      isFocusStar = false;
      scene.setFocusStar(false);
      scene.rotYVelocity = 0.95;
      audio.playSparkleChime(true);
      showToast(meta.emoji, meta.title, meta.desc);
      break;

    case 'VICTORY': {
      const nextKey = scene.cycleTheme();
      updateThemeUI(nextKey);
      audio.playSparkleChime(true);
      showToast(meta.emoji, `主题切换：${THEMES[nextKey].name}`, meta.desc);
      break;
    }

    case 'PINCH':
      isFocusStar = fromCamera ? true : !isFocusStar;
      scene.setExploded(false);
      scene.setFocusStar(isFocusStar);
      if (!isFocusStar) setActiveGestureButton('FIST');
      audio.playSparkleChime(isFocusStar);
      showToast(
        meta.emoji,
        isFocusStar ? meta.title : '恢复全景视角',
        isFocusStar ? meta.desc : '回到完整圣诞树全景观赏视角'
      );
      break;

    case 'THUMBS_UP':
      scene.launchFireworks(4);
      audio.playFireworkBurst();
      showToast(meta.emoji, meta.title, meta.desc);
      break;
  }
}

// Hand Gesture Controller
const gestureCtrl = new HandGestureController({
  videoEl: webcamVideo,
  canvasEl: handCanvas,
  onStatus: (state, text) => {
    cameraStatus.textContent = text;
    cameraStatus.className = 'status-pill';
    if (state === 'live') {
      cameraStatus.classList.add('live');
      cameraPlaceholder.classList.add('hidden');
      detectedBadge.classList.add('visible');
      btnCamera.classList.add('active');
      cameraBtnLabel.textContent = '关闭手势识别';
    } else if (state === 'loading') {
      cameraStatus.classList.add('loading');
      cameraBtnLabel.textContent = '正在加载模型...';
    } else {
      cameraPlaceholder.classList.remove('hidden');
      detectedBadge.classList.remove('visible');
      btnCamera.classList.remove('active');
      cameraBtnLabel.textContent = '开启手势识别';
    }
  },
  onHandMove: (hand) => {
    if (!hand) {
      detectedBadge.textContent = '请将手掌举到镜头前...';
      return;
    }
    scene.steerByHand(hand.normX, hand.normY);
    if (hand.gesture === 'POINT' || hand.gesture === 'OPEN_PALM') {
      scene.emitMagicTrail(hand.tipNdcX, hand.tipNdcY);
    }
    if (hand.gesture && GESTURE_META[hand.gesture]) {
      const m = GESTURE_META[hand.gesture];
      detectedBadge.textContent = `${m.emoji} 识别到：${m.title.split(' · ')[0]}`;
    } else {
      detectedBadge.textContent = '🖐️ 手掌追踪中...';
    }
  },
  onGesture: (gestureName) => {
    executeGesture(gestureName, { fromCamera: true });
  },
});

// UI Event Listeners
btnCamera.addEventListener('click', async () => {
  if (gestureCtrl.active) {
    gestureCtrl.stop();
    showToast('📷', '摄像头已关闭', '您仍可使用鼠标或下方手势按钮互动');
    return;
  }
  try {
    await gestureCtrl.start();
    showToast('🖐️', '手势魔法已激活！', '试试张开手掌、握拳、比耶或竖起大拇指');
  } catch (err) {
    console.warn('Camera start failed:', err);
    showToast(
      '⚠️',
      '无法开启摄像头',
      `${err.message || '请检查摄像头权限'}，可直接使用下方手势按钮体验！`,
      3600
    );
  }
});

btnMusic.addEventListener('click', () => {
  audio.toggle();
  updateMusicUI();
});

trackList.addEventListener('click', (e) => {
  const item = e.target.closest('.track-item');
  if (!item) return;
  const idx = Number(item.dataset.track);
  audio.playTrack(idx);
  updateMusicUI();
});

volumeSlider.addEventListener('input', (e) => {
  audio.setVolume(Number(e.target.value) / 100);
});

themeGrid.addEventListener('click', (e) => {
  const chip = e.target.closest('.theme-chip');
  if (!chip) return;
  const key = chip.dataset.theme;
  scene.setTheme(key);
  updateThemeUI(key);
  audio.playSparkleChime(true);
  showToast('🎨', `主题切换：${THEMES[key].name}`, '梦幻圣诞光影已刷新');
});

gestureDock.addEventListener('click', (e) => {
  const btn = e.target.closest('.gesture-btn');
  if (!btn) return;
  executeGesture(btn.dataset.gesture);
});

btnCodeAura.addEventListener('click', () => {
  const next = !scene.codeAuraVisible;
  scene.setCodeAuraVisible(next);
  btnCodeAura.classList.toggle('active', next);
});

function toggleHud(hide) {
  document.body.classList.toggle('hud-hidden', hide);
  btnHudRestore.classList.toggle('hidden', !hide);
}

btnHudToggle.addEventListener('click', () => toggleHud(true));
btnHudRestore.addEventListener('click', () => toggleHud(false));

// Mouse & Wheel Interactive Fallback + Magic Wand Trail
let isDragging = false;
let prevPointerX = 0;
let prevPointerY = 0;

canvasContainer.addEventListener('pointerdown', (e) => {
  isDragging = true;
  prevPointerX = e.clientX;
  prevPointerY = e.clientY;
});

window.addEventListener('pointerup', () => {
  isDragging = false;
});

canvasContainer.addEventListener('pointermove', (e) => {
  const ndcX = (e.clientX / window.innerWidth) * 2 - 1;
  const ndcY = -(e.clientY / window.innerHeight) * 2 + 1;

  if (isDragging || isPointMode) {
    scene.emitMagicTrail(ndcX, ndcY);
  }

  if (isDragging) {
    const dx = e.clientX - prevPointerX;
    const dy = e.clientY - prevPointerY;
    prevPointerX = e.clientX;
    prevPointerY = e.clientY;
    scene.rootGroup.rotation.y += dx * 0.008;
    scene.targetRotXOffset = Math.max(-0.4, Math.min(0.4, scene.targetRotXOffset + dy * 0.002));
  } else if (!gestureCtrl.active) {
    scene.windTargetX = ndcX * 1.4;
  }
});

canvasContainer.addEventListener('dblclick', () => {
  executeGesture('THUMBS_UP');
});

canvasContainer.addEventListener(
  'wheel',
  (e) => {
    e.preventDefault();
    scene.setZoom(scene.zoomTarget + e.deltaY * 0.01);
  },
  { passive: false }
);

// Keyboard Shortcuts
window.addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT') return;
  switch (e.key.toLowerCase()) {
    case '1':
      executeGesture('OPEN_PALM');
      break;
    case '2':
      executeGesture('FIST');
      break;
    case '3':
      executeGesture('POINT');
      break;
    case '4':
      executeGesture('VICTORY');
      break;
    case '5':
      executeGesture('PINCH');
      break;
    case '6':
      executeGesture('THUMBS_UP');
      break;
    case ' ':
      e.preventDefault();
      audio.toggle();
      updateMusicUI();
      break;
    case 'c':
      btnCamera.click();
      break;
    case 'h':
      toggleHud(!document.body.classList.contains('hud-hidden'));
      break;
  }
});

// Main Animation Loop
let lastTime = performance.now();
function animate(now) {
  const dt = Math.min((now - lastTime) / 1000, 0.05);
  lastTime = now;
  const energy = audio.sampleEnergy(dt);
  scene.update(energy);
  requestAnimationFrame(animate);
}
requestAnimationFrame(animate);

// Welcome Toast
setTimeout(() => {
  showToast('🎄', 'Merry Christmas!', '点击播放圣诞音乐，或开启摄像头体验手势魔法 ✨', 3600);
}, 500);
