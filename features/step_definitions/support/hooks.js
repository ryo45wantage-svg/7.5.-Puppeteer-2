const { BeforeAll, AfterAll, Before, After } = require("@cucumber/cucumber");
const puppeteer = require("puppeteer");

let browser;

BeforeAll(async function () {
  browser = await puppeteer.launch({
    headless: false,
    slowMo: 50,
    executablePath:
      "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    defaultViewport: { width: 1366, height: 768 },
  });
});

Before(async function () {
  // Сохраняем в глобальную переменную
  global.page = await browser.newPage();
});

After(async function () {
  if (global.page) await global.page.close();
});

AfterAll(async function () {
  if (browser) await browser.close();
});
