const assert = require("node:assert/strict");
const { chromium } = require("playwright-core");

async function run(base) {
  const browser = await chromium.launch({ executablePath: process.env.BASELINE_CHROMIUM });
  try {
    const context = await browser.newContext({ serviceWorkers: "block" });
    const searches = [];
    await context.route("**/*", async route => {
      const url = new URL(route.request().url());
      if (url.origin !== base) return route.abort();
      if (url.pathname === "/api/videos/search") {
        searches.push({ url, method: route.request().method(), body: route.request().postDataJSON() });
      }
      return route.continue();
    });

    const page = await context.newPage();
    await page.goto(base);
    const search = page.getByRole("button", { name: "Rechercher sur YouTube" });
    const keyword = page.getByRole("textbox", { name: "Mot-clé" });
    const filters = page.locator("details.advanced-filters");
    await keyword.fill("baseline");
    assert.equal(await search.isDisabled(), true);
    await keyword.press("Enter");
    assert.equal(searches.length, 0);

    const consent = page.getByRole("checkbox");
    await consent.focus();
    await page.keyboard.press("Space");
    await page.waitForFunction(() => !document.querySelector("button[type=submit]").disabled);
    await filters.locator("summary").click();
    const views = page.getByRole("spinbutton", { name: "Vues minimum" });
    await views.fill("-1");
    await filters.locator("summary").click();
    await keyword.press("Enter");
    await page.locator("#search-error").waitFor();
    assert.equal(await filters.getAttribute("open"), "");
    assert.equal(await views.evaluate(element => element === document.activeElement), true);
    assert.equal(searches.length, 0);

    await views.fill("");
    await filters.locator("summary").click();
    await keyword.press("Enter");
    await page.getByText("Page 1 / 2", { exact: true }).waitFor();
    const rows = page.locator("tbody tr");
    assert.equal(await rows.count(), 1);
    assert.equal(searches.length, 1);
    assert.equal(searches[0].body.page_token, undefined);

    const next = page.getByRole("button", { name: "Charger la suite" });
    await next.focus();
    await page.keyboard.press("Enter");
    const pageTwo = page.getByText("Page 2 / 2", { exact: true });
    await pageTwo.waitFor();
    await page.waitForFunction(() => document.activeElement?.textContent === "Page 2 / 2");
    assert.equal(await rows.count(), 2);
    assert.equal(await next.count(), 0);
    assert.equal(searches.length, 2);
    assert.equal(searches[1].body.q, "baseline");
    assert.equal(searches[1].body.page_token, "baseline-next");
    assert.match(searches[1].body.page_signature, /^[0-9a-f]{64}$/);
    for (const search of searches) {
      assert.equal(search.method, "POST");
      assert.equal(search.url.search, "");
    }

    await page.getByRole("combobox").selectOption("date-desc");
    assert.deepEqual(await rows.getByRole("heading").allTextContents(), ["baseline-b", "baseline-a"]);
    assert.equal(searches.length, 2);
    console.log("Chromium : consentement, Entrée, champ invalide focalisé, page 2 manuelle, focus, déduplication et tri.");
  } finally {
    await browser.close();
  }
}

run(process.argv[2]).catch(error => {
  console.error(error);
  process.exitCode = 1;
});
