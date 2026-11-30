const puppeteer = require("puppeteer");

// 1. Выбор даты (дня)
async function selectSessionDate(page, dayIndex = 0) {
  await page.waitForSelector(".page-nav__day");
  const days = await page.$$(".page-nav__day");
  await days[dayIndex].click();
}

// 2. Выбор сеанса (по времени или первый попавшийся)
async function selectSessionByTime(page, timeText = null) {
  await page.waitForSelector(".movie-seances__time-block a");

  if (timeText) {
    // Ищем ссылку, внутри которой есть нужный текст (например "20:00")
    const links = await page.$$(".movie-seances__time-block a");
    let foundLink = null;

    for (const link of links) {
      const text = await link.evaluate((el) => el.textContent);
      if (text.includes(timeText)) {
        foundLink = link;
        break;
      }
    }

    if (!foundLink) {
      throw new Error(`Сеанс на время ${timeText} не найден`);
    }

    await foundLink.evaluate((el) => el.scrollIntoView({ block: "center" }));
    await foundLink.click();
  } else {
    // Если время не указано, кликаем по первому попавшемуся
    const timeBlocks = await page.$$(".movie-seances__time-block a");
    await timeBlocks[0].evaluate((el) =>
      el.scrollIntoView({ block: "center" }),
    );
    await timeBlocks[0].click();
  }
}

// 3. Выбор места в зале
async function selectSeat(page, row, seat) {
  await page.waitForSelector(".buying-scheme__wrapper");

  const rows = await page.$$(".buying-scheme__row");
  if (!rows[row - 1]) {
    throw new Error(`Ряд ${row} не найден`);
  }

  const chairsInRow = await rows[row - 1].$$(".buying-scheme__chair");
  if (!chairsInRow[seat - 1]) {
    throw new Error(`Место ${seat} в ряду ${row} не найдено`);
  }

  const isFree = await chairsInRow[seat - 1].evaluate(
    (el) =>
      el.classList.contains("buying-scheme__chair_standart") &&
      !el.classList.contains("buying-scheme__chair_taken"),
  );

  if (!isFree) {
    throw new Error(`Место ${row}-${seat} занято или недоступно`);
  }

  await chairsInRow[seat - 1].click();
}

// 4. Получение текста кнопки
async function getBookingButtonText(page) {
  await page.waitForSelector(".acceptin-button");
  return page.$eval(".acceptin-button", (el) => el.textContent);
}

module.exports = {
  selectSessionDate,
  selectSessionByTime,
  selectSeat,
  getBookingButtonText,
};
