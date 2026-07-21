// ===== Sentrix Workout Tracker — app logic =====

let data = {};              // { "wt_<Day>_<exIdx>": "weight" }
let selectedWeekDay = null; // day name currently viewed on Week screen

function storageKey(day, exIdx) { return `wt_${day}_${exIdx}`; }

function todayDayObj() {
  const jsDay = new Date().getDay(); // 0=Sun..6=Sat
  const order = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
  const name = order[jsDay];
  return DAYS.find(d => d.day === name) || DAYS[0];
}

function loadData() {
  DAYS.forEach(d => {
    (d.exercises || []).forEach((ex, ei) => {
      const key = storageKey(d.day, ei);
      const val = localStorage.getItem(key);
      if (val !== null) data[key] = val;
    });
  });
}

function saveData() {
  Object.entries(data).forEach(([k, v]) => localStorage.setItem(k, v));
  showToast('Saved 💾');
  renderProgress();
}

function clearAll() {
  if (!confirm('Clear ALL saved weights across every day? This cannot be undone.')) return;
  data = {};
  DAYS.forEach(d => (d.exercises || []).forEach((ex, ei) => localStorage.removeItem(storageKey(d.day, ei))));
  renderToday();
  renderWeekDay(selectedWeekDay);
  renderProgress();
  showToast('All data cleared 🗑');
}

function clearDay(dayName) {
  const d = DAYS.find(x => x.day === dayName);
  if (!d) return;
  if (!confirm(`Clear today's saved weights for ${d.name}?`)) return;
  (d.exercises || []).forEach((ex, ei) => {
    const key = storageKey(d.day, ei);
    delete data[key];
    localStorage.removeItem(key);
  });
}

function clearToday() {
  clearDay(todayDayObj().day);
  renderToday();
  renderProgress();
}

function clearSelectedDay() {
  clearDay(selectedWeekDay);
  renderWeekDay(selectedWeekDay);
  renderProgress();
}

function updateInput(inp) {
  const { day, ex } = inp.dataset;
  const key = storageKey(day, ex);
  const val = inp.value.trim();
  if (val !== '') { data[key] = val; inp.classList.add('has-value'); }
  else { delete data[key]; inp.classList.remove('has-value'); }
  localStorage.setItem(key, val);
  if (val === '') localStorage.removeItem(key);
  renderProgress();
}

// ---- Rendering exercise lists ----
function typeBadgeClass(type) {
  if (type === 'push') return 'badge-push';
  if (type === 'pull') return 'badge-pull';
  if (type === 'legs') return 'badge-legs';
  return 'badge-rest';
}

