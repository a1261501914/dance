import {
  FilesetResolver,
  PoseLandmarker
} from "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision/vision_bundle.mjs";

const canvas = document.getElementById("stage");
const ctx = canvas.getContext("2d", { alpha: false });
const video = document.getElementById("source");
const statusEl = document.getElementById("status");

const POINT_IDS = {
  leftShoulder: 11,
  rightShoulder: 12,
  leftElbow: 13,
  rightElbow: 14,
  leftWrist: 15,
  rightWrist: 16,
  leftHip: 23,
  rightHip: 24,
  leftKnee: 25,
  rightKnee: 26,
  leftAnkle: 27,
  rightAnkle: 28
};

const CONNECTIONS = [
  ["leftShoulder", "rightShoulder"],
  ["leftShoulder", "leftElbow"],
  ["leftElbow", "leftWrist"],
  ["rightShoulder", "rightElbow"],
  ["rightElbow", "rightWrist"],
  ["leftShoulder", "leftHip"],
  ["rightShoulder", "rightHip"],
  ["leftHip", "rightHip"],
  ["leftHip", "leftKnee"],
  ["leftKnee", "leftAnkle"],
  ["rightHip", "rightKnee"],
  ["rightKnee", "rightAnkle"]
];

const POINT_NAMES = Object.keys(POINT_IDS);
const MAX_DPR = 1.5;
const DETECT_INTERVAL = 33;
const MIN_VISIBILITY = 0.42;
const ORBIT_SEEDS = POINT_NAMES.reduce((acc, name, index) => {
  acc[name] = 0.75 + index * 0.64;
  return acc;
}, {});

let poseLandmarker = null;
let stream = null;
let lastDetectionAt = 0;
let lastFrameTime = 0;
let isPoseVisible = false;
let audioContext = null;
let padMasterGain = null;
let padMotionGain = null;
let padFilter = null;
let padOscillators = [];
let isAudioReady = false;
let isAudioUnlocked = false;

const points = POINT_NAMES.reduce((acc, name) => {
  acc[name] = {
    x: 0,
    y: 0,
    targetX: 0,
    targetY: 0,
    prevX: 0,
    prevY: 0,
    speed: 0,
    visible: 0,
    tracked: false,
    seeded: false
  };
  return acc;
}, {});

const AUDIO_CONFIG = {
  baseFrequency: 68,
  frequencyRange: 220,
  baseGain: 0.018,
  gainRange: 0.12,
  filterBase: 420,
  filterRange: 1500
};

function setStatus(text) {
  if (statusEl.textContent !== text) {
    statusEl.textContent = text;
  }
}

function createPadSynth() {
  if (isAudioReady) {
    return;
  }

  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) {
    return;
  }

  audioContext = new AudioContextClass();
  padMasterGain = audioContext.createGain();
  padMotionGain = audioContext.createGain();
  padFilter = audioContext.createBiquadFilter();

  padFilter.type = "lowpass";
  padFilter.frequency.value = AUDIO_CONFIG.filterBase;
  padFilter.Q.value = 0.7;

  padMasterGain.gain.value = AUDIO_CONFIG.baseGain;
  padMotionGain.gain.value = 0;

  const oscSettings = [
    { type: "sawtooth", detune: -7 },
    { type: "triangle", detune: 7 }
  ];

  padOscillators = oscSettings.map((setting) => {
    const oscillator = audioContext.createOscillator();
    const voiceGain = audioContext.createGain();

    oscillator.type = setting.type;
    oscillator.frequency.value = AUDIO_CONFIG.baseFrequency;
    oscillator.detune.value = setting.detune;
    voiceGain.gain.value = 0.5;

    oscillator.connect(voiceGain);
    voiceGain.connect(padFilter);
    oscillator.start();

    return { oscillator, voiceGain };
  });

  padFilter.connect(padMotionGain);
  padMotionGain.connect(padMasterGain);
  padMasterGain.connect(audioContext.destination);

  isAudioReady = true;
}

async function unlockAudio() {
  createPadSynth();

  if (!audioContext) {
    return;
  }

  if (audioContext.state === "suspended") {
    await audioContext.resume();
  }

  isAudioUnlocked = audioContext.state === "running";
}

