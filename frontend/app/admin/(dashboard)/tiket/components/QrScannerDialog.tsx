"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import jsQR from "jsqr";

type BarcodeDetectorLike = {
  detect: (
    source: HTMLVideoElement | HTMLCanvasElement | ImageBitmap,
  ) => Promise<Array<{ rawValue?: string }>>;
};

type BarcodeDetectorConstructor = new (options?: {
  formats?: string[];
}) => BarcodeDetectorLike;

type QrScannerDialogProps = {
  open: boolean;
  onClose: () => void;
  onDetected: (code: string) => void;
};

export default function QrScannerDialog({
  open,
  onClose,
  onDetected,
}: QrScannerDialogProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<number | null>(null);
  const handledRef = useRef(false);

  const [cameraState, setCameraState] = useState<
    "idle" | "starting" | "active" | "unavailable"
  >("idle");
  const [message, setMessage] = useState<string | null>(null);

  const stopCamera = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const finishWithCode = useCallback(
    (raw: string) => {
      const cleaned = raw.trim();
      if (!cleaned || handledRef.current) return;
      handledRef.current = true;
      stopCamera();
      onDetected(cleaned);
      onClose();
    },
    [onClose, onDetected, stopCamera],
  );

  const startCamera = useCallback(async () => {
    stopCamera();
    setMessage(null);

    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices?.getUserMedia
    ) {
      setCameraState("unavailable");
      setMessage(
        "Browser atau perangkat ini tidak menyediakan akses kamera. Gunakan tombol Pilih Gambar QR di bawah.",
      );
      return;
    }

    setCameraState("starting");

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: "environment" },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });

      streamRef.current = stream;
      const video = videoRef.current;
      if (!video) {
        stopCamera();
        return;
      }

      video.srcObject = stream;
      await video.play();
      setCameraState("active");

      const DetectorCtor = (
        window as unknown as { BarcodeDetector?: BarcodeDetectorConstructor }
      ).BarcodeDetector;
      let nativeDetector: BarcodeDetectorLike | null = null;
      if (DetectorCtor) {
        try {
          nativeDetector = new DetectorCtor({
            formats: ["qr_code", "code_128", "code_39", "ean_13"],
          });
        } catch {
          nativeDetector = null;
        }
      }

      timerRef.current = window.setInterval(async () => {
        if (handledRef.current) return;
        const vid = videoRef.current;
        const canvas = canvasRef.current;
        if (!vid || !canvas || vid.readyState < HTMLMediaElement.HAVE_ENOUGH_DATA) {
          return;
        }

        if (nativeDetector) {
          try {
            const results = await nativeDetector.detect(vid);
            const hit = results.find((r) => r.rawValue?.trim());
            if (hit?.rawValue) {
              finishWithCode(hit.rawValue);
              return;
            }
          } catch {
            // Lanjut ke fallback jsQR di bawah
          }
        }

        const w = vid.videoWidth;
        const h = vid.videoHeight;
        if (w <= 0 || h <= 0) return;

        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        if (!ctx) return;

        ctx.drawImage(vid, 0, 0, w, h);
        const imageData = ctx.getImageData(0, 0, w, h);
        const qr = jsQR(imageData.data, w, h, {
          inversionAttempts: "dontInvert",
        });

        if (qr?.data) {
          finishWithCode(qr.data);
        }
      }, 180);
    } catch {
      setCameraState("unavailable");
      setMessage(
        "Kamera tidak diizinkan atau tidak ditemukan. Anda tetap bisa memilih gambar/screenshot QR tiket.",
      );
    }
  }, [finishWithCode, stopCamera]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      handledRef.current = false;
      if (!dialog.open) {
        dialog.showModal();
      }
      const id = window.setTimeout(() => {
        void startCamera();
      }, 0);
      return () => {
        window.clearTimeout(id);
        stopCamera();
      };
    }

    stopCamera();
    if (dialog.open) {
      dialog.close();
    }
  }, [open, startCamera, stopCamera]);

  async function handleImagePick(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setMessage(null);

    try {
      const bitmap = await createImageBitmap(file);
      const canvas = canvasRef.current;
      if (!canvas) return;

      const maxDim = 1200;
      const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
      const w = Math.max(1, Math.round(bitmap.width * scale));
      const h = Math.max(1, Math.round(bitmap.height * scale));

      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      if (!ctx) return;

      ctx.drawImage(bitmap, 0, 0, w, h);

      const DetectorCtor = (
        window as unknown as { BarcodeDetector?: BarcodeDetectorConstructor }
      ).BarcodeDetector;
      if (DetectorCtor) {
        try {
          const det = new DetectorCtor({
            formats: ["qr_code", "code_128", "code_39", "ean_13"],
          });
          const hits = await det.detect(canvas);
          const found = hits.find((r) => r.rawValue?.trim());
          if (found?.rawValue) {
            finishWithCode(found.rawValue);
            return;
          }
        } catch {
          // Fallback ke jsQR
        }
      }

      const imageData = ctx.getImageData(0, 0, w, h);
      const qr = jsQR(imageData.data, w, h, {
        inversionAttempts: "attemptBoth",
      });

      if (qr?.data) {
        finishWithCode(qr.data);
      } else {
        setMessage(
          "Kode QR / barcode tidak terbaca pada gambar tersebut. Pastikan gambar terang dan tidak terpotong.",
        );
      }
    } catch {
      setMessage("Gagal membaca berkas gambar. Coba gambar lain.");
    }
  }

  return (
    <dialog
      ref={dialogRef}
      onClose={() => {
        stopCamera();
        onClose();
      }}
      aria-labelledby="qr-scanner-dialog-title"
      className="m-auto w-[calc(100%-1.5rem)] max-w-md rounded-xl border border-neutral-200 bg-white p-0 text-left shadow-xl"
    >
      <div className="flex items-center justify-between border-b border-neutral-200 px-4 py-3.5 sm:px-5">
        <div>
          <h1
            id="qr-scanner-dialog-title"
            className="text-sm font-bold text-neutral-900"
          >
            Scan QR / Barcode Tiket
          </h1>
          <p className="mt-0.5 text-xs text-neutral-500">
            Arahkan kamera ke e-tiket pengunjung untuk check-in otomatis.
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup pemindai"
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-neutral-200 text-neutral-500 transition hover:bg-neutral-50 hover:text-neutral-900"
        >
          <svg
            className="h-4 w-4"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
      </div>

      <div className="p-4 sm:p-5">
        <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-neutral-950">
          <video
            ref={videoRef}
            playsInline
            muted
            className={`h-full w-full object-cover ${
              cameraState === "active" ? "opacity-100" : "opacity-0"
            }`}
          />

          {/* Viewfinder frame */}
          {cameraState === "active" ? (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 flex items-center justify-center"
            >
              <div className="h-44 w-44 rounded-2xl border-2 border-white/80 shadow-[0_0_0_9999px_rgba(0,0,0,0.35)]" />
            </div>
          ) : (
            <div className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center text-white">
              {cameraState === "starting" ? (
                <p className="text-xs font-medium text-neutral-300">
                  Menyalakan kamera...
                </p>
              ) : (
                <>
                  <svg
                    className="h-8 w-8 text-neutral-500"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.75"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M4 7V4h3M20 7V4h-3M4 17v3h3M20 17v3h-3M9 9h2v2H9zM13 9h2v2h-2zM9 13h2v2H9zM13 13h2v2h-2z" />
                  </svg>
                  <p className="mt-2.5 text-xs leading-relaxed text-neutral-300">
                    {message ??
                      "Kamera belum aktif. Izinkan akses kamera atau unggah gambar QR tiket."}
                  </p>
                </>
              )}
            </div>
          )}
        </div>

        <canvas ref={canvasRef} className="hidden" aria-hidden="true" />

        {message && cameraState === "active" ? (
          <p
            role="alert"
            className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800"
          >
            {message}
          </p>
        ) : null}

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleImagePick}
            className="hidden"
          />

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-3 py-2 text-xs font-semibold text-neutral-700 transition hover:border-neutral-300 hover:bg-neutral-50"
          >
            <svg
              className="h-3.5 w-3.5 text-neutral-500"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <rect x="3" y="3" width="18" height="18" rx="2" />
              <circle cx="8.5" cy="8.5" r="1.5" />
              <polyline points="21 15 16 10 5 21" />
            </svg>
            Pilih Gambar QR
          </button>

          <div className="flex items-center gap-2">
            {cameraState === "unavailable" ? (
              <button
                type="button"
                onClick={() => void startCamera()}
                className="rounded-lg border border-neutral-200 px-3 py-2 text-xs font-semibold text-neutral-700 transition hover:bg-neutral-50"
              >
                Coba Kamera Lagi
              </button>
            ) : null}

            <button
              type="button"
              onClick={onClose}
              className="rounded-lg bg-neutral-900 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-neutral-800"
            >
              Selesai
            </button>
          </div>
        </div>
      </div>
    </dialog>
  );
}
