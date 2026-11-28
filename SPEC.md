# SPEC — Техническая спецификация «Дофамин-квесты»

## 1. Технологический стек
- **Фреймворк:** Next.js (App Router, TypeScript strict)
- **Стилизация:** Tailwind CSS v4 + CSS-переменные дизайн-системы
- **Шрифты:** `Plus Jakarta Sans` (UI) и `JetBrains Mono` (таймер, XP, счётчики) через `next/font/google`
- **Иконки:** `lucide-react`
- **AI SDK:** `@google/genai` (основная модель `gemini-3.1-flash-lite`, фолбэк `gemini-3.1-flash-lite-preview`)
- **Валидация:** `zod` (схемы API-запросов, ответов Gemini и импорта JSON-резервной копии)
- **Хранение данных:** `localStorage` под ключом `dopamine_quests_v1`
- **Голосовой ввод:** браузерный Web Speech API (`SpeechRecognition` / `webkitSpeechRecognition`, `lang: "ru-RU"`)
- **Тестирование:** `@playwright/test` (E2E на Chromium, десктоп + мобильный viewport)
- **Хостинг и VCS:** GitHub (`gh` CLI) + Vercel (`vercel` CLI)

---

## 2. Архитектура и структура директорий

```text
src/
├── app/
│   ├── api/
│   │   ├── health/route.ts          # Проверка готовности API и конфигурации Gemini
│   │   ├── quests/parse/route.ts    # Разбор голосового/текстового ввода в квесты
│   │   ├── quests/simplify/route.ts # Дополнительное упрощение выбранного квеста
│   │   └── quests/unstick/route.ts  # Анти-ступор подсказка для кнопки «Я залип»
│   ├── focus/page.tsx               # Экран фокус-таймера и кнопки «Я залип»
│   ├── progress/page.tsx            # Статистика, уровень, баланс энергии, журнал побед
│   ├── settings/page.tsx            # Анимации, дневной лимит, ключ Gemini, JSON-бэкап
│   ├── globals.css                  # Тёмная уютная палитра и ключевые кадры анимаций
│   ├── layout.tsx                   # Шрифты, QuestProvider, TopNav, DopamineBurst
│   └── page.tsx                     # Главный экран «Квесты»
├── components/
│   ├── AiProposalCards.tsx          # Интерактивные карточки: Принять / Упростить ещё / В фокус
│   ├── DopamineBurst.tsx            # Всплывающий тост +XP и конфетти-искры
│   ├── QuestCard.tsx                # Карточка активного квеста с микрошагами
│   ├── TopNav.tsx                   # Компактная верхняя навигация + бейдж уровня/XP
│   └── VoiceDumpBox.tsx             # Выбор батарейки, микрофон Web Speech API и поле ввода
├── context/
│   └── QuestContext.tsx             # Клиентский стор и действия с автоматическим сохранением
├── hooks/
│   └── useVoiceInput.ts             # Хук голосового ввода с безопасной проверкой поддержки
├── lib/
│   ├── gemini.ts                    # Обёртка @google/genai + строгий JSON + демо-фолбэк
│   └── storage.ts                   # Загрузка/сохранение localStorage, расчёт уровня, экспорт/импорт
└── types/
    └── quest.ts                     # TypeScript-типы и Zod-схемы
```

---

## 3. Контракты API и интеграция Gemini 3.1 Flash Lite

### Ключи и режим работы
- Источник ключа (по приоритету):
  1. Заголовок `x-gemini-api-key` (опциональный личный ключ из настроек пользователя).
  2. Переменная окружения `process.env.GEMINI_API_KEY`.
- Если ключ не задан, API-роуты возвращают детерминированный, реалистичный ответ в режиме `mode: "demo"`, чтобы приложение оставалось полностью рабочим «из коробки» и проходило E2E-тесты без утечки секретов.
- При наличии ключа вызывается `ai.models.generateContent` с `model: process.env.GEMINI_MODEL || "gemini-3.1-flash-lite"`, `responseMimeType: "application/json"`. При 404 / `NOT_FOUND` модели автоматически выполняется повторный запрос на `gemini-3.1-flash-lite-preview`. Ответ парсится и проверяется через `zod`.

### Эндпоинты
1. `GET /api/health` → `{ ok: true, model: string, geminiConfigured: boolean }`
2. `POST /api/quests/parse`
   - Вход: `{ input: string, energyLevel: "low" | "normal" | "hyperfocus", existingActiveCount: number, dailyCap: number }`
   - Выход: `{ mode: "gemini" | "demo", model: string, burnoutWarning: string | null, quests: ProposalQuest[] }`
3. `POST /api/quests/simplify`
   - Вход: `{ title: string, microSteps: string[] }`
   - Выход: `{ mode: "gemini" | "demo", model: string, quest: ProposalQuest }`
4. `POST /api/quests/unstick`
   - Вход: `{ questTitle: string, reason: string }`
   - Выход: `{ mode: "gemini" | "demo", model: string, empathy: string, tinyAction: string, durationSeconds: number }`

---

## 4. Модель данных (`localStorage`: `dopamine_quests_v1`)

```ts
export interface MicroStep {
  id: string;
  title: string;
  minutes: number;
  done: boolean;
}

export interface Quest {
  id: string;
  title: string;
  description: string;
  category: "work" | "study" | "home" | "self";
  xp: number;
  energyCost: "low" | "medium" | "high";
  microSteps: MicroStep[];
  encouragement: string;
  status: "active" | "completed" | "archived";
  createdAt: string;
  completedAt?: string;
  moodImpact?: "energized" | "neutral" | "drained";
}
```

- **Прогрессия уровней:** каждые `150 XP` повышают уровень (`level = Math.floor(xp / 150) + 1`).
- **Микрошаг:** `+10 XP`. **Завершение квеста:** `quest.xp` (по умолчанию 30–60 XP). **Фокус-спринт:** `max(15, minutes * 3) XP`.
- **Мягкая серия:** массив уникальных дат `YYYY-MM-DD` (`activeDays`), в которые пользователь сделал хотя бы 1 шаг или сессию. Пропуски не сбрасывают счётчик.

---

## 5. Дизайн-токены
- Фон: `#12141c` (глубокий мягкий графит)
- Карточки: `#1a1e2a`, приподнятые элементы: `#232838`, обводки: `#2e3448`
- Основной текст: `#f3f4f8`, второстепенный: `#98a1b8`
- Акцент основной: янтарный `#f59e0b`, вторичный коралловый: `#fb7185`, успех (шалфейный): `#34d399`
- Скругления: `rounded-2xl` / `rounded-3xl` для уютного восприятия без визуальной жёсткости.
- Класс `reduced-motion` на `<html>` отключает CSS-анимации и переходы.

---

## 6. Верификация и деплой
- Линтер и типы: `npm.cmd run lint && npx.cmd tsc --noEmit`
- Продакшн-сборка: `npm.cmd run build`
- E2E-тесты: `npx.cmd playwright test` (десктоп `1280x800` и мобильный `390x844`, проверка отсутствия консольных ошибок, проверка всех сценариев от голосового/текстового ввода до настроек и JSON-бэкапа).
- Репозиторий GitHub: публикация через `gh repo create`.
- Продакшн-хостинг: деплой через `vercel.cmd --prod --yes` и проверка HTTP 200 на живом URL и `/api/health`.
