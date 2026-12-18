"use client";

import { useState } from "react";
import TeslaAvatar from "./components/TeslaAvatar";

type SpeechRecognitionConstructor = new () => SpeechRecognition;

interface SpeechRecognition extends EventTarget {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  start(): void;
  stop(): void;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onerror: ((event: SpeechRecognitionErrorEvent) => void) | null;
  onresult: ((event: SpeechRecognitionEvent) => void) | null;
}

interface SpeechRecognitionEvent extends Event {
  resultIndex: number;
  results: SpeechRecognitionResultList;
}

interface SpeechRecognitionErrorEvent extends Event {
  error: string;
}

interface SpeechRecognitionResultList {
  [index: number]: SpeechRecognitionResult;
  length: number;
}

interface SpeechRecognitionResult {
  [index: number]: {
    transcript: string;
  };
  isFinal: boolean;
}

declare global {
  interface Window {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  }
}

const INITIAL_ANSWER = "Здравствуйте! Задайте мне вопрос.";

export default function Home() {
  const [message, setMessage] = useState("");
  const [answer, setAnswer] = useState(INITIAL_ANSWER);
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);

  function stopSpeaking() {
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  }

  // Функция очистки ответа и возврата в исходное состояние
  function clearAnswer() {
    stopSpeaking();
    setMessage("");
    setAnswer(INITIAL_ANSWER);
  }

  async function sendMessage(text?: string) {
    const userMessage = (text ?? message).trim();

    if (!userMessage || loading) return;

    stopSpeaking();

    setMessage("");
    setLoading(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          message: userMessage,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Ошибка сервера");
      }

      setAnswer(data.answer);
    } catch (error) {
      console.error(error);

      setAnswer(
        "Произошла ошибка. Проверьте подключение к GigaChat."
      );
    } finally {
      setLoading(false);
    }
  }

  function speakAnswer() {
    if (!("speechSynthesis" in window)) {
      alert("Ваш браузер не поддерживает озвучку.");
      return;
    }

    window.speechSynthesis.cancel();

    const speech = new SpeechSynthesisUtterance(answer);

    speech.lang = "ru-RU";
    speech.rate = 0.9;
    speech.pitch = 0.9;
    speech.volume = 1;

    const voices = window.speechSynthesis.getVoices();

    const russianMaleVoice = voices.find(
      (voice) =>
        voice.lang.toLowerCase().startsWith("ru") &&
        /male|муж/i.test(voice.name)
    );

    const russianVoice = voices.find((voice) =>
      voice.lang.toLowerCase().startsWith("ru")
    );

    if (russianMaleVoice) {
      speech.voice = russianMaleVoice;
    } else if (russianVoice) {
      speech.voice = russianVoice;
    }

    speech.onstart = () => setIsSpeaking(true);
    speech.onend = () => setIsSpeaking(false);
    speech.onerror = () => setIsSpeaking(false);

    window.speechSynthesis.speak(speech);
  }

  function handleKeyDown(
    event: React.KeyboardEvent<HTMLInputElement>
  ) {
    if (event.key === "Enter") {
      sendMessage();
    }
  }

  function startVoiceInput() {
    if (loading || listening) return;

    stopSpeaking();

    const SpeechRecognition =
      window.SpeechRecognition ||
      window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      alert(
        "Ваш браузер не поддерживает распознавание речи. Попробуйте Chrome."
      );
      return;
    }

    const recognition = new SpeechRecognition();

    recognition.lang = "ru-RU";
    recognition.interimResults = true;
    recognition.continuous = false;

    recognition.onstart = () => {
      setListening(true);
    };

    recognition.onresult = (event) => {
      let transcript = "";

      for (
        let i = event.resultIndex;
        i < event.results.length;
        i++
      ) {
        transcript += event.results[i][0].transcript;
      }

      transcript = transcript.trim();

      if (!transcript) return;

      setMessage(transcript);

      const lastResult =
        event.results[event.results.length - 1];

      if (lastResult.isFinal) {
        sendMessage(transcript);
      }
    };

    recognition.onerror = (event) => {
      console.error(
        "Speech recognition error:",
        event.error
      );

      setListening(false);

      if (event.error === "not-allowed") {
        alert(
          "Необходимо разрешить доступ к микрофону."
        );
      }
    };

    recognition.onend = () => {
      setListening(false);
    };

    recognition.start();
  }

  const isDefaultAnswer = answer === INITIAL_ANSWER;

  return (
    <main className="min-h-screen bg-slate-950 text-white">
      <div className="mx-auto flex min-h-screen max-w-6xl flex-col gap-6 px-6 py-4 md:flex-row md:items-center">

        {/* Левая колонка: Крупная анимация Теслы */}
        <section className="flex items-center justify-center md:w-6/12">
          <TeslaAvatar isSpeaking={isSpeaking} />
        </section>

        {/* Правая колонка: Имя, описание и чат */}
        <section className="flex flex-1 flex-col justify-center md:w-6/12">
          <div className="mb-6">
            <h1 className="text-3xl font-bold tracking-tight">
              Никола Тесла
            </h1>
            <p className="mt-1 text-base text-slate-400">
              Физик, изобретатель и инженер
            </p>
          </div>

          <div className="mb-4 rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-lg">
            {/* Шапка карточки ответа с кнопкой очистки */}
            <div className="flex items-center justify-between">
              <p className="text-sm text-slate-400">
                Тесла
              </p>

              {!loading && !isDefaultAnswer && (
                <button
                  onClick={clearAnswer}
                  className="rounded-lg border border-slate-700/80 px-2.5 py-1 text-xs text-slate-400 transition hover:border-slate-600 hover:bg-slate-800 hover:text-white"
                >
                  ✕ Очистить
                </button>
              )}
            </div>

            <p className="mt-2 max-h-[40vh] overflow-y-auto text-lg leading-relaxed">
              {loading ? "Тесла думает..." : answer}
            </p>
          </div>

          <div className="mb-4 flex gap-3">
            <button
              onClick={speakAnswer}
              disabled={loading || !answer || isSpeaking}
              className="flex-1 rounded-xl border border-slate-700 py-3 text-slate-300 transition hover:bg-slate-900 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSpeaking ? "🗣️ Тесла говорит..." : "🔊 Послушать Теслу"}
            </button>

            {isSpeaking && (
              <button
                onClick={stopSpeaking}
                className="rounded-xl border border-red-800/70 bg-red-950/50 px-6 py-3 font-medium text-red-300 transition hover:bg-red-900/60"
              >
                ⏹️ Остановить
              </button>
            )}
          </div>

          <div className="flex gap-3">
            <input
              type="text"
              value={message}
              onChange={(event) =>
                setMessage(event.target.value)
              }
              onKeyDown={handleKeyDown}
              placeholder="Напишите свой вопрос..."
              disabled={loading}
              className="flex-1 rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 outline-none placeholder:text-slate-500 focus:border-blue-500 disabled:opacity-50"
            />

            <button
              onClick={() => sendMessage()}
              disabled={loading || !message.trim()}
              className="rounded-xl bg-blue-600 px-6 py-3 font-medium transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? "..." : "Отправить"}
            </button>
          </div>

          <button
            onClick={startVoiceInput}
            disabled={loading || listening}
            className="mt-3 w-full rounded-xl border border-slate-700 py-3 text-slate-300 transition hover:bg-slate-900 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {listening
              ? "🎤 Слушаю..."
              : "🎤 Задать вопрос голосом"}
          </button>
        </section>

      </div>
    </main>
  );
}
