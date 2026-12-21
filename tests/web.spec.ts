import { test, expect } from "@playwright/test";
test.use({ launchOptions: { executablePath: process.env.BROWSER_PATH } });
const url = "http://localhost:4173";
test("local image conversion", async ({ page }) => {
  page.on("pageerror", (e) => console.error(e));
  page.on("console", (m) => {
    if (m.type() === "error") console.error(m.text());
  });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(url);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: "test-results/dashboard.jpg", fullPage: true });
  await page
    .locator("input[type=file]")
    .first()
    .setInputFiles("public/banner.jpg");
  const download = page.waitForEvent("download", { timeout: 10000 });
  await page.locator(".start").click();
  expect((await download).suggestedFilename()).toBe("banner.png");
  await expect(page.locator(".status")).toHaveText("مكتمل");
});
test("mobile and radial navigation", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(url);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: "test-results/mobile.jpg", fullPage: true });
  expect(await page.evaluate(() => document.body.scrollWidth)).toBe(390);
  await page.getByText("تجربة القائمة الدائرية").click();
  await page.keyboard.press("Tab");
  await expect(page.locator(".hub")).toHaveText("الصيغ");
  await page.keyboard.press("Escape");
  await expect(page.locator(".hub")).toHaveCount(0);
});
import { readFile } from "node:fs/promises";
for (const [name, to] of [
  ["test.wav", "MP3"],
  ["test.csv", "JSON"],
  ["banner.jpg", "PDF"],
])
  test(name + " to " + to, async ({ page }) => {
    await page.goto(url);
    const audio = Buffer.alloc(44144);
    audio.write("RIFF");
    audio.writeUInt32LE(audio.length - 8, 4);
    audio.write("WAVEfmt ", 8);
    audio.writeUInt32LE(16, 16);
    audio.writeUInt16LE(1, 20);
    audio.writeUInt16LE(1, 22);
    audio.writeUInt32LE(44100, 24);
    audio.writeUInt32LE(88200, 28);
    audio.writeUInt16LE(2, 32);
    audio.writeUInt16LE(16, 34);
    audio.write("data", 36);
    audio.writeUInt32LE(audio.length - 44, 40);
    await page
      .locator("input[type=file]")
      .first()
      .setInputFiles(
        to === "PDF"
          ? "public/banner.jpg"
          : {
              name,
              mimeType: to === "MP3" ? "audio/wav" : "text/csv",
              buffer: to === "MP3" ? audio : Buffer.from("a,b\n1,2"),
            },
      );
    await page.locator(".row select").selectOption(to);
    const wait = page.waitForEvent("download", { timeout: 7000 });
    await page.locator(".start").click();
    const buf = await readFile(await (await wait).path());
    if (to === "MP3") expect(buf[0]).toBe(255);
    else if (to === "PDF") expect(buf.subarray(0, 4).toString()).toBe("%PDF");
    else expect(JSON.parse(buf.toString())[0].a).toBe(1);
  });
import { zipSync, strToU8 } from "fflate";
test("ZIP extracts locally to the queue", async ({ page }) => {
  await page.goto(url);
  await page
    .locator("input[type=file]")
    .first()
    .setInputFiles({
      name: "files.zip",
      mimeType: "application/zip",
      buffer: Buffer.from(zipSync({ "info.csv": strToU8("a,b\n1,2") })),
    });
  await page.locator(".cards strong").getByText("ZIP", { exact: true }).click();
  await page.getByText("فكّ files.zip").click();
  await expect(page.locator(".table")).toContainText("info.csv");
});