function setupAudioUnlock() {
  const unlock = async () => {
    try {
      await unlockAudio();
      if (isAudioUnlocked) {
        window.removeEventListener("pointerdown", unlock);
        window.removeEventListener("keydown", unlock);
        window.removeEventListener("touchstart", unlock);
      }
    } catch (error) {
      console.warn("音频启动失败", error);
    }
  };

  window.addEventListener("pointerdown", unlock, { passive: true });
  window.addEventListener("keydown", unlock);
  window.addEventListener("touchstart", unlock, { passive: true });
}

function getWristMotionSpeed() {
  const leftWrist = points.leftWrist;
  const rightWrist = points.rightWrist;
  const leftSpeed = leftWrist.tracked
    ? Math.hypot(leftWrist.x - leftWrist.prevX, leftWrist.y - leftWrist.prevY)
    : 0;
  const rightSpeed = rightWrist.tracked
    ? Math.hypot(rightWrist.x - rightWrist.prevX, rightWrist.y - rightWrist.prevY)
    : 0;
  return {
    left: leftSpeed,
    right: rightSpeed,
    combined: leftSpeed + rightSpeed
  };
}

function updateAudio() {
  if (!isAudioUnlocked || !audioContext || !padFilter || !padMotionGain) {
    return;
  }

  const { left, right, combined } = getWristMotionSpeed();
  const now = audioContext.currentTime;
  const motionLevel = Math.min(1, combined / 38);
  const frequency = AUDIO_CONFIG.baseFrequency + motionLevel * AUDIO_CONFIG.frequencyRange;
  const gain = AUDIO_CONFIG.baseGain + motionLevel * AUDIO_CONFIG.gainRange;
  const filterFrequency = AUDIO_CONFIG.filterBase + motionLevel * AUDIO_CONFIG.filterRange;

  for (const voice of padOscillators) {
    voice.oscillator.frequency.setTargetAtTime(frequency, now, 0.12);
  }

  const stereoDrift = Math.min(18, (right - left) * 1.8);
  if (padOscillators[0]) {
    padOscillators[0].oscillator.detune.setTargetAtTime(-7 - stereoDrift, now, 0.16);
  }
  if (padOscillators[1]) {
    padOscillators[1].oscillator.detune.setTargetAtTime(7 + stereoDrift, now, 0.16);
  }

  padMotionGain.gain.setTargetAtTime(gain, now, 0.14);
  padFilter.frequency.setTargetAtTime(filterFrequency, now, 0.18);
}

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
  const width = Math.max(1, Math.floor(window.innerWidth * dpr));
  const height = Math.max(1, Math.floor(window.innerHeight * dpr));

  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.scale(dpr, dpr);
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, window.innerWidth, window.innerHeight);
}

async function createPoseLandmarker() {
  setStatus("加载识别模型");

  const vision = await FilesetResolver.forVisionTasks(
    "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision/wasm"
  );

  poseLandmarker = await PoseLandmarker.createFromOptions(vision, {
    baseOptions: {
      modelAssetPath:
        "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/latest/pose_landmarker_lite.task"
    },
    runningMode: "VIDEO",
    numPoses: 1,
    minPoseDetectionConfidence: 0.55,
    minPosePresenceConfidence: 0.55,
    minTrackingConfidence: 0.6
  });
}

async function openStream(deviceId) {
  if (stream) {
    stream.getTracks().forEach((track) => track.stop());
  }

  const constraints = {
    audio: false,
    video: deviceId
      ? {
          deviceId: { exact: deviceId },
          width: { ideal: 960 },
          height: { ideal: 540 },
          frameRate: { ideal: 30, max: 30 }
        }
      : {
          width: { ideal: 960 },
          height: { ideal: 540 },
          frameRate: { ideal: 30, max: 30 }
        }
  };

  stream = await navigator.mediaDevices.getUserMedia(constraints);
  video.srcObject = stream;
  await video.play();
}

async function connectCamera() {
  setStatus("请求摄像头权限");
  await openStream();

  if (!navigator.mediaDevices?.enumerateDevices) {
    return;
  }

  const devices = await navigator.mediaDevices.enumerateDevices();
  const preferredDevice = devices.find((device) => (
    device.kind === "videoinput" && /droid\s*cam/i.test(device.label)
  ));
  const currentTrack = stream?.getVideoTracks?.()[0];

  if (
    preferredDevice &&
    currentTrack &&
    currentTrack.label !== preferredDevice.label
  ) {
    setStatus("切换到 DroidCam");
    try {
      await openStream(preferredDevice.deviceId);
    } catch (error) {
      console.warn("切换 DroidCam 失败，继续使用默认视频源", error);
      await openStream();
    }
  }
}

