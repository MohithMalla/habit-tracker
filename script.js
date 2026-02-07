const habitTable = document.getElementById("habitTable");
const progressBox = document.getElementById("habitProgress");
const consistencyCanvas = document.getElementById("consistencyChart");
const countdownEl = document.getElementById("countdown");
const chartEmpty = document.getElementById("chartEmpty");

let habits = JSON.parse(localStorage.getItem("habits")) || {};
let dailyStats = JSON.parse(localStorage.getItem("dailyStats")) || {};
let consistencyChart = null;

const startDate = new Date();
startDate.setHours(0,0,0,0);

/* ---------- DATE HELPERS ---------- */
function getNext100Days() {
  const days = [];
  for (let i = 0; i < 100; i++) {
    const d = new Date(startDate);
    d.setDate(startDate.getDate() + i);
    days.push(d.toISOString().split("T")[0]);
  }
  return days;
}

function isPast(dateStr) {
  return new Date(dateStr) < startDate;
}

function daysElapsed() {
  const today = new Date();
  today.setHours(0,0,0,0);
  return Math.min(
    Math.floor((today - startDate) / (1000 * 60 * 60 * 24)) + 1,
    100
  );
}

/* ---------- COUNTDOWN ---------- */
function renderCountdown() {
  const elapsed = daysElapsed();
  countdownEl.innerText = `Day ${elapsed} of 100 • ${100 - elapsed} days left`;
}

/* ---------- HABIT CRUD ---------- */
function addHabit() {
  const name = habitInput.value.trim();
  if (!name || habits[name]) return;

  habits[name] = { days: {} };
  save();
  render();
}

function editHabit(oldName) {
  const newName = prompt("Edit habit name", oldName);
  if (!newName || habits[newName]) return;

  habits[newName] = habits[oldName];
  delete habits[oldName];
  save();
  render();
}

function deleteHabit(habit) {
  if (!confirm("Delete this habit?")) return;

  delete habits[habit];

  // 🔥 IF NO HABITS LEFT — FULL RESET
  if (Object.keys(habits).length === 0) {
    dailyStats = {};
    localStorage.removeItem("dailyStats");
    destroyChart();
  }

  save();
  render();
}

/* ---------- TOGGLE ---------- */
function toggleDay(habit, date) {
  if (isPast(date)) return;
  habits[habit].days[date] = !habits[habit].days[date];
  updateDailyStats(date);
  save();
  render();
}

/* ---------- DAILY STATS ---------- */
function updateDailyStats(date) {
  if (Object.keys(habits).length === 0) return;

  let total = Object.keys(habits).length;
  let done = 0;

  for (let h in habits) {
    if (habits[h].days[date]) done++;
  }

  dailyStats[date] = { total, done };
}

/* ---------- HEATMAP ---------- */
function render() {
  const days = getNext100Days();
  habitTable.innerHTML = "";

  let header = "<tr><th>Habit</th>";
  days.forEach(d => {
    const cls = d === new Date().toISOString().split("T")[0] ? "today" : "";
    header += `<th class="${cls}">${d.slice(5)}</th>`;
  });
  header += "</tr>";
  habitTable.innerHTML += header;

  for (let habit in habits) {
    let row = `<tr><td>${habit}
      <button class="action-btn" onclick="editHabit('${habit}')">✏️</button>
      <button class="action-btn" onclick="deleteHabit('${habit}')">🗑️</button>
    </td>`;

    days.forEach(d => {
      const done = habits[habit].days[d];
      const locked = isPast(d);
      row += `<td class="cell ${done ? "done" : "not-done"} ${locked ? "locked" : ""}"
              onclick="toggleDay('${habit}','${d}')"></td>`;
    });
    row += "</tr>";
    habitTable.innerHTML += row;
  }

  renderConsistencyChart();
  renderSideProgress();
  renderCountdown();
}

/* ---------- CHART CONTROL ---------- */
function destroyChart() {
  if (consistencyChart) {
    consistencyChart.destroy();
    consistencyChart = null;
  }

  const ctx = consistencyCanvas.getContext("2d");
  ctx.clearRect(0, 0, consistencyCanvas.width, consistencyCanvas.height);
}

/* ---------- CONSISTENCY GRAPH ---------- */
function renderConsistencyChart() {
  // 🚫 ABSOLUTE STOP — NO HABITS
  if (Object.keys(habits).length === 0) {
    destroyChart();
    chartEmpty.style.display = "block";
    return;
  }

  chartEmpty.style.display = "none";

  const days = getNext100Days();
  const values = days.map(d =>
    dailyStats[d] && dailyStats[d].total
      ? dailyStats[d].done / dailyStats[d].total
      : 0
  );

  if (!consistencyChart) {
    consistencyChart = new Chart(consistencyCanvas, {
      type: "line",
      data: {
        labels: days.map(d => d.slice(5)),
        datasets: [{
          label: "Consistency",
          data: values,
          borderWidth: 2,
          tension: 0.3
        }]
      },
      options: {
        scales: {
          y: {
            min: 0,
            max: 1,
            ticks: {
              callback: v => `${Math.round(v * 100)}%`
            }
          }
        }
      }
    });
  } else {
    consistencyChart.data.datasets[0].data = values;
    consistencyChart.update();
  }
}

/* ---------- SIDE PROGRESS ---------- */
function renderSideProgress() {
  progressBox.innerHTML = "";

  if (Object.keys(habits).length === 0) {
    progressBox.innerHTML = "<p style='color:#777'>No habits yet</p>";
    return;
  }

  const totalDays = daysElapsed();

  for (let habit in habits) {
    const done = Object.keys(habits[habit].days)
      .filter(d => habits[habit].days[d] && new Date(d) <= new Date()).length;

    const percent = Math.round((done / totalDays) * 100 || 0);

    progressBox.innerHTML += `
      <div class="progress-row">
        <div>${habit} (${done}/${totalDays} → ${percent}%)</div>
        <div class="progress-bar">
          <div class="progress-fill" style="width:${percent}%"></div>
        </div>
      </div>`;
  }
}

/* ---------- STORAGE ---------- */
function save() {
  localStorage.setItem("habits", JSON.stringify(habits));
  localStorage.setItem("dailyStats", JSON.stringify(dailyStats));
}

render();