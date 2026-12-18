"use client";

import { useEffect, useRef, useState } from "react";

interface TeslaAvatarProps {
  isSpeaking: boolean;
}

export default function TeslaAvatar({ isSpeaking }: TeslaAvatarProps) {
  // Добавляем состояние "standing" (спокойно стоит на месте между анимациями)
  const [phase, setPhase] = useState<"intro" | "standing" | "idle" | "speaking">("intro");
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Реагируем на начало и окончание речи
  useEffect(() => {
    if (phase === "intro") return;

    if (isSpeaking) {
      setPhase("speaking");
    } else if (phase === "speaking") {
      // Когда закончил говорить — встает в обычную позу и запускает отсчет 2 минут
      setPhase("standing");
    }
  }, [isSpeaking, phase]);

  // Таймер на 2 минуты (120 000 мс) для редкого проигрывания idle-анимации
  useEffect(() => {
    if (phase !== "standing") return;

    const timer = setTimeout(() => {
      setPhase("idle");
    }, 10000); // 2 минуты = 120 000 миллисекунд

    return () => clearTimeout(timer);
  }, [phase]);

  // В режиме "standing" берем файл idle.mp4, но ставим его на паузу на самом первом кадре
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
        const cropX = video.videoWidth * 0.03;
        const cropY = video.videoHeight * 0.03;
        const cropW = video.videoWidth * 0.94;
        const cropH = video.videoHeight * 0.94;

        if (canvas.width !== Math.floor(cropW) || canvas.height !== Math.floor(cropH)) {
          canvas.width = Math.floor(cropW);
          canvas.height = Math.floor(cropH);
        }

        ctx.drawImage(
          video,
          cropX,
          cropY,
          cropW,
          cropH,
          0,
          0,
          canvas.width,
          canvas.height
        );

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
      // Перематываем на начало и ставим на паузу — Тесла просто стоит в базовой позе
      video.pause();
      video.currentTime = 0;
    } else {
      video.load();
      video.play().catch(() => {});
    }
  }, [phase, videoSrc]);

  return (
    <div className="relative flex h-[420px] w-72 items-center justify-center">
      <video
        ref={videoRef}
        src={videoSrc}
        muted
        playsInline
        // Зацикливаем только во время разговора; intro и idle играют 1 раз
        loop={phase === "speaking"}
        onEnded={() => {
          if (phase === "intro" || phase === "idle") {
            setPhase(isSpeaking ? "speaking" : "standing");
          }
        }}
        onError={() => {
          if (phase === "intro") setPhase("standing");
        }}
        className="hidden"
      />

      <canvas
        ref={canvasRef}
        className="h-full w-full object-contain drop-shadow-[0_10px_25px_rgba(59,130,246,0.15)]"
      />
    </div>
  );
}
