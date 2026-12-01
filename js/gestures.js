/**
 * Real-Time Webcam Hand Gesture Recognizer (MediaPipe Hands)
 * Lazy-loaded on demand so page startup is instant.
 */

const HAND_CONNECTIONS = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [17, 18], [18, 19], [19, 20],
  [0, 17],
];

const MEDIAPIPE_VERSION = '0.4.1675469240';
const MEDIAPIPE_CDN = `https://cdn.jsdelivr.net/npm/@mediapipe/hands@${MEDIAPIPE_VERSION}`;

function loadScriptOnce(src) {
  return new Promise((resolve, reject) => {
    if (document.querySelector(`script[src="${src}"]`)) {
      resolve();
      return;
    }
    const script = document.createElement('script');
    script.src = src;
    script.crossOrigin = 'anonymous';
    script.onload = () => resolve();
    script.onerror = () => reject(new Error(`无法加载手势模型脚本: ${src}`));
    document.head.appendChild(script);
  });
}

function dist2D(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.hypot(dx, dy);
}

export class HandGestureController {
  constructor({ videoEl, canvasEl, onGesture, onHandMove, onStatus }) {
    this.videoEl = videoEl;
    this.canvasEl = canvasEl;
    this.ctx = canvasEl.getContext('2d');
    this.onGesture = onGesture;
    this.onHandMove = onHandMove;
    this.onStatus = onStatus;

    this.active = false;
    this.stream = null;
    this.hands = null;
    this.rafId = null;
    this.isSending = false;

    // Stability & debouncing
    this.candidateGesture = null;
    this.candidateFrames = 0;
    this.lastTriggeredGesture = null;
    this.lastTriggerTime = 0;
  }

  async start() {
    if (this.active) return;
    this.onStatus?.('loading', '加载模型中...');

    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('当前浏览器不支持摄像头访问');
      }

      // 1. Load MediaPipe Hands script
      await loadScriptOnce(`${MEDIAPIPE_CDN}/hands.js`);
      if (typeof window.Hands !== 'function') {
        throw new Error('MediaPipe Hands 初始化失败');
      }

