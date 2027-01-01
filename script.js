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
const weekdayFormatter = new Intl.DateTimeFormat("en-IN", {
  timeZone,
  weekday: "short",
});
const dayNumberFormatter = new Intl.DateTimeFormat("en-IN", {
  timeZone,
  day: "2-digit",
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
const analogClock = document.querySelector("#analog-clock");
const analogCase = document.querySelector(".analog-case");
const analogDayPeriodElement = document.querySelector("#analog-day-period");
const analogCalendar = document.querySelector("#analog-calendar");
const analogWeekday = document.querySelector("#analog-weekday");
const analogDateDay = document.querySelector("#analog-date-day");
const clockTicks = document.querySelector("#clock-ticks");
const clockNumerals = document.querySelector("#clock-numerals");
const hourHand = document.querySelector("#hour-hand");
const minuteHand = document.querySelector("#minute-hand");
const secondHand = document.querySelector("#second-hand");
const secondHandOutline = document.querySelector("#second-hand-outline");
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
  apple: '-apple-system, BlinkMacSystemFont, "SF Pro Display", "Segoe UI", sans-serif',
  modern: 'Arial, "Helvetica Neue", Helvetica, sans-serif',
  serif: '"Iowan Old Style", "Palatino Linotype", "Book Antiqua", Georgia, serif',
  mono: '"SF Mono", "Cascadia Code", "Roboto Mono", monospace',
};
const validThemes = ["violet", "ocean", "sunset", "mint"];
const validAppearances = ["dark", "light"];
const validClockStyles = ["digital", "analog"];
const validClockDesigns = ["round", "square", "watch", "sports"];
const validHandColors = ["dark", "light", "gold", "accent"];
const zoomMin = 0.8;
const zoomMax = 1.4;
let pageZoom = Number(localStorage.getItem("clock-zoom")) || 1;
let analogAnimationFrame = null;
let timerRemaining = 0;
let timerDuration = 0;
let timerDeadline = 0;
let timerTimeout = 0;
let timerRunning = false;
let settingsBaseline;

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
  const dayPeriod = is12Hour ? parts.dayPeriod.toUpperCase() : "";
  dayPeriodElement.textContent = dayPeriod;
  analogDayPeriodElement.textContent = dayPeriod;
  dayPeriodElement.hidden = !is12Hour || body.dataset.clockStyle !== "digital";
  analogDayPeriodElement.hidden = !is12Hour || body.dataset.clockStyle !== "analog";
  dateElement.textContent = dateFormatter.format(now);
  updateAnalogCalendar(now);
}

function updateAnalogCalendar(now) {
  const weekday = weekdayFormatter.format(now).replace(".", "").toUpperCase();
  const day = dayNumberFormatter.format(now);
  if (analogWeekday.textContent === weekday && analogDateDay.textContent === day) {
    return;
  }

  analogCalendar.classList.remove("calendar-change");
  analogWeekday.textContent = weekday;
  analogDateDay.textContent = day;
  void analogCalendar.getBoundingClientRect().width;
  analogCalendar.classList.add("calendar-change");
}

function createAnalogFace() {
  const svgNamespace = "http://www.w3.org/2000/svg";
  const marks = document.createDocumentFragment();
  const numerals = document.createDocumentFragment();

  for (let index = 0; index < 60; index += 1) {
    const angle = (index / 60) * Math.PI * 2 - Math.PI / 2;
    const major = index % 5 === 0;
    const outerRadius = 40.8;
    const innerRadius = major ? 37.4 : 39.1;
    const tick = document.createElementNS(svgNamespace, "line");
    tick.setAttribute("x1", String(50 + Math.cos(angle) * innerRadius));
    tick.setAttribute("y1", String(50 + Math.sin(angle) * innerRadius));
    tick.setAttribute("x2", String(50 + Math.cos(angle) * outerRadius));
    tick.setAttribute("y2", String(50 + Math.sin(angle) * outerRadius));
    tick.setAttribute("class", `clock-tick ${major ? "major" : "minor"}`);
    marks.append(tick);
  }

  for (let hour = 1; hour <= 12; hour += 1) {
    const angle = ((hour % 12) / 12) * Math.PI * 2 - Math.PI / 2;
    const numeral = document.createElementNS(svgNamespace, "text");
    numeral.setAttribute("x", String(50 + Math.cos(angle) * 32.2));
    numeral.setAttribute("y", String(50 + Math.sin(angle) * 32.2));
    numeral.setAttribute("class", "clock-numeral");
    numeral.textContent = String(hour);
    numerals.append(numeral);
  }

  clockTicks.append(marks);
  clockNumerals.append(numerals);
}

function renderAnalogHands() {
  const istNow = new Date(Date.now() + 330 * 60 * 1000);
  const hours = istNow.getUTCHours() % 12;
  const minutes = istNow.getUTCMinutes();
  const seconds = istNow.getUTCSeconds() + istNow.getUTCMilliseconds() / 1000;
  const minuteAngle = (minutes + seconds / 60) * 6;
  const hourAngle = (hours + minutes / 60 + seconds / 3600) * 30;

  hourHand.setAttribute("transform", `rotate(${hourAngle} 50 50)`);
  minuteHand.setAttribute("transform", `rotate(${minuteAngle} 50 50)`);
  secondHandOutline.setAttribute("transform", `rotate(${seconds * 6} 50 50)`);
  secondHand.setAttribute("transform", `rotate(${seconds * 6} 50 50)`);
  analogAnimationFrame = window.requestAnimationFrame(renderAnalogHands);
}

function startAnalogAnimation() {
  if (analogAnimationFrame === null && !clockView.hidden && body.dataset.clockStyle === "analog") {
    renderAnalogHands();
  }
}

