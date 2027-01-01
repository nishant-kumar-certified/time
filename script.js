const timeZone = "Asia/Kolkata";
const storedTimeFormat = localStorage.getItem("clock-time-format");
let hourCycle = storedTimeFormat === "h12" ? "h12" : "h23";
let timeFormatter = createTimeFormatter(hourCycle);
const dateFormatter = new Intl.DateTimeFormat("en-IN", {
  timeZone,
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
});
const digitElements = [
  document.querySelector("#hour-tens"),
  document.querySelector("#hour-ones"),
  document.querySelector("#minute-tens"),
  document.querySelector("#minute-ones"),
  document.querySelector("#second-tens"),
  document.querySelector("#second-ones"),
];
const dateElement = document.querySelector("#date");
const body = document.body;
const clockView = document.querySelector("#clock-view");
const timerView = document.querySelector("#timer-view");
const pageTitle = document.querySelector("#page-title");
const timeDisplay = document.querySelector("#time-display");
const dayPeriodElement = document.querySelector("#day-period");
const modeToggle = document.querySelector("#mode-toggle");
const modeToggleLabel = document.querySelector("#mode-toggle-label");
const hourglass = document.querySelector("#hourglass");
const timerReadout = document.querySelector("#timer-readout");
const timerStatus = document.querySelector("#timer-status");
const timerStartButton = document.querySelector("#timer-start");
const timerHoursInput = document.querySelector("#timer-hours");
const timerMinutesInput = document.querySelector("#timer-minutes");
const timerSecondsInput = document.querySelector("#timer-seconds");
const timerInputs = [timerHoursInput, timerMinutesInput, timerSecondsInput];

function createTimeFormatter(format) {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: format,
  });
}

const fontStacks = {
  apple: '"SF Pro Display", "SF Pro Text", -apple-system, BlinkMacSystemFont, ui-sans-serif, system-ui, sans-serif',
  modern: 'Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
  serif: '"Iowan Old Style", "Palatino Linotype", "Book Antiqua", Georgia, serif',
  mono: '"SF Mono", "Cascadia Code", "Roboto Mono", monospace',
};
const validThemes = ["violet", "ocean", "sunset", "mint"];
const validAppearances = ["dark", "light"];
const zoomMin = 0.8;
const zoomMax = 1.4;
let pageZoom = Number(localStorage.getItem("clock-zoom")) || 1;
let timerRemaining = 0;
let timerDuration = 0;
let timerDeadline = 0;
let timerTimeout = 0;
let timerRunning = false;

function setClockDigits(digits) {
  digitElements.forEach((element, index) => {
    const valueElement = element.querySelector(".digit-value");
    if (valueElement.textContent !== digits[index]) {
      valueElement.textContent = digits[index];
      element.classList.remove("flip");
      void element.offsetWidth;
      element.classList.add("flip");
    }
  });
}

function renderClock(now) {
  const parts = Object.fromEntries(
    timeFormatter.formatToParts(now).map(({ type, value }) => [type, value]),
  );
  setClockDigits([
    parts.hour[0],
    parts.hour[1],
    parts.minute[0],
    parts.minute[1],
    parts.second[0],
    parts.second[1],
  ]);
  const is12Hour = hourCycle === "h12";
  timeDisplay.dataset.format = is12Hour ? "h12" : "h23";
  dayPeriodElement.hidden = !is12Hour;
  dayPeriodElement.textContent = is12Hour ? parts.dayPeriod.toUpperCase() : "";
  dateElement.textContent = dateFormatter.format(now);
}

function updateClock() {
  renderClock(new Date());
  window.setTimeout(updateClock, 1000 - (Date.now() % 1000));
}

function applyZoom() {
  pageZoom = Math.min(zoomMax, Math.max(zoomMin, pageZoom));
  body.style.setProperty("--page-zoom", pageZoom.toFixed(1));
  document.querySelector("#zoom-label").textContent = `${Math.round(pageZoom * 100)}%`;
  document.querySelector("#zoom-out").disabled = pageZoom <= zoomMin;
  document.querySelector("#zoom-in").disabled = pageZoom >= zoomMax;
  localStorage.setItem("clock-zoom", pageZoom.toFixed(1));
}

function applyPreferences() {
  const appearance = localStorage.getItem("clock-appearance");
  const theme = localStorage.getItem("clock-theme");
  const font = localStorage.getItem("clock-font");

  if (validAppearances.includes(appearance)) {
    body.dataset.appearance = appearance;
  }
  if (validThemes.includes(theme)) {
    body.dataset.theme = theme;
  }
  if (Object.hasOwn(fontStacks, font)) {
    document.documentElement.style.setProperty("--font-stack", fontStacks[font]);
  }

  document.querySelector("#appearance-select").value = body.dataset.appearance;
  document.querySelector("#theme-select").value = body.dataset.theme;
  document.querySelector("#font-select").value = Object.hasOwn(fontStacks, font) ? font : "apple";
  document.querySelector("#time-format-select").value = hourCycle;
}

