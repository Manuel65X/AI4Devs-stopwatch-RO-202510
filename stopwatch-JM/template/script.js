// ====================== UTILIDADES ======================
const pad = (n, w = 2) => String(n).padStart(w, "0");
function formatHMSms(ms) {
  const hrs = Math.floor(ms / 3_600_000);
  const mins = Math.floor((ms % 3_600_000) / 60_000);
  const secs = Math.floor((ms % 60_000) / 1000);
  const mms = Math.floor(ms % 1000);
  return { text: `${pad(hrs)}:${pad(mins)}:${pad(secs)}`, msText: pad(mms, 3) };
}

// ====================== NAVEGACIÓN ======================
const sections = ["home", "stopwatch", "countdown"];
function show(id) {
  sections.forEach((s) =>
    document.getElementById(s).classList.toggle("active", s === id)
  );
  if (id === "home") {
    stopAlarm();
    resetCountdown();
    resetStopwatch();
  }
}
document.querySelectorAll("[data-nav]").forEach((btn) =>
  btn.addEventListener("click", () => show(btn.dataset.nav))
);

// ====================== CRONÓMETRO ======================
let swTimer = null, swStartBase = 0, swAccum = 0;
const swTime = document.getElementById("sw-time");
const swMs = document.getElementById("sw-ms");
const swStart = document.getElementById("sw-start");
const swClear = document.getElementById("sw-clear");

function swRender(ms) {
  const f = formatHMSms(ms);
  swTime.textContent = f.text + ".";
  swMs.textContent = f.msText;
}
swRender(0);
function swTick() { swRender(swAccum + (performance.now() - swStartBase)); }

swStart.onclick = () => {
  if (!swTimer) {
    swStartBase = performance.now();
    swTimer = setInterval(swTick, 10);
    swStart.textContent = "Stop";
    swStart.classList.replace("primary", "danger");
  } else {
    clearInterval(swTimer);
    swTimer = null;
    swAccum += performance.now() - swStartBase;
    swStart.textContent = "Start";
    swStart.classList.replace("danger", "primary");
  }
};

swClear.onclick = () => resetStopwatch();
function resetStopwatch() {
  clearInterval(swTimer);
  swTimer = null;
  swAccum = 0;
  swRender(0);
  swStart.textContent = "Start";
  swStart.classList.remove("danger");
  swStart.classList.add("primary");
}

// ====================== CUENTA ATRÁS ======================
let inputDigits = "", cdInitialMs = 0, cdRemaining = 0, cdTimer = null, cdBase = 0, countdownFinished = false;
const cdTime = document.getElementById("cd-time");
const cdMs = document.getElementById("cd-ms");
const cdSetup = document.getElementById("cd-setup");
const cdRun = document.getElementById("cd-run");
const cdSet = document.getElementById("cd-set");
const cdClear = document.getElementById("cd-clear");
const cdInputClear = document.getElementById("cd-input-clear");
const cdStart = document.getElementById("cd-start");
const cdPause = document.getElementById("cd-pause");
const cdContinue = document.getElementById("cd-continue");
const cdEdit = document.getElementById("cd-edit");
const displayCountdown = document.getElementById("countdown-display");
const alarmSound = new Audio("https://actions.google.com/sounds/v1/alarms/alarm_clock.ogg");
alarmSound.loop = true;

function cdRender(ms) {
  if (ms < 0) ms = 0;
  const f = formatHMSms(ms);
  cdTime.textContent = f.text + ".";
  cdMs.textContent = f.msText;
}
cdRender(0);

function digitsToMs(d) {
  const s = d.padStart(6, "0").slice(-6);
  const hh = +s.slice(0, 2), mm = +s.slice(2, 4), ss = +s.slice(4, 6);
  return (hh * 3600 + mm * 60 + ss) * 1000;
}
function renderInput() { cdRender(digitsToMs(inputDigits || "0")); }

document.querySelectorAll(".key").forEach((k) =>
  k.addEventListener("click", () => {
    if (inputDigits.length < 6) {
      inputDigits += k.dataset.key;
      renderInput();
    }
  })
);

cdInputClear.onclick = () => { inputDigits = ""; renderInput(); };

cdSet.onclick = () => {
  cdInitialMs = digitsToMs(inputDigits || "0");
  cdRemaining = cdInitialMs;
  cdSetup.style.display = "none";
  cdRun.style.display = "block";
  cdStart.style.display = "inline-flex";
  cdPause.style.display = "none";
  cdContinue.style.display = "none";
  cdRender(cdInitialMs);
  stopAlarm();
};

function cdTick() {
  const now = performance.now();
  const elapsed = now - cdBase;
  const ms = cdRemaining - elapsed;
  cdRender(ms);
  if (ms <= 0) {
    clearInterval(cdTimer);
    cdTimer = null;
    cdRender(0);
    triggerAlarm();
    countdownFinished = true;
  }
}

cdStart.onclick = () => {
  if (cdInitialMs <= 0) return;
  stopAlarm();
  countdownFinished = false;
  cdBase = performance.now();
  cdTimer = setInterval(cdTick, 10);
  cdStart.style.display = "none";
  cdPause.style.display = "inline-flex";
};

cdPause.onclick = () => {
  clearInterval(cdTimer);
  cdTimer = null;
  const now = performance.now();
  cdRemaining = Math.max(0, cdRemaining - (now - cdBase));
  cdPause.style.display = "none";
  cdContinue.style.display = "inline-flex";
  if (countdownFinished) stopAlarm();
};

cdContinue.onclick = () => {
  cdBase = performance.now();
  cdTimer = setInterval(cdTick, 10);
  cdPause.style.display = "inline-flex";
  cdContinue.style.display = "none";
};

cdClear.onclick = () => {
  clearInterval(cdTimer);
  cdTimer = null;
  cdRemaining = cdInitialMs;
  cdRender(cdRemaining);
  cdStart.style.display = "inline-flex";
  cdPause.style.display = "none";
  cdContinue.style.display = "none";
  stopAlarm();
};

cdEdit.onclick = () => {
  clearInterval(cdTimer);
  cdTimer = null;
  stopAlarm();
  cdSetup.style.display = "block";
  cdRun.style.display = "none";
  cdInitialMs = 0;
  cdRemaining = 0;
  inputDigits = "";
  cdRender(0);
};

// ====================== ALARMA VISUAL + SONIDO ======================
function triggerAlarm() {
  stopAlarm();
  alarmSound.currentTime = 0;
  alarmSound.play().catch(() => console.warn("Autoplay bloqueado."));
  displayCountdown.classList.add("flashing");
}

function stopAlarm() {
  displayCountdown.classList.remove("flashing");
  alarmSound.pause();
  alarmSound.currentTime = 0;
}

function resetCountdown() {
  clearInterval(cdTimer);
  cdTimer = null;
  cdSetup.style.display = "block";
  cdRun.style.display = "none";
  inputDigits = "";
  cdInitialMs = 0;
  cdRemaining = 0;
  cdRender(0);
  stopAlarm();
}
