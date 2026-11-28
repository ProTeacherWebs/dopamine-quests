import { expect, test } from "@playwright/test";

test.describe("Дофамин-квесты E2E", () => {
  test("полный пользовательский сценарий на десктопе", async ({ page }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];

    page.on("console", (msg) => {
      if (msg.type() === "error") {
        consoleErrors.push(msg.text());
      }
    });
    page.on("pageerror", (err) => {
      pageErrors.push(err.message);
    });

    await page.goto("/");

    await expect(
      page.getByRole("heading", { name: /Выгрузи всё, что крутится в голове/i })
    ).toBeVisible();
    await expect(page.getByTestId("quest-card")).toHaveCount(2);
    await expect(page.getByTestId("total-xp")).toHaveText("40 XP");

    // 1. Выгрузка мыслей и разбор через /api/quests/parse
    await page.getByRole("button", { name: /Батарейка 20%/i }).click();
    await page
      .getByLabel("Поле для выгрузки мыслей и задач")
      .fill("дописать отчёт клиенту и помыть кружки");
    await page.getByRole("button", { name: /Разобрать с Gemini/i }).click();

    const proposalsSection = page.getByTestId("ai-proposals");
    await expect(proposalsSection).toBeVisible();
    const firstProposal = proposalsSection.getByTestId("proposal-card").first();
    await expect(firstProposal).toBeVisible();

    // 2. Упрощение квеста и принятие в активные
    await firstProposal.getByRole("button", { name: /Упростить ещё/i }).click();
    await expect(firstProposal).toContainText(/Мини-версия:/i);
    await firstProposal.getByRole("button", { name: /Принять/i }).click();

    await expect(page.getByTestId("quest-card")).toHaveCount(3);
    await expect(page.getByTestId("dopamine-toast")).toBeVisible();

    // 3. Микрошаг и завершение квеста увеличивают XP
    const firstQuest = page.getByTestId("quest-card").first();
    await firstQuest.locator("ul li button").first().click();
    await firstQuest.getByRole("button", { name: /Завершить квест/i }).click();
    await firstQuest.getByRole("button", { name: "Зарядило" }).click();

    await expect(page.getByTestId("quest-card")).toHaveCount(2);
    await expect(page.getByTestId("total-xp")).not.toHaveText("40 XP");

    // 4. Переход на Фокус-таймер и проверка «Я залип»
    await page
      .getByTestId("quest-card")
      .first()
      .getByRole("link", { name: /В фокус/i })
      .click();
    await expect(page).toHaveURL(/\/focus/);
    await expect(page.getByTestId("timer-display")).toHaveText("03:00");

    await page.getByRole("button", { name: "Старт" }).click();
    await page.getByRole("button", { name: "Я залип" }).click();
    await page.getByRole("button", { name: "Нет сил начать" }).click();

    await expect(page.getByTestId("unstick-response")).toBeVisible();
    await page.getByRole("button", { name: /Засчитать \(\+XP\)/i }).click();

    // 5. Проверка страницы Прогресса
    await page.getByRole("link", { name: "Прогресс" }).click();
    await expect(page).toHaveURL(/\/progress/);
    await expect(page.getByTestId("stats-completed-quests")).toHaveText("1");
    await expect(page.getByTestId("stats-focus-minutes")).toHaveText("1");
    await expect(page.getByTestId("wins-log")).toBeVisible();

    // 6. Проверка Настроек: анимации, дневной лимит, экспорт и импорт JSON
    await page.getByRole("link", { name: "Настройки" }).click();
    await expect(page).toHaveURL(/\/settings/);

    const motionSwitch = page.getByTestId("reduced-motion-toggle");
    await motionSwitch.click();
    await expect(page.locator("html")).toHaveClass(/reduced-motion/);

    const downloadPromise = page.waitForEvent("download");
    await page.getByRole("button", { name: /Экспортировать JSON/i }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toBe("dopamine-quests-backup.json");

    const filePath = await download.path();
    expect(filePath).toBeTruthy();
    if (filePath) {
      await page.getByTestId("import-json-input").setInputFiles(filePath);
      await expect(page.getByTestId("settings-status")).toContainText(
        /восстановлены/i
      );
    }

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test("мобильный viewport без горизонтального скролла и /api/health", async ({
    page,
    request,
  }) => {
    const health = await request.get("/api/health");
    expect(health.ok()).toBe(true);
    const healthJson = await health.json();
    expect(healthJson.ok).toBe(true);
    expect(healthJson.model).toContain("gemini-3.1-flash-lite");

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");

    const overflowHome = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(overflowHome).toBe(false);

    await page.goto("/focus");
    const overflowFocus = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(overflowFocus).toBe(false);
  });
});
