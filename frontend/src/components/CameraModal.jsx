import React, { useEffect, useRef, useState } from 'react';
import { Camera, RefreshCw, Upload, X } from 'lucide-react';

export function CameraModal({ isOpen, onClose, onCapture, onFallbackGallery, t }) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const [facingMode, setFacingMode] = useState('environment');
  const [error, setError] = useState('');
  const [isReady, setIsReady] = useState(false);

  const stopStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setIsReady(false);
  };

  useEffect(() => {
    if (!isOpen) {
      stopStream();
      setError('');
      return;
    }

    let cancelled = false;

    const startCamera = async () => {
      stopStream();
      setError('');

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setError(t.cameraUnavailable);
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
          setIsReady(true);
        }
      } catch {
        if (!cancelled) {
          setError(t.cameraPermissionError);
        }
      }
    };

    startCamera();

    return () => {
      cancelled = true;
      stopStream();
    };
  }, [isOpen, facingMode, t.cameraPermissionError, t.cameraUnavailable]);

  if (!isOpen) return null;

  const handleCapture = () => {
    const video = videoRef.current;
    if (!video || !isReady) return;

    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 720;
    canvas.height = video.videoHeight || 540;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const file = new File([blob], `leaf-capture-${Date.now()}.jpg`, {
          type: 'image/jpeg',
        });
        stopStream();
        onCapture(file);
      },
      'image/jpeg',
      0.92
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#091A12]/80 px-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="camera-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-[28px] bg-gradient-to-b from-[#17412D] to-[#102E20] p-4 border border-white/20 shadow-[0_28px_60px_rgba(0,0,0,0.6)] text-white"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-3">
          <div className="flex items-center gap-2">
            <Camera className="h-4 w-4 text-emerald-300" />
            <h3 id="camera-modal-title" className="text-sm font-bold">
              {t.cameraTitle}
            </h3>
          </div>
          <div className="flex items-center gap-1.5">
            {!error && (
              <button
                type="button"
                onClick={() =>
                  setFacingMode((prev) =>
                    prev === 'environment' ? 'user' : 'environment'
                  )
                }
                aria-label={t.flipCamera}
                title={t.flipCamera}
                className="rounded-full bg-white/10 hover:bg-white/20 p-1.5 text-white/90 transition-colors"
              >
                <RefreshCw className="h-4 w-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label={t.close}
              className="rounded-full bg-white/10 hover:bg-white/20 p-1.5 text-white/90 transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {error ? (
          <div className="rounded-2xl bg-[#F7F5EE] p-5 text-center text-stone-800">
            <p className="text-xs font-semibold text-stone-700 leading-relaxed">
              {error}
            </p>
            <button
              type="button"
              onClick={() => {
                onClose();
                onFallbackGallery();
              }}
              className="mt-4 inline-flex items-center gap-2 rounded-full bg-gradient-to-b from-[#A32461] to-[#83194C] px-5 py-2.5 text-xs font-bold text-white shadow-md"
            >
              <Upload className="h-3.5 w-3.5" />
              {t.chooseFromGallery}
            </button>
          </div>
        ) : (
          <div>
            <div className="relative overflow-hidden rounded-2xl bg-black aspect-[4/3] ring-1 ring-white/15">
              <video
                ref={videoRef}
                playsInline
                muted
                autoPlay
                className="h-full w-full object-cover"
              />
              {/* Leaf framing reticle */}
              <div className="pointer-events-none absolute inset-4 border-2 border-dashed border-emerald-300/60 rounded-xl" />
            </div>

            <p className="mt-2.5 text-center text-[11px] text-emerald-100/80">
              {t.cameraHint}
            </p>

            <div className="mt-3.5 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={handleCapture}
                disabled={!isReady}
                className="flex flex-1 items-center justify-center gap-2 rounded-full bg-gradient-to-b from-[#A32461] to-[#83194C] hover:from-[#B1296B] hover:to-[#911F56] py-3 text-sm font-bold text-white shadow-[0_8px_20px_rgba(145,31,86,0.5),inset_0_1px_1px_rgba(255,255,255,0.28)] disabled:opacity-50 transition-all"
              >
                <Camera className="h-4 w-4" />
                {t.capturePhoto}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
