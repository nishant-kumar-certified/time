const timeZone = "Asia/Kolkata";
const timeFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone,
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
});
const dateFormatter = new Intl.DateTimeFormat("en-IN", {
  timeZone,
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
});
const digitElements = {
  hourTens: document.querySelector("#hour-tens"),
  hourOnes: document.querySelector("#hour-ones"),
  minuteTens: document.querySelector("#minute-tens"),
  minuteOnes: document.querySelector("#minute-ones"),
  secondTens: document.querySelector("#second-tens"),
  secondOnes: document.querySelector("#second-ones"),
};
const dateElement = document.querySelector("#date");

function updateClock() {
  const now = new Date();
  const parts = Object.fromEntries(
    timeFormatter.formatToParts(now).map(({ type, value }) => [type, value]),
  );
  const digits = [
    parts.hour[0],
    parts.hour[1],
    parts.minute[0],
    parts.minute[1],
    parts.second[0],
    parts.second[1],
  ];

  Object.values(digitElements).forEach((element, index) => {
    if (element.textContent !== digits[index]) {
      element.querySelector(".digit-value").textContent = digits[index];
      element.classList.remove("flip");
      void element.offsetWidth;
      element.classList.add("flip");
    }
  });

  dateElement.textContent = dateFormatter.format(now);
  window.setTimeout(updateClock, 1000 - (Date.now() % 1000));
}

updateClock();
