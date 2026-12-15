import { test, expect } from "@playwright/test";
test("solo works without a backend and saves a personal best", async ({
  page,
  context,
}) => {
  const requests: string[] = [];
  page.on("request", (r) => {
    if (r.url().includes("/api/")) requests.push(r.url());
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(process.env.PULSE_STATIC_TEST_URL || "/?offline");
  if (process.env.PULSE_STATIC_TEST_URL) {
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
    });
    await context.setOffline(true);
    await page.reload();
  }
  await expect(page.locator(".track")).toHaveCount(8);
  await page.getByText("Redline").click();
  await page.getByText("Play solo").click();
  await page.getByText("Pause", { exact: true }).click();
  await page.getByText("Resume", { exact: true }).click();
  await page.getByText("Quit").click();
  await page.getByText("Glow").click();
  await page.getByText("Play solo").click();
  await expect(page.locator(".note-canvas")).toBeVisible();
  await page.waitForTimeout(4450);
  await page.keyboard.press("d");
  await expect(page.getByText("1 combo")).toBeVisible();
  await expect(page.getByText(/Track complete/)).toBeVisible({
    timeout: 24000,
  });
  await page.reload();
  await expect(page.getByText(/Personal best · (1,000|600) pts/)).toBeVisible();
  expect(requests).toEqual([]);
});