function updateTargets(landmarks) {
  let trackedCount = 0;

  for (const name of POINT_NAMES) {
    const id = POINT_IDS[name];
    const landmark = landmarks?.[id];
    const point = points[name];
    const visible = landmark && (landmark.visibility ?? 1) > MIN_VISIBILITY;

    point.tracked = Boolean(visible);

    if (visible) {
      point.targetX = (1 - landmark.x) * window.innerWidth;
      point.targetY = landmark.y * window.innerHeight;
      trackedCount += 1;
    }
  }

  isPoseVisible = trackedCount >= 4;
  setStatus(isPoseVisible ? "实时跟踪中" : "等待入场");
}

function stepPoints(delta) {
  const smoothing = Math.min(0.34, 0.18 + delta * 8);

  for (const name of POINT_NAMES) {
    const point = points[name];

    if (point.tracked) {
      if (!point.seeded) {
        point.x = point.targetX;
        point.y = point.targetY;
        point.prevX = point.targetX;
        point.prevY = point.targetY;
        point.seeded = true;
      }

      const previousX = point.x;
      const previousY = point.y;
      const nextX = point.x + (point.targetX - point.x) * smoothing;
      const nextY = point.y + (point.targetY - point.y) * smoothing;
      const motion = Math.hypot(nextX - previousX, nextY - previousY);

      point.prevX = previousX;
      point.prevY = previousY;
      point.x = nextX;
      point.y = nextY;
      point.speed = point.speed * 0.72 + motion * 0.28;
      point.visible = Math.min(1, point.visible + 0.12);
    } else {
      point.speed *= 0.88;
      point.visible *= 0.9;
    }
  }
}

function getMidPoint(nameA, nameB) {
  const pointA = points[nameA];
  const pointB = points[nameB];
  const alpha = Math.min(pointA.visible, pointB.visible);

  return {
    x: (pointA.x + pointB.x) * 0.5,
    y: (pointA.y + pointB.y) * 0.5,
    visible: alpha,
    speed: (pointA.speed + pointB.speed) * 0.5
  };
}

function getParticlePalette(name) {
  if (name.includes("left")) {
    return [312, 14];
  }

  if (name.includes("right")) {
    return [188, 258];
  }

  return [46, 132];
}