      // 2. Request webcam
      this.stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 320 }, height: { ideal: 240 }, facingMode: 'user' },
        audio: false,
      });
      this.videoEl.srcObject = this.stream;
      await this.videoEl.play();

      // 3. Configure MediaPipe Hands
      if (!this.hands) {
        this.hands = new window.Hands({
          locateFile: (file) => `${MEDIAPIPE_CDN}/${file}`,
        });
        this.hands.setOptions({
          maxNumHands: 1,
          modelComplexity: 1,
          minDetectionConfidence: 0.68,
          minTrackingConfidence: 0.62,
        });
        this.hands.onResults((results) => this._handleResults(results));
      }

      this.active = true;
      this.onStatus?.('live', '手势追踪中');
      this._loop();
    } catch (err) {
      this.stop();
      throw err;
    }
  }

  stop() {
    this.active = false;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.stream) {
      this.stream.getTracks().forEach((t) => t.stop());
      this.stream = null;
    }
    if (this.videoEl) {
      this.videoEl.srcObject = null;
    }
    this.ctx.clearRect(0, 0, this.canvasEl.width, this.canvasEl.height);
    this.onStatus?.('idle', '未开启');
  }

  _loop() {
    if (!this.active) return;
    if (this.videoEl.readyState >= 2 && !this.isSending && this.hands) {
      this.isSending = true;
      this.hands
        .send({ image: this.videoEl })
        .catch(() => {})
        .finally(() => {
          this.isSending = false;
        });
    }
    this.rafId = requestAnimationFrame(() => this._loop());
  }

  _handleResults(results) {
    const w = this.canvasEl.width;
    const h = this.canvasEl.height;
    this.ctx.clearRect(0, 0, w, h);

    const landmarks = results?.multiHandLandmarks?.[0];
    if (!landmarks) {
      this.candidateGesture = null;
      this.candidateFrames = 0;
      this.onHandMove?.(null);
      return;
    }

    this._drawSkeleton(landmarks, w, h);

    // Palm center & index tip (mirrored x for natural interaction)
    const palm = landmarks[9];
    const indexTip = landmarks[8];
    const normX = (0.5 - palm.x) * 2; // -1 (left) to +1 (right)
    const normY = (0.5 - palm.y) * 2; // -1 (bottom) to +1 (top)
    const tipNdcX = (0.5 - indexTip.x) * 2;
    const tipNdcY = (0.5 - indexTip.y) * 2;

    const gesture = this._classifyGesture(landmarks);

    this.onHandMove?.({
      normX,
      normY,
      tipNdcX,
      tipNdcY,
      gesture,
    });

    // Stability filter
    if (gesture && gesture === this.candidateGesture) {
      this.candidateFrames += 1;
    } else {
      this.candidateGesture = gesture;
      this.candidateFrames = 1;
    }

    const now = performance.now();
    const isDiscrete = gesture === 'VICTORY' || gesture === 'THUMBS_UP';
    const requiredFrames = isDiscrete ? 5 : 4;
    const cooldownMs = isDiscrete ? 1300 : 450;

    if (
      gesture &&
      this.candidateFrames >= requiredFrames &&
      (gesture !== this.lastTriggeredGesture || (isDiscrete && now - this.lastTriggerTime > cooldownMs))
    ) {
      this.lastTriggeredGesture = gesture;
      this.lastTriggerTime = now;
      this.onGesture?.(gesture);
    }
  }

  _classifyGesture(lm) {
    const wrist = lm[0];
    const thumbTip = lm[4];
    const thumbIP = lm[3];
    const indexMCP = lm[5];
    const indexPIP = lm[6];
    const indexTip = lm[8];
    const middlePIP = lm[10];
    const middleTip = lm[12];
    const ringPIP = lm[14];
    const ringTip = lm[16];
    const pinkyPIP = lm[18];
    const pinkyTip = lm[20];

    const indexUp = indexTip.y < indexPIP.y - 0.025;
    const middleUp = middleTip.y < middlePIP.y - 0.025;
    const ringUp = ringTip.y < ringPIP.y - 0.025;
    const pinkyUp = pinkyTip.y < pinkyPIP.y - 0.025;

    const indexCurled = indexTip.y > indexPIP.y + 0.01;
    const middleCurled = middleTip.y > middlePIP.y + 0.01;
    const ringCurled = ringTip.y > ringPIP.y + 0.01;
    const pinkyCurled = pinkyTip.y > pinkyPIP.y + 0.01;

    // 1. Pinch (thumb tip & index tip touching)
    const pinchDist = dist2D(thumbTip, indexTip);
    const palmSize = Math.max(0.08, dist2D(wrist, lm[9]));
    if (pinchDist / palmSize < 0.28 && middleUp) {
      return 'PINCH';
    }

    // 2. Thumbs Up (thumb strongly up, 4 fingers curled)
    const thumbUp = thumbTip.y < thumbIP.y - 0.03 && thumbTip.y < indexMCP.y - 0.035;
    if (thumbUp && indexCurled && middleCurled && ringCurled && pinkyCurled) {
      return 'THUMBS_UP';
    }

    // 3. Open Palm (all 4 fingers clearly extended)
    if (indexUp && middleUp && ringUp && pinkyUp) {
      return 'OPEN_PALM';
    }

    // 4. Victory / Peace (index + middle up, ring + pinky curled)
    if (indexUp && middleUp && ringCurled && pinkyCurled) {
      return 'VICTORY';
    }

    // 5. Point (only index up)
    if (indexUp && middleCurled && ringCurled && pinkyCurled) {
      return 'POINT';
    }

    // 6. Fist (all 4 fingers curled)
    if (indexCurled && middleCurled && ringCurled && pinkyCurled) {
      return 'FIST';
    }

    return null;
  }

  _drawSkeleton(lm, w, h) {
    const ctx = this.ctx;
    ctx.save();
    ctx.strokeStyle = 'rgba(109, 242, 255, 0.85)';
    ctx.lineWidth = 2;
    ctx.shadowColor = '#6df2ff';
    ctx.shadowBlur = 8;

    for (const [a, b] of HAND_CONNECTIONS) {
      ctx.beginPath();
      ctx.moveTo(lm[a].x * w, lm[a].y * h);
      ctx.lineTo(lm[b].x * w, lm[b].y * h);
      ctx.stroke();
    }

    for (let i = 0; i < lm.length; i++) {
      const isTip = i === 4 || i === 8 || i === 12 || i === 16 || i === 20;
      ctx.fillStyle = isTip ? '#ffd479' : '#ffffff';
      ctx.beginPath();
      ctx.arc(lm[i].x * w, lm[i].y * h, isTip ? 4 : 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
