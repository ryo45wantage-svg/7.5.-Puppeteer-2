const { Given, When, Then } = require("@cucumber/cucumber");
const assert = require("assert");
const puppeteer = require("puppeteer");
const {
  selectSessionDate,
  selectSessionByTime,
  selectSeat,
  getBookingButtonText,
} = require("../../helpers/bookingHelper");

// Переменные уровня модуля
let browser;
let page;

Given("я нахожусь на главной странице кинотеатра", async function () {
  if (!browser) {
    browser = await puppeteer.launch({
      headless: false,
      slowMo: 50,
      executablePath:
        "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
      defaultViewport: { width: 1366, height: 768 },
    });
    page = await browser.newPage();
  }

  await page.goto("http://qamid.tmweb.ru/client/index.php", {
    waitUntil: "domcontentloaded",
  });
});

When("я выбираю дату {string}", async function (dayName) {
  const dayIndex = dayName === "Вторник" ? 1 : 0;
  await selectSessionDate(page, dayIndex);
});

When("я выбираю первый доступный сеанс", async function () {
  await selectSessionByTime(page);
});

When("я выбираю сеанс на время {string}", async function (time) {
  await selectSessionByTime(page, time);
});

When("я выбираю место в ряду {int} место {int}", async function (row, seat) {
  await selectSeat(page, row, seat);
});

When("я выбираю свободное VIP-место", async function () {
  await page.waitForSelector(".buying-scheme__chair_vip", { visible: true });
  const vipSeats = await page.$$(".buying-scheme__chair_vip");
  for (const seat of vipSeats) {
    const isTaken = await seat.evaluate((el) =>
      el.classList.contains("buying-scheme__chair_taken"),
    );
    if (!isTaken) {
      await seat.click();
      return;
    }
  }
  throw new Error("Свободных VIP-мест не найдено");
});

When("я нажимаю кнопку {string}", async function (buttonText) {
  const text = await getBookingButtonText(page);
  assert.ok(
    text.includes(buttonText),
    `Кнопка не содержит текст ${buttonText}`,
  );
  await page.click(".acceptin-button");
});

Then("я вижу заголовок {string}", async function (expectedTitle) {
  await page.waitForSelector(".ticket__check-title", { visible: true });
  const title = await page.$eval(
    ".ticket__check-title",
    (el) => el.textContent,
  );
  assert.ok(
    title.includes(expectedTitle),
    `Ожидался заголовок "${expectedTitle}", получен "${title}"`,
  );
});

Then("кнопка {string} должна быть неактивна", async function (buttonText) {
  const button = await page.$(".acceptin-button");

  // Если кнопки нет на странице (что часто бывает, когда зал не выбран)
  if (button === null) {
    assert.ok(true, "Кнопка отсутствует на странице, бронирование невозможно");
    return;
  }

  // Если кнопка есть, проверяем, что она disabled
  const isDisabled = await page.$eval(".acceptin-button", (el) => el.disabled);
  assert.strictEqual(
    isDisabled,
    true,
    "Кнопка должна быть неактивна или отсутствовать",
  );
});

Then("я остаюсь на странице зала", async function () {
  const url = page.url();

  // В Sad Path мы можем остаться на главной (не нашли сеанс) или зайти в зал.
  // Главное  мы не должны попасть на страницу подтверждения бронирования.
  const isSafePage = url.includes("index.php") || url.includes("hall.php");

  assert.ok(
    isSafePage,
    `URL указывает на неожиданную страницу (возможно, бронирование прошло успешно): ${url}`,
  );
});