function timerDurationFromInputs() {
  const limits = [99, 59, 59];
  const values = timerInputs.map((input, index) =>
    Math.min(limits[index], Math.max(0, Number(input.value) || 0)),
  );
  return values[0] * 3600 + values[1] * 60 + values[2];
}

function renderTimer(seconds) {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainder = seconds % 60;
  timerReadout.textContent = [hours, minutes, remainder]
    .map((value) => String(value).padStart(2, "0"))
    .join(":");
  const progress = timerDuration > 0 ? 1 - seconds / timerDuration : 0;
  hourglass.style.setProperty("--timer-progress", String(progress));
}

function setTimerRunning(running) {
  timerRunning = running;
  hourglass.classList.toggle("is-running", running);
  timerStartButton.textContent = running ? "Pause timer" : "Start timer";
}

function timerTick() {
  timerRemaining = Math.max(0, Math.ceil((timerDeadline - Date.now()) / 1000));
  renderTimer(timerRemaining);

  if (timerRemaining === 0) {
    timerTimeout = 0;
    setTimerRunning(false);
    timerStatus.textContent = "Time is up!";
    return;
  }

  const nextTick = timerDeadline - Date.now() - (timerRemaining - 1) * 1000;
  timerTimeout = window.setTimeout(timerTick, Math.max(1, nextTick));
}

function updateTimerFromInputs() {
  if (timerRunning) {
    return;
  }

  timerRemaining = timerDurationFromInputs();
  timerDuration = timerRemaining;
  renderTimer(timerRemaining);
  timerStatus.textContent = timerRemaining > 0 ? "Set a duration, then start." : "Choose a duration above zero.";
}

document.querySelector("#zoom-out").addEventListener("click", () => {
  pageZoom -= 0.1;
  applyZoom();
});
document.querySelector("#zoom-in").addEventListener("click", () => {
  pageZoom += 0.1;
  applyZoom();
});

const settingsDialog = document.querySelector("#settings-dialog");
document.querySelector("#settings-open").addEventListener("click", () => {
  settingsDialog.showModal();
});
document.querySelector("#settings-close").addEventListener("click", () => {
  settingsDialog.close();
});

document.querySelector("#appearance-select").addEventListener("change", (event) => {
  body.dataset.appearance = event.currentTarget.value;
  localStorage.setItem("clock-appearance", event.currentTarget.value);
});
document.querySelector("#theme-select").addEventListener("change", (event) => {
  body.dataset.theme = event.currentTarget.value;
  localStorage.setItem("clock-theme", event.currentTarget.value);
});
document.querySelector("#font-select").addEventListener("change", (event) => {
  const font = event.currentTarget.value;
  document.documentElement.style.setProperty("--font-stack", fontStacks[font]);
  localStorage.setItem("clock-font", font);
});
document.querySelector("#time-format-select").addEventListener("change", (event) => {
  hourCycle = event.currentTarget.value === "h12" ? "h12" : "h23";
  timeFormatter = createTimeFormatter(hourCycle);
  localStorage.setItem("clock-time-format", hourCycle);
  renderClock(new Date());
});

modeToggle.addEventListener("click", () => {
  const showTimer = timerView.hidden;
  clockView.hidden = showTimer;
  timerView.hidden = !showTimer;
  pageTitle.textContent = showTimer ? "Countdown Timer" : "IST Flip Clock";
  modeToggleLabel.textContent = showTimer ? "Clock" : "Timer";
  modeToggle.setAttribute("aria-label", showTimer ? "Show clock" : "Open timer");
});

timerStartButton.addEventListener("click", () => {
  if (timerRunning) {
    timerRemaining = Math.max(0, Math.ceil((timerDeadline - Date.now()) / 1000));
    window.clearTimeout(timerTimeout);
    timerTimeout = 0;
    setTimerRunning(false);
    renderTimer(timerRemaining);
    timerStatus.textContent = "Timer paused.";
    return;
  }

  if (timerRemaining === 0) {
    timerRemaining = timerDurationFromInputs();
    timerDuration = timerRemaining;
  }
  if (timerRemaining === 0) {
    timerStatus.textContent = "Choose a duration above zero.";
    return;
  }

  timerDeadline = Date.now() + timerRemaining * 1000;
  setTimerRunning(true);
  timerStatus.textContent = "Timer is running.";
  timerTick();
});

document.querySelector("#timer-reset").addEventListener("click", () => {
  window.clearTimeout(timerTimeout);
  timerTimeout = 0;
  setTimerRunning(false);
  timerRemaining = timerDurationFromInputs();
  timerDuration = timerRemaining;
  renderTimer(timerRemaining);
  timerStatus.textContent = timerRemaining > 0 ? "Timer reset." : "Choose a duration above zero.";
});

timerInputs.forEach((input) => input.addEventListener("input", updateTimerFromInputs));

const savedZoom = Number(localStorage.getItem("clock-zoom"));
pageZoom = Number.isFinite(savedZoom) && savedZoom >= zoomMin && savedZoom <= zoomMax ? savedZoom : 1;
applyZoom();
applyPreferences();
updateClock();
updateTimerFromInputs();
