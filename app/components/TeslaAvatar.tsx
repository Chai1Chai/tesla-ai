"use client";

import { useEffect, useRef, useState } from "react";

interface TeslaAvatarProps {
  isSpeaking: boolean;
}

export default function TeslaAvatar({ isSpeaking }: TeslaAvatarProps) {
  const [phase, setPhase] = useState<"intro" | "idle" | "speaking">("intro");
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Переключаем состояние между ожиданием и разговором (после завершения intro)
  useEffect(() => {
    if (phase === "intro") return;
    setPhase(isSpeaking ? "speaking" : "idle");
  }, [isSpeaking, phase]);

  // Выбираем нужный файл в зависимости от текущей фазы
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
        // Обрезаем по 3% с краев (включая углы с вотермарками)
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

        // Делаем чисто-белые пиксели прозрачными с мягким сглаживанием краев
        for (let i = 0; i < data.length; i += 4) {
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];

          // Считаем яркость пикселя
          const brightness = (r + g + b) / 3;

          if (brightness > 242) {
            // Полностью прозрачный фон
            data[i + 3] = 0;
          } else if (brightness > 220) {
            // Плавный переход на границе силуэта (убирает белую кайму)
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

  // Запускаем воспроизведение при смене ролика
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.load();
    video.play().catch(() => {
      // Браузер может блокировать автозапуск со звуком, но у нас video muted — запустится сразу
    });
  }, [videoSrc]);

  return (
    <div className="relative flex h-[420px] w-72 items-center justify-center">
      {/* Скрытое исходное видео */}
      <video
        ref={videoRef}
        src={videoSrc}
        muted
        playsInline
        loop={phase !== "intro"}
        onEnded={() => {
          if (phase === "intro") {
            setPhase(isSpeaking ? "speaking" : "idle");
          }
        }}
        onError={() => {
          // Если intro.mp4 еще не добавлен, сразу переходим в idle
          if (phase === "intro") setPhase("idle");
        }}
        className="hidden"
      />

      {/* Прозрачный холст с вырезанным Теслой */}
      <canvas
        ref={canvasRef}
        className="h-full w-full object-contain drop-shadow-[0_10px_25px_rgba(59,130,246,0.15)]"
      />
    </div>
  );
}
