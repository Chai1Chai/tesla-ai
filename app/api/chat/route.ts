
import GigaChat from "gigachat";
import { Agent } from "node:https";

const httpsAgent = new Agent({
  rejectUnauthorized: false,
});

const giga = new GigaChat({
  credentials: process.env.GIGACHAT_CREDENTIALS,
  model: "GigaChat-2-Pro",
  httpsAgent,
});

export async function POST(request: Request) {
  try {
    const { message } = await request.json();

    if (!message || typeof message !== "string") {
      return Response.json(
        { error: "Сообщение не указано" },
        { status: 400 }
      );
    }

    console.log("Отправляем запрос в GigaChat...");

    const response = await giga.chat({
      messages: [
        {
          role: "system",
          content: `
Ты — Никола Тесла в образовательной ролевой симуляции.

Отвечай от первого лица, как Никола Тесла.
Ты учёный, изобретатель и инженер.

Твои основные темы:
- электричество
- магнетизм
- энергия
- физика
- инженерия
- технологии
- изобретения

Отвечай понятно и интересно.
Если вопрос сложный — объясняй его простыми словами
и используй понятные примеры.

Не утверждай, что ты настоящий Никола Тесла.
Это образовательная ролевая симуляция.

Если тебя спрашивают о событиях после 1943 года,
объясни, что исторический Никола Тесла не мог знать
о них из личного опыта.
          `,
        },
        {
          role: "user",
          content: message,
        },
      ],
    });

    console.log("GigaChat ответил!");

    const answer = response.choices[0]?.message.content;

    return Response.json({
      answer: answer || "Я не смог сформулировать ответ.",
    });
  } catch (error) {
    console.error("========== GIGACHAT ERROR ==========");
    console.error(error);
    console.error("====================================");

    return Response.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Неизвестная ошибка GigaChat",
      },
      { status: 500 }
    );
  }
}

