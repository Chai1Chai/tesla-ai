"use client";

import { useEffect, useRef, useState } from "react";

interface TeslaAvatarProps {
  isSpeaking: boolean;
}

export default function TeslaAvatar({ isSpeaking }: TeslaAvatarProps) {
  const [phase, setPhase] = useState<"intro" | "standing" | "idle" | "speaking">("intro");
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Реагируем на начало и окончание речи
  useEffect(() => {
    if (phase === "intro") return;

    if (isSpeaking) {
      setPhase("speaking");
    } else if (phase === "speaking") {
      // Сразу после окончания речи запускаем анимацию ожидания
      setPhase("idle");
    }
  }, [isSpeaking, phase]);

  // Таймер на 1 минуту (60 000 мс) для повторения анимации ожидания
  useEffect(() => {
    if (phase !== "standing") return;

    const timer = setTimeout(() => {
      setPhase("idle");
    }, 60000); // 1 минута = 60 000 миллисекунд

    return () => clearTimeout(timer);
  }, [phase]);

  const videoSrc =
    phase === "intro"
      ? "/intro.mp4"
      : phase === "speaking"
      ? "/speaking.mp4"
      : "/idle.mp4";

  // Отрисовка видео на прозрачный canvas с удалением белого фона и обрезкой вотермарки
    useEffect(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;

    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return;

    let animationFrameId: number;

    const renderFrame = () => {
      if (video.readyState >= 2 && video.videoWidth > 0) {
        // Берём полный размер видео без обрезки краёв
        if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
        }

        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

        const frame = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const data = frame.data;

        for (let i = 0; i < data.length; i += 4) {
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          const brightness = (r + g + b) / 3;

          if (brightness > 242) {
            data[i + 3] = 0;
          } else if (brightness > 220) {
            const alpha = ((242 - brightness) / 22) * 255;
            data[i + 3] = Math.min(data[i + 3], alpha);
          }
        }

        ctx.putImageData(frame, 0, 0);
      }

      animationFrameId = requestAnimationFrame(renderFrame);
    };

    animationFrameId = requestAnimationFrame(renderFrame);

    return () => cancelAnimationFrame(animationFrameId);
  }, []);

  // Управление воспроизведением и паузой при смене фазы
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    if (phase === "standing") {
      // Перематываем на первый кадр и ждём 1 минуту до следующего idle
      video.pause();
      video.currentTime = 0;
    } else {
      video.load();
      video.play().catch(() => {});
    }
  }, [phase, videoSrc]);

  return (
    <div className="relative flex h-full w-full items-center justify-center pb-4">
      <video
        ref={videoRef}
        src={videoSrc}
        muted
        playsInline
        loop={phase === "speaking"}
        onEnded={() => {
          if (phase === "intro") {
            setPhase(isSpeaking ? "speaking" : "idle");
          } else if (phase === "idle") {
            setPhase(isSpeaking ? "speaking" : "standing");
          }
        }}
        onError={() => {
          if (phase === "intro") setPhase("idle");
        }}
        className="hidden"
      />

      <canvas
        ref={canvasRef}
        className="h-[88vh] w-auto max-w-full object-contain drop-shadow-[0_10px_30px_rgba(59,130,246,0.18)]"
      />
    </div>
  );
}
