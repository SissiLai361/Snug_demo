import { useEffect, useRef, useState } from "react";
import { LANDMARK, measureFromLandmarks, type FitMeasurements } from "@snug/core";

// MediaPipe runtime files. The model downloads once in the browser; all
// processing happens on the device and no image is uploaded.
const WASM_URL = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.3.0/wasm";
const MODEL_URL =
  "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task";
const SAMPLES_NEEDED = 30;

type Status = "idle" | "loading" | "scanning" | "done" | "error";

const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)];
};

const HIGHLIGHT = new Set<number>([
  LANDMARK.noseAlaLeft,
  LANDMARK.noseAlaRight,
  LANDMARK.nasion,
  LANDMARK.subnasale,
  LANDMARK.lowerLip,
  LANDMARK.chin,
  LANDMARK.foreheadTop,
  ...LANDMARK.leftIrisEdges,
  ...LANDMARK.rightIrisEdges,
]);

export function FaceScanner({ onMeasured }: { onMeasured: (m: FitMeasurements) => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stopRef = useRef<() => void>(() => {});
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState("");
  const [live, setLive] = useState<FitMeasurements | null>(null);
  const [count, setCount] = useState(0);

  useEffect(() => () => stopRef.current(), []);

  const start = async () => {
    setStatus("loading");
    setError("");
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error("This browser can’t open the camera here. Use HTTPS or localhost, or enter measurements by hand.");
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
      const { FaceLandmarker, FilesetResolver } = await import("@mediapipe/tasks-vision");
      const fileset = await FilesetResolver.forVisionTasks(WASM_URL);
      const landmarker = await FaceLandmarker.createFromOptions(fileset, {
        baseOptions: { modelAssetPath: MODEL_URL, delegate: "GPU" },
        runningMode: "VIDEO",
        numFaces: 1,
      });

      const video = videoRef.current!;
      video.srcObject = stream;
      await video.play();
      setStatus("scanning");

      const samples: Record<"noseWidthMm" | "noseHeightMm" | "bridgeToLipMm" | "faceHeightMm", number[]> = {
        noseWidthMm: [],
        noseHeightMm: [],
        bridgeToLipMm: [],
        faceHeightMm: [],
      };
      let raf = 0;
      let lastTime = -1;
      let finished = false;

      const stop = () => {
        cancelAnimationFrame(raf);
        stream.getTracks().forEach((t) => t.stop());
        landmarker.close();
      };
      stopRef.current = stop;

      const loop = () => {
        raf = requestAnimationFrame(loop);
        if (video.currentTime === lastTime || video.readyState < 2) return;
        lastTime = video.currentTime;
        const res = landmarker.detectForVideo(video, performance.now());
        const canvas = canvasRef.current!;
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        const ctx = canvas.getContext("2d")!;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        const pts = res.faceLandmarks?.[0];
        if (!pts) return;
        for (let i = 0; i < pts.length; i++) {
          const hi = HIGHLIGHT.has(i);
          ctx.fillStyle = hi ? "#F58F7C" : "rgba(143,184,222,0.75)";
          const r = hi ? 5 : 1.6;
          ctx.beginPath();
          ctx.arc(pts[i].x * canvas.width, pts[i].y * canvas.height, r, 0, Math.PI * 2);
          ctx.fill();
        }
        const m = measureFromLandmarks(pts, canvas.width, canvas.height);
        if (!m || finished) return;
        for (const k of Object.keys(samples) as (keyof typeof samples)[]) samples[k].push(m[k]);
        setLive(m);
        setCount(samples.noseWidthMm.length);
        if (samples.noseWidthMm.length >= SAMPLES_NEEDED) {
          finished = true;
          const med = (k: keyof typeof samples) => Math.round(median(samples[k]) * 10) / 10;
          const result: FitMeasurements = {
            noseWidthMm: med("noseWidthMm"),
            noseHeightMm: med("noseHeightMm"),
            bridgeToLipMm: med("bridgeToLipMm"),
            faceHeightMm: med("faceHeightMm"),
            source: "camera",
          };
          setLive(result);
          setStatus("done");
          setTimeout(stop, 600);
          onMeasured(result);
        }
      };
      loop();
    } catch (e) {
      stopRef.current();
      setStatus("error");
      const msg = (e as Error).message || String(e);
      setError(msg.includes("Permission") || msg.includes("NotAllowed") ? "Camera permission was blocked. Allow it, or enter measurements by hand." : msg);
    }
  };

  return (
    <div className="scanner">
      <div className={`viewport ${status}`}>
        <video ref={videoRef} playsInline muted />
        <canvas ref={canvasRef} />
        {status === "idle" && <p className="viewport-hint">Hold your phone at arm’s length, face straight on, good light.</p>}
        {status === "loading" && <p className="viewport-hint">Loading the face model…</p>}
        {status === "scanning" && <div className="scan-line" />}
      </div>
      {(status === "scanning" || status === "done") && live && (
        <div className="readout">
          <span>Nose width <strong>{live.noseWidthMm.toFixed(0)}</strong></span>
          <span>Nose height <strong>{live.noseHeightMm.toFixed(0)}</strong></span>
          <span>Bridge–lip <strong>{live.bridgeToLipMm.toFixed(0)}</strong></span>
          <span>Face <strong>{live.faceHeightMm.toFixed(0)} mm</strong></span>
          <span className="muted small">{status === "done" ? "Done ✓" : `Hold still… ${count}/${SAMPLES_NEEDED}`}</span>
        </div>
      )}
      {status === "error" && <p className="error">{error}</p>}
      {(status === "idle" || status === "error") && (
        <button className="btn primary" onClick={start}>
          Start face scan
        </button>
      )}
      <p className="muted small">
        Runs on your device; no image leaves it. The iris (about 11.7 mm across) is the ruler. Demo accuracy only.
      </p>
    </div>
  );
}