function drawParticle(x, y, size, hue, alpha, blur = 12) {
  ctx.save();
  ctx.shadowColor = `hsla(${hue}, 100%, 72%, ${Math.min(0.95, alpha * 0.95)})`;
  ctx.shadowBlur = blur;
  ctx.fillStyle = `hsla(${hue}, 100%, 70%, ${alpha})`;
  ctx.beginPath();
  ctx.arc(x, y, size, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawParticleSegment(fromName, toName, time, hueA, hueB, densityBoost = 1) {
  const from = points[fromName];
  const to = points[toName];
  const alpha = Math.min(from.visible, to.visible);

  if (alpha < 0.08) {
    return;
  }

  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const length = Math.hypot(dx, dy);

  if (length < 6) {
    return;
  }

  const nx = -dy / length;
  const ny = dx / length;
  const speedFactor = Math.min(1.5, (from.speed + to.speed) * 0.045);
  const breath = 0.82 + 0.18 * Math.sin(time * 0.0024 + ORBIT_SEEDS[fromName]);
  const spread = (2.8 + speedFactor * 2.6) * breath;
  const count = Math.max(24, Math.floor((length / 5.2) * densityBoost));

  for (let i = 0; i < count; i += 1) {
    const t = count === 1 ? 0 : i / (count - 1);
    const baseX = from.x + dx * t;
    const baseY = from.y + dy * t;
    const wave = Math.sin(time * 0.004 + t * 10 + ORBIT_SEEDS[toName]) * spread;
    const drift = Math.cos(time * 0.0032 + t * 16 + ORBIT_SEEDS[fromName]) * spread * 0.6;
    const x = baseX + nx * wave + dx / length * drift * 0.3;
    const y = baseY + ny * wave + dy / length * drift * 0.3;
    const hue = hueA + (hueB - hueA) * t + Math.sin(time * 0.002 + i) * 5;
    const size = 0.9 + alpha * 0.85 + speedFactor * 0.6;
    const particleAlpha = 0.12 + alpha * 0.24;

    drawParticle(x, y, size, hue, particleAlpha, 10 + speedFactor * 6);

    if (i % 3 === 0) {
      const side = i % 2 === 0 ? 1 : -1;
      drawParticle(
        x + nx * side * (1.2 + spread * 0.35),
        y + ny * side * (1.2 + spread * 0.35),
        size * 0.68,
        hue + 18,
        particleAlpha * 0.78,
        8
      );
    }
  }
}

function drawParticleCurve(pointsList, time, hueA, hueB, densityBoost = 1) {
  for (let i = 0; i < pointsList.length - 1; i += 1) {
    drawParticleSegment(pointsList[i], pointsList[i + 1], time, hueA, hueB, densityBoost);
  }
}

function drawHeadParticles(time) {
  const leftShoulder = points.leftShoulder;
  const rightShoulder = points.rightShoulder;
  const shoulderAlpha = Math.min(leftShoulder.visible, rightShoulder.visible);

  if (shoulderAlpha < 0.1) {
    return;
  }

  const shoulderMid = getMidPoint("leftShoulder", "rightShoulder");
  const hipMid = getMidPoint("leftHip", "rightHip");
  const shoulderWidth = Math.max(24, Math.hypot(
    rightShoulder.x - leftShoulder.x,
    rightShoulder.y - leftShoulder.y
  ));
  const torsoHeight = hipMid.visible > 0.05
    ? Math.max(shoulderWidth * 0.85, Math.abs(hipMid.y - shoulderMid.y))
    : shoulderWidth * 1.35;
  const rx = Math.max(26, Math.min(shoulderWidth * 0.4, torsoHeight * 0.28));
  const ry = rx * 1.16;
  const cx = shoulderMid.x;
  const cy = shoulderMid.y - ry * 1.45;
  const breath = 0.9 + 0.1 * Math.sin(time * 0.0023);
  const count = Math.max(42, Math.floor((rx + ry) * 1.35));

  for (let i = 0; i < count; i += 1) {
    const t = i / count;
    const angle = -Math.PI * 0.08 + t * Math.PI * 2.16;
    const x = cx + Math.cos(angle) * rx * breath;
    const y = cy + Math.sin(angle) * ry * breath;
    const normalX = Math.cos(angle);
    const normalY = Math.sin(angle);
    const flutter = 1.4 + 1.8 * Math.sin(time * 0.004 + t * 18);
    const hue = 24 + t * 280;
    const alpha = 0.16 + shoulderAlpha * 0.22;

    drawParticle(
      x + normalX * flutter,
      y + normalY * flutter,
      1.2 + shoulderAlpha * 0.7,
      hue,
      alpha,
      12
    );

    if (i % 2 === 0) {
      drawParticle(
        x - normalX * flutter * 0.85,
        y - normalY * flutter * 0.85,
        0.82 + shoulderAlpha * 0.45,
        hue + 24,
        alpha * 0.72,
        8
      );
    }
  }

  const neckCount = Math.max(12, Math.floor(shoulderWidth / 3.4));
  for (let i = 0; i < neckCount; i += 1) {
    const t = i / Math.max(1, neckCount - 1);
    const sway = Math.sin(time * 0.003 + t * 8) * 2.2;
    drawParticle(
      cx - shoulderWidth * 0.08 + sway,
      cy + ry * 0.72 + (shoulderMid.y - cy - ry * 0.72) * t,
      1,
      48 + t * 36,
      0.12 + shoulderAlpha * 0.18,
      8
    );
    drawParticle(
      cx + shoulderWidth * 0.08 - sway,
      cy + ry * 0.72 + (shoulderMid.y - cy - ry * 0.72) * t,
      1,
      176 + t * 28,
      0.12 + shoulderAlpha * 0.18,
      8
    );
  }
}

function drawTorsoParticles(time) {
  const leftShoulder = points.leftShoulder;
  const rightShoulder = points.rightShoulder;
  const leftHip = points.leftHip;
  const rightHip = points.rightHip;
  const alpha = Math.min(
    leftShoulder.visible,
    rightShoulder.visible,
    leftHip.visible,
    rightHip.visible
  );

  if (alpha < 0.08) {
    return;
  }

  drawParticleSegment("leftShoulder", "rightShoulder", time, 322, 188, 1.35);
  drawParticleSegment("leftShoulder", "leftHip", time, 346, 58, 1.18);
  drawParticleSegment("rightShoulder", "rightHip", time, 168, 262, 1.18);
  drawParticleSegment("leftHip", "rightHip", time, 44, 234, 1.35);

  const shoulderMid = getMidPoint("leftShoulder", "rightShoulder");
  const hipMid = getMidPoint("leftHip", "rightHip");
  const torsoAlpha = Math.min(shoulderMid.visible, hipMid.visible);
  const count = Math.max(18, Math.floor(Math.abs(hipMid.y - shoulderMid.y) / 6));

  for (let i = 0; i < count; i += 1) {
    const t = i / Math.max(1, count - 1);
    const x = shoulderMid.x + Math.sin(time * 0.003 + t * 10) * 3.5;
    const y = shoulderMid.y + (hipMid.y - shoulderMid.y) * t;
    drawParticle(
      x,
      y,
      0.92 + torsoAlpha * 0.42,
      36 + t * 190,
      0.08 + torsoAlpha * 0.12,
      7
    );
  }
}

function drawJointClusters(time) {
  for (const name of POINT_NAMES) {
    const point = points[name];

    if (point.visible < 0.05) {
      continue;
    }

    const [hueA, hueB] = getParticlePalette(name);
    const pulse = 0.5 + 0.5 * Math.sin(time * 0.003 + ORBIT_SEEDS[name]);
    const ringRadius = 5 + point.visible * 4.2 + pulse * 2.6;
    const ringCount = 12;

    for (let i = 0; i < ringCount; i += 1) {
      const t = i / ringCount;
      const angle = time * 0.002 + t * Math.PI * 2 + ORBIT_SEEDS[name];
      const hue = hueA + (hueB - hueA) * t;
      drawParticle(
        point.x + Math.cos(angle) * ringRadius,
        point.y + Math.sin(angle) * ringRadius * 0.82,
        0.95 + point.visible * 0.45,
        hue,
        0.14 + point.visible * 0.18,
        8
      );
    }

    drawParticle(
      point.x,
      point.y,
      1.5 + point.visible * 0.8,
      hueA + pulse * 26,
      0.24 + point.visible * 0.22,
      12
    );
  }
}

function drawBodyParticles(time) {
  drawHeadParticles(time);
  drawTorsoParticles(time);
  drawParticleCurve(["leftShoulder", "leftElbow", "leftWrist"], time, 328, 12, 1.25);
  drawParticleCurve(["rightShoulder", "rightElbow", "rightWrist"], time, 172, 256, 1.25);
  drawParticleCurve(["leftHip", "leftKnee", "leftAnkle"], time, 34, 72, 1.2);
  drawParticleCurve(["rightHip", "rightKnee", "rightAnkle"], time, 212, 284, 1.2);
  drawJointClusters(time);
}

function render(time) {
  const fade = isPoseVisible ? 0.2 : 0.34;
  ctx.fillStyle = `rgba(0, 0, 0, ${fade})`;
  ctx.fillRect(0, 0, window.innerWidth, window.innerHeight);
  drawBodyParticles(time);
}

function animate(now) {
  requestAnimationFrame(animate);

  if (!poseLandmarker || video.readyState < 2) {
    ctx.fillStyle = "rgba(0, 0, 0, 0.45)";
    ctx.fillRect(0, 0, window.innerWidth, window.innerHeight);
    return;
  }

  const delta = Math.min(0.1, (now - lastFrameTime || 16.7) / 1000);
  lastFrameTime = now;

  if (now - lastDetectionAt >= DETECT_INTERVAL) {
    const results = poseLandmarker.detectForVideo(video, performance.now());
    updateTargets(results.landmarks?.[0] || null);
    lastDetectionAt = now;
  }

  stepPoints(delta);
  updateAudio();
  render(now);
}

function handleError(error) {
  console.error(error);

  if (!window.isSecureContext) {
    setStatus("需要在 localhost 或 https 环境下访问摄像头");
    return;
  }

  setStatus("摄像头或模型初始化失败");
}

async function init() {
  resize();
  window.addEventListener("resize", resize);
  setupAudioUnlock();

  try {
    await connectCamera();
    await createPoseLandmarker();
    setStatus("等待入场");
    requestAnimationFrame(animate);
  } catch (error) {
    handleError(error);
  }
}

window.addEventListener("pagehide", () => {
  if (stream) {
    stream.getTracks().forEach((track) => track.stop());
  }
  poseLandmarker?.close?.();
  if (audioContext?.state && audioContext.state !== "closed") {
    audioContext.close();
  }
});

init();