function stopAnalogAnimation() {
  if (analogAnimationFrame !== null) {
    window.cancelAnimationFrame(analogAnimationFrame);
    analogAnimationFrame = null;
  }
}

function applyClockStyle(style) {
  body.dataset.clockStyle = style;
  const isAnalog = style === "analog";
  timeDisplay.hidden = isAnalog;
  analogClock.hidden = !isAnalog;

  if (!clockView.hidden) {
    pageTitle.textContent = isAnalog ? "IST Analog Clock" : "IST Flip Clock";
  }

  if (isAnalog && !clockView.hidden) {
    startAnalogAnimation();
  } else {
    stopAnalogAnimation();
  }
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

function loadSettings() {
  const appearance = localStorage.getItem("clock-appearance");
  const theme = localStorage.getItem("clock-theme");
  const font = localStorage.getItem("clock-font");
  const clockStyle = localStorage.getItem("clock-style");
  const clockDesign = localStorage.getItem("clock-design");
  const handColor = localStorage.getItem("clock-hand-color");
  const timeFormat = localStorage.getItem("clock-time-format");

  return {
    appearance: validAppearances.includes(appearance) ? appearance : "dark",
    theme: validThemes.includes(theme) ? theme : "violet",
    font: Object.hasOwn(fontStacks, font) ? font : "apple",
    clockStyle: validClockStyles.includes(clockStyle) ? clockStyle : "digital",
    clockDesign: validClockDesigns.includes(clockDesign) ? clockDesign : "round",
    handColor: validHandColors.includes(handColor) ? handColor : "dark",
    timeFormat: timeFormat === "h12" ? "h12" : "h23",
  };
}

function setFont(font) {
  if (!Object.hasOwn(fontStacks, font)) {
    return;
  }

  document.documentElement.style.setProperty("--font-stack", fontStacks[font]);
  body.dataset.font = font;
}

function readSettingsForm() {
  return {
    appearance: document.querySelector("#appearance-select").value,
    theme: document.querySelector("#theme-select").value,
    font: document.querySelector("#font-select").value,
    clockStyle: document.querySelector("#clock-style-select").value,
    clockDesign: document.querySelector("#clock-design-select").value,
    handColor: document.querySelector("#hand-color-select").value,
    timeFormat: document.querySelector("#time-format-select").value,
  };
}

function setSettingsForm(settings) {
  document.querySelector("#appearance-select").value = settings.appearance;
  document.querySelector("#theme-select").value = settings.theme;
  document.querySelector("#font-select").value = settings.font;
  document.querySelector("#clock-style-select").value = settings.clockStyle;
  document.querySelector("#clock-design-select").value = settings.clockDesign;
  document.querySelector("#hand-color-select").value = settings.handColor;
  document.querySelector("#time-format-select").value = settings.timeFormat;
}

function applySettings(settings) {
  body.dataset.appearance = settings.appearance;
  body.dataset.theme = settings.theme;
  body.dataset.handColor = settings.handColor;
  setFont(settings.font);
  hourCycle = settings.timeFormat;
  timeFormatter = createTimeFormatter(hourCycle);
  analogCase.dataset.design = settings.clockDesign;
  applyClockStyle(settings.clockStyle);
  renderClock(new Date());
}

function settingsMatch(left, right) {
  return Object.keys(left).every((key) => left[key] === right[key]);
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
const settingsSaveButton = document.querySelector("#settings-save");
const settingSelects = [...settingsDialog.querySelectorAll("select")];

document.querySelector("#settings-open").addEventListener("click", () => {
  settingsBaseline = loadSettings();
  setSettingsForm(settingsBaseline);
  settingsSaveButton.hidden = true;
  settingsDialog.showModal();
});
document.querySelector("#settings-close").addEventListener("click", () => {
  setSettingsForm(settingsBaseline);
  applySettings(settingsBaseline);
  settingsSaveButton.hidden = true;
  settingsDialog.close();
});

settingsDialog.addEventListener("cancel", () => {
  setSettingsForm(settingsBaseline);
  applySettings(settingsBaseline);
  settingsSaveButton.hidden = true;
});
settingSelects.forEach((select) => {
  select.addEventListener("change", () => {
    const draft = readSettingsForm();
    applySettings(draft);
    settingsSaveButton.hidden = settingsMatch(draft, settingsBaseline);
  });
});
settingsSaveButton.addEventListener("click", () => {
  const settings = readSettingsForm();
  localStorage.setItem("clock-appearance", settings.appearance);
  localStorage.setItem("clock-theme", settings.theme);
  localStorage.setItem("clock-font", settings.font);
  localStorage.setItem("clock-style", settings.clockStyle);
  localStorage.setItem("clock-design", settings.clockDesign);
  localStorage.setItem("clock-hand-color", settings.handColor);
  localStorage.setItem("clock-time-format", settings.timeFormat);
  settingsBaseline = settings;
  settingsSaveButton.hidden = true;
  settingsDialog.close();
});

modeToggle.addEventListener("click", () => {
  const showTimer = timerView.hidden;
  clockView.hidden = showTimer;
  timerView.hidden = !showTimer;
  pageTitle.textContent = showTimer
    ? "Countdown Timer"
    : body.dataset.clockStyle === "analog"
      ? "IST Analog Clock"
      : "IST Flip Clock";
  modeToggleLabel.textContent = showTimer ? "Clock" : "Timer";
  modeToggle.setAttribute("aria-label", showTimer ? "Show clock" : "Open timer");
  if (showTimer) {
    stopAnalogAnimation();
  } else {
    startAnalogAnimation();
  }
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
createAnalogFace();
settingsBaseline = loadSettings();
setSettingsForm(settingsBaseline);
applySettings(settingsBaseline);
updateClock();
updateTimerFromInputs();
