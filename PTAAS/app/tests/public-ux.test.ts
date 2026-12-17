import assert from "node:assert/strict";
import { test } from "node:test";
import { chromium } from "playwright";

// Mesmo servidor local do gate de acessibilidade. Nenhum formulário é enviado.
const baseURL = process.env.GATE_URL;
test("navegação móvel e período da proposta", {
  skip: baseURL ? false : "Defina GATE_URL para testar a interface no navegador",
}, async () => {
  assert.ok(baseURL);
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({
      baseURL,
      viewport: { width: 360, height: 800 },
      reducedMotion: "reduce",
    });
    await page.goto("/");
    const menu = page.locator("header summary");
    await menu.click();
    await page.keyboard.press("Escape");
    assert.equal(await page.locator("header details[open]").count(), 0);
    assert.ok(await menu.evaluate((el) => el === document.activeElement));

    await menu.click();
    await page.locator("header nav:visible").getByText("Planos").click();
    await page.waitForURL(/#planos$/);
    assert.equal(await page.locator("header details[open]").count(), 0);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));

    const period = page.locator("#planos");
    await period.getByRole("radio", { name: "Mensal" }).focus();
    await page.keyboard.press("ArrowRight");
    const sales = period.getByRole("link", { name: /falar com vendas/i });
    assert.match(await sales.getAttribute("href") ?? "", /periodo=anual/);
    await sales.click();
    await page.waitForURL(/#proposta$/);
    const proposal = page.locator("#proposta");
    await proposal.locator('[name=periodo-proposta][value=anual]:checked').waitFor({ state: "attached" });
    assert.ok(await proposal.locator('[name=plano][value=enterprise]').isChecked());
    await proposal.getByText("Mensal", { exact: true }).click();
    assert.ok(await period.getByRole("radio", { name: "Mensal" }).isChecked());
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  } finally {
    await browser.close();
  }
});
