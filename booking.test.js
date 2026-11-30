const {
  selectSessionDate,
  selectSessionByTime,
  selectSeat,
  getBookingButtonText,
} = require("./helpers/bookingHelper");

describe("Бронирование билетов в кинотеатре", () => {
  const BASE_URL = "http://qamid.tmweb.ru/client/index.php";

  jest.setTimeout(60000);

  beforeEach(async () => {
    await page.goto(BASE_URL, { waitUntil: "domcontentloaded" });
  });

  test("Happy Path 1: Успешное бронирование свободного места", async () => {
    try {
      await selectSessionDate(page, 1); // Вторник
      await selectSessionByTime(page); // Кликаем по первому сеансу (без указания времени)

      await selectSeat(page, 3, 5);
      const buttonText = await getBookingButtonText(page);
      expect(buttonText).toContain("Забронировать");

      await page.click(".acceptin-button");
      await page.waitForSelector(".ticket__check-title", { visible: true });

      const title = await page.$eval(
        ".ticket__check-title",
        (el) => el.textContent,
      );
      expect(title).toContain("Вы выбрали билеты");
    } catch (error) {
      await page.screenshot({ path: "error_happy1.png" });
      throw error;
    }
  });

  test("Happy Path 2: Бронирование VIP-места", async () => {
    try {
      await selectSessionDate(page, 1); // Вторник

      // Ищем сеанс именно на 20:00, где есть VIP-места
      await selectSessionByTime(page, "20:00");

      // Ждем VIP-места и кликаем по первому свободному
      await page.waitForSelector(".buying-scheme__chair_vip", {
        visible: true,
      });

      const vipSeats = await page.$$(".buying-scheme__chair_vip");
      let freeVipSeat = null;
      for (const seat of vipSeats) {
        const isTaken = await seat.evaluate((el) =>
          el.classList.contains("buying-scheme__chair_taken"),
        );
        if (!isTaken) {
          freeVipSeat = seat;
          break;
        }
      }

      if (!freeVipSeat) {
        throw new Error("Свободных VIP-мест не найдено на этом сеансе");
      }

      await freeVipSeat.click();
      await page.click(".acceptin-button");

      await page.waitForSelector(".ticket__check-title", { visible: true });
      const priceText = await page.$eval(
        ".ticket__cost",
        (el) => el.textContent,
      );
      const price = Number(priceText.replace(/\D/g, ""));
      expect(price).toBeGreaterThan(0);
    } catch (error) {
      await page.screenshot({ path: "error_happy2.png" });
      throw error;
    }
  });

  test("Sad Path: Кнопка бронирования неактивна без выбора места", async () => {
    try {
      await selectSessionDate(page, 1); // Вторник
      await selectSessionByTime(page); // Любой сеанс

      await page.waitForSelector(".buying-scheme__wrapper", { visible: true });

      const isDisabled = await page.$eval(
        ".acceptin-button",
        (el) => el.disabled,
      );
      expect(isDisabled).toBe(true);

      const url = await page.url();
      expect(url).toContain("hall.php");
    } catch (error) {
      await page.screenshot({ path: "error_sad.png" });
      throw error;
    }
  });
});