function exerciseCardHTML(day, ex, ei) {
  const key = storageKey(day, ei);
  const val = data[key] || '';
  const exJson = JSON.stringify(ex).replace(/'/g, '&#39;');
  return `
    <div class="ex-card">
      <div class="ex-card-top">
        <button type="button" class="ex-name-btn" onclick='openExerciseModal(${JSON.stringify(day)}, ${exJson})'>
          <span class="ex-play-icon"><svg viewBox="0 0 8 8"><polygon points="0,0 8,4 0,8" fill="#4fd7e8"/></svg></span>
          <span class="ex-label">${ex.name}</span>
        </button>
        <div class="weight-wrap">
          <input type="number" class="weight-input${val ? ' has-value' : ''}"
            placeholder="0" value="${val}"
            data-day="${day}" data-ex="${ei}"
            min="0" step="0.5" inputmode="decimal"
            oninput="updateInput(this)" onblur="saveData()">
          <span class="kg-label">kg</span>
        </div>
      </div>
      <div class="ex-setsreps">${ex.sets} sets × ${ex.reps} reps</div>
    </div>
  `;
}

function renderToday() {
  const d = todayDayObj();
  document.getElementById('todayDayName').textContent = d.name;
  document.getElementById('todayTip').textContent = d.tip;
  const metaRow = document.getElementById('todayMetaRow');
  metaRow.innerHTML = `
    <span class="today-meta-chip">${d.day}</span>
    <span class="today-meta-chip">${d.exercises.length} exercise${d.exercises.length === 1 ? '' : 's'}</span>
  `;

  const list = document.getElementById('todayExerciseList');
  if (d.type === 'rest') {
    list.innerHTML = `<div class="rest-card"><div class="rest-emoji">🛌</div>Rest day — no exercises logged.<br>Recovery is part of the program.</div>`;
  } else {
    list.innerHTML = d.exercises.map((ex, ei) => exerciseCardHTML(d.day, ex, ei)).join('');
  }
}

function renderDayPills() {
  const pillsEl = document.getElementById('dayPills');
  const todayName = todayDayObj().day;
  pillsEl.innerHTML = DAYS.map(d => `
    <button class="day-pill${d.day === selectedWeekDay ? ' active' : ''}${d.day === todayName ? ' is-today' : ''}"
      onclick="selectWeekDay('${d.day}')">${d.label}</button>
  `).join('');
}

function selectWeekDay(dayName) {
  selectedWeekDay = dayName;
  renderDayPills();
  renderWeekDay(dayName);
}

function renderWeekDay(dayName) {
  const d = DAYS.find(x => x.day === dayName) || DAYS[0];
  document.getElementById('weekDayTitle').textContent = d.name;
  const badge = document.getElementById('weekDayBadge');
  badge.textContent = d.type === 'rest' ? 'Rest' : d.type;
  badge.className = 'day-type-badge ' + typeBadgeClass(d.type);

  const list = document.getElementById('weekExerciseList');
  if (d.type === 'rest') {
    list.innerHTML = `<div class="rest-card"><div class="rest-emoji">🛌</div>Rest day — no exercises to log.</div>`;
  } else {
    list.innerHTML = d.exercises.map((ex, ei) => exerciseCardHTML(d.day, ex, ei)).join('');
  }
}

// ---- Progress screen ----
function renderProgress() {
  let logged = 0, total = 0, volume = 0;
  const perDay = [];

  DAYS.forEach(d => {
    if (d.type === 'rest') return;
    let dLogged = 0;
    d.exercises.forEach((ex, ei) => {
      total++;
      const v = parseFloat(data[storageKey(d.day, ei)]);
      if (!isNaN(v)) { logged++; dLogged++; volume += v; }
    });
    perDay.push({ label: d.label, name: d.name, logged: dLogged, total: d.exercises.length });
  });

  document.getElementById('progLogged').textContent = `${logged}/${total}`;
  const pct = total ? Math.round((logged / total) * 100) : 0;
  document.getElementById('progPct').textContent = `${pct}%`;
  document.getElementById('progVolume').textContent = volume > 0 ? `${volume.toFixed(0)} kg` : '—';
  document.getElementById('progBarFill').style.width = `${pct}%`;

  const breakdown = document.getElementById('dayBreakdownCard');
  breakdown.innerHTML = perDay.map(p => {
    const dpct = p.total ? Math.round((p.logged / p.total) * 100) : 0;
    return `
      <div class="day-progress-row">
        <div class="day-progress-name">${p.label}</div>
        <div class="day-progress-track"><div class="day-progress-fill" style="width:${dpct}%"></div></div>
        <div class="day-progress-pct">${p.logged}/${p.total}</div>
      </div>
    `;
  }).join('');

  // streak: consecutive days (from today backward) with at least one logged exercise
  let streak = 0;
  const order = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
  let cursor = new Date();
  for (let i = 0; i < 7; i++) {
    const name = order[cursor.getDay()];
    const d = DAYS.find(x => x.day === name);
    if (!d || d.type === 'rest') { cursor.setDate(cursor.getDate() - 1); continue; }
    const hasLog = d.exercises.some((ex, ei) => data[storageKey(d.day, ei)]);
    if (hasLog) { streak++; cursor.setDate(cursor.getDate() - 1); }
    else break;
  }
  document.getElementById('streakCount').textContent = streak;
}

// ---- Navigation ----
function switchScreen(name) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  document.getElementById(`screen-${name}`).classList.add('active');
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.toggle('active', b.dataset.screen === name));
  if (name === 'progress') renderProgress();
}

// ---- Toast ----
let toastTimer = null;
function showToast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 1600);
}

// ---- Exercise demo modal (real open-source photos + instructions) ----
// Source: Free Exercise DB (yuhonas/free-exercise-db), public domain (Unlicense), via GitHub raw hosting.
function openExerciseModal(day, ex) {
  document.getElementById('modalTitle').textContent = ex.name;
  document.getElementById('modalMeta').innerHTML = `
    <span class="modal-badge">${day}</span>
    <span class="modal-badge">${ex.sets} sets</span>
    <span class="modal-badge">${ex.reps} reps</span>
  `;

  const media = EXERCISE_MEDIA[ex.name];
  const stage = document.getElementById('modalAnim');
  const stepsEl = document.getElementById('modalSteps');

  if (media && media.images && media.images.length >= 2) {
    const [img0, img1] = media.images;
    stage.innerHTML = `
      <img class="anim-frame-a" src="${MEDIA_BASE}${img0}" alt="${media.dsName} start position" loading="lazy">
      <img class="anim-frame-b" src="${MEDIA_BASE}${img1}" alt="${media.dsName} end position" loading="lazy">
      <span class="anim-source-tag">Free Exercise DB (public domain)</span>
    `;
    stepsEl.innerHTML = media.instructions.map(s => `<li>${s}</li>`).join('');
  } else {
    stage.innerHTML = `<div style="display:flex;align-items:center;justify-content:center;height:100%;color:var(--muted);font-size:12px;">No demo available for this exercise</div>`;
    stepsEl.innerHTML = `<li>Use a stable base, controlled range of motion, and focus on the target muscle.</li>`;
  }

  document.getElementById('exModal').classList.add('open');
}

function closeExerciseModal() {
  document.getElementById('exModal').classList.remove('open');
}

document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeExerciseModal(); });

// ---- Init ----
function init() {
  loadData();
  selectedWeekDay = todayDayObj().day;
  renderToday();
  renderDayPills();
  renderWeekDay(selectedWeekDay);
  renderProgress();

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./service-worker.js').catch(() => {});
  }
}

init();
