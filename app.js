const MAX_ITEMS = 200;
const MAX_PRIZE_ROWS = 200;
const palette = [
  ["#ff89b7", "#ffe1ed"],
  ["#72d6ff", "#dff6ff"],
  ["#ffd56f", "#fff3cc"],
  ["#9ce680", "#e8ffd9"],
  ["#b59cff", "#eee8ff"],
  ["#ff9b72", "#ffe7dc"],
  ["#75dfc8", "#dcfff8"],
  ["#f2a7ff", "#fbddff"],
];

const modeTitle = document.querySelector("#modeTitle");
const nameModeButton = document.querySelector("#nameModeButton");
const prizeModeButton = document.querySelector("#prizeModeButton");
const nameModePanel = document.querySelector("#nameModePanel");
const prizeModePanel = document.querySelector("#prizeModePanel");
const nameInput = document.querySelector("#nameInput");
const itemCount = document.querySelector("#itemCount");
const buildButton = document.querySelector("#buildButton");
const sampleButton = document.querySelector("#sampleButton");
const resetButton = document.querySelector("#resetButton");
const prizeList = document.querySelector("#prizeList");
const prizeCount = document.querySelector("#prizeCount");
const addPrizeButton = document.querySelector("#addPrizeButton");
const buildPrizeButton = document.querySelector("#buildPrizeButton");
const resetPrizeButton = document.querySelector("#resetPrizeButton");
const shuffleButton = document.querySelector("#shuffleButton");
const capsuleBin = document.querySelector("#capsuleBin");
const emptyState = document.querySelector("#emptyState");
const claw = document.querySelector("#claw");
const machineStatus = document.querySelector("#machineStatus");
const machineHint = document.querySelector("#machineHint");
const remainingCount = document.querySelector("#remainingCount");
const statusHint = document.querySelector("#statusHint");
const pickedCount = document.querySelector("#pickedCount");
const resultText = document.querySelector("#resultText");
const resultHelp = document.querySelector("#resultHelp");
const openedCapsule = document.querySelector("#openedCapsule");
const historyButton = document.querySelector("#historyButton");
const historyModal = document.querySelector("#historyModal");
const closeHistoryButton = document.querySelector("#closeHistoryButton");
const historyList = document.querySelector("#historyList");
const historyEmpty = document.querySelector("#historyEmpty");

let activeMode = "names";
let capsules = [];
let picked = [];
let isDrawing = false;

const sampleNames = [
  "참가자 001",
  "참가자 002",
  "참가자 003",
  "참가자 004",
  "참가자 005",
  "참가자 006",
  "참가자 007",
  "참가자 008",
  "참가자 009",
  "참가자 010",
  "참가자 011",
  "참가자 012",
];

const defaultPrizeRows = [
  { label: "1등", count: 1 },
  { label: "2등", count: 2 },
  { label: "3등", count: 3 },
  { label: "꽝", count: 14 },
];

nameModeButton.addEventListener("click", () => switchMode("names"));
prizeModeButton.addEventListener("click", () => switchMode("prizes"));
nameInput.addEventListener("input", () => {
  updateInputCount();
  persistState();
});
buildButton.addEventListener("click", buildNameCapsules);
sampleButton.addEventListener("click", () => {
  nameInput.value = sampleNames.join("\n");
  updateInputCount();
  buildNameCapsules();
});
resetButton.addEventListener("click", resetAll);
addPrizeButton.addEventListener("click", () => {
  if (prizeList.children.length >= MAX_PRIZE_ROWS) {
    setStatus(`등수는 최대 ${MAX_PRIZE_ROWS}개까지 추가할 수 있습니다`);
    return;
  }

  addPrizeRow({ label: `${prizeList.children.length + 1}등`, count: 1 });
  updatePrizeCount();
  persistState();
});
buildPrizeButton.addEventListener("click", buildPrizeCapsules);
resetPrizeButton.addEventListener("click", resetAll);
shuffleButton.addEventListener("click", shuffleCapsules);
historyButton.addEventListener("click", openHistory);
closeHistoryButton.addEventListener("click", closeHistory);
historyModal.addEventListener("click", (event) => {
  if (event.target === historyModal) closeHistory();
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") closeHistory();
});

restoreState();
if (!prizeList.children.length) renderPrizeRows(defaultPrizeRows);
switchMode(activeMode, { skipPersist: true });
updateInputCount();
updatePrizeCount();
render();

function switchMode(mode, options = {}) {
  activeMode = mode;
  const isNameMode = mode === "names";

  nameModeButton.classList.toggle("active", isNameMode);
  prizeModeButton.classList.toggle("active", !isNameMode);
  nameModeButton.setAttribute("aria-selected", String(isNameMode));
  prizeModeButton.setAttribute("aria-selected", String(!isNameMode));
  nameModePanel.hidden = !isNameMode;
  prizeModePanel.hidden = isNameMode;

  modeTitle.textContent = isNameMode
    ? "최대 200개 리스트를 캡슐로 만들기"
    : "등수 캡슐 만들기";
  machineHint.textContent = isNameMode
    ? "원하는 캡슐을 클릭하세요"
    : "캡슐을 마우스로 클릭해주세요";
  statusHint.textContent = isNameMode
    ? "리스트 개수와 캡슐 개수는 항상 같습니다."
    : "등수 항목과 캡슐 총합은 각각 최대 200개까지 가능합니다.";

  if (!options.skipPersist) persistState();
}

function parseNameInput() {
  return nameInput.value
    .split(/[\n,\t]+/)
    .map((item) => item.trim())
    .filter(Boolean)
    .slice(0, MAX_ITEMS);
}

function updateInputCount() {
  const count = parseNameInput().length;
  itemCount.textContent = `${count} / ${MAX_ITEMS}`;
  itemCount.classList.toggle("warning", count >= MAX_ITEMS);
}

function buildNameCapsules() {
  const items = parseNameInput();

  if (!items.length) {
    setStatus("리스트를 먼저 입력해주세요");
    nameInput.focus();
    return;
  }

  switchMode("names");
  capsules = items.map((label, index) => createCapsule(label, index, "이름"));
  picked = [];
  openedCapsule.hidden = true;
  resultText.textContent = "캡슐을 선택해주세요";
  resultHelp.textContent = "캡슐 수는 입력한 리스트 개수와 같습니다.";
  setStatus(`${capsules.length}개 캡슐 준비 완료`);
  persistState();
  render();
  shakeCapsules();
}

function getPrizeRows() {
  return [...prizeList.querySelectorAll(".prize-row")]
    .map((row) => ({
      label: row.querySelector(".prize-label").value.trim(),
      count: Number(row.querySelector(".prize-count").value || 0),
    }))
    .filter((row) => row.label && row.count > 0);
}

function getPrizeTotal() {
  return getPrizeRows().reduce((total, row) => total + row.count, 0);
}

function updatePrizeCount() {
  const total = getPrizeTotal();
  const rowCount = prizeList.children.length;
  prizeCount.textContent = `캡슐 ${total} / ${MAX_ITEMS} · 등수 ${rowCount} / ${MAX_PRIZE_ROWS}`;
  prizeCount.classList.toggle("warning", total > MAX_ITEMS || total === MAX_ITEMS);
  addPrizeButton.disabled = rowCount >= MAX_PRIZE_ROWS;
}

function buildPrizeCapsules() {
  const rows = getPrizeRows();
  const total = getPrizeTotal();

  if (!rows.length) {
    setStatus("등수와 개수를 먼저 입력해주세요");
    prizeList.querySelector("input")?.focus();
    return;
  }

  if (total > MAX_ITEMS) {
    setStatus("캡슐은 최대 200개까지 가능합니다");
    return;
  }

  if (prizeList.children.length > MAX_PRIZE_ROWS) {
    setStatus("등수는 최대 200개까지 가능합니다");
    return;
  }

  switchMode("prizes");
  const items = rows.flatMap((row) => Array.from({ length: row.count }, () => row.label));
  capsules = shuffleArray(items).map((label, index) => createCapsule(label, index, "등수"));
  picked = [];
  openedCapsule.hidden = true;
  resultText.textContent = "캡슐을 선택해주세요";
  resultHelp.textContent = "등수별 개수만큼 캡슐이 들어갔고, 뽑힌 캡슐은 다시 나오지 않습니다.";
  setStatus(`${capsules.length}개 등수 캡슐 준비 완료`);
  persistState();
  render();
  shakeCapsules();
}

function createCapsule(label, index, group) {
  return {
    id: crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${index}`,
    label,
    group,
    color: palette[index % palette.length],
    x: randomBetween(4, 86),
    y: randomBetween(12, 78),
    rotate: randomBetween(-22, 22),
    size: randomBetween(42, 58),
  };
}

function renderPrizeRows(rows) {
  prizeList.innerHTML = "";
  rows.slice(0, MAX_PRIZE_ROWS).forEach(addPrizeRow);
}

function addPrizeRow(row = { label: "", count: 1 }) {
  if (prizeList.children.length >= MAX_PRIZE_ROWS) return;

  const wrapper = document.createElement("div");
  wrapper.className = "prize-row";
  wrapper.innerHTML = `
    <input class="prize-label" type="text" value="${escapeAttribute(row.label)}" aria-label="등수 이름" placeholder="1등" />
    <input class="prize-count" type="number" value="${Number(row.count) || 1}" aria-label="캡슐 개수" min="0" max="200" />
    <button class="remove-prize-button" type="button" aria-label="등수 삭제">×</button>
  `;
  wrapper.querySelectorAll("input").forEach((input) => {
    input.addEventListener("input", () => {
      updatePrizeCount();
      persistState();
    });
  });
  wrapper.querySelector(".remove-prize-button").addEventListener("click", () => {
    wrapper.remove();
    if (!prizeList.children.length) addPrizeRow({ label: "1등", count: 1 });
    updatePrizeCount();
    persistState();
  });
  prizeList.appendChild(wrapper);
}

function render() {
  capsuleBin.querySelectorAll(".capsule").forEach((node) => node.remove());
  emptyState.hidden = capsules.length > 0;

  capsules.forEach((capsule) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "capsule";
    button.style.setProperty("--x", `${capsule.x}%`);
    button.style.setProperty("--y", `${capsule.y}%`);
    button.style.setProperty("--rotate", `${capsule.rotate}deg`);
    button.style.setProperty("--size", `${capsule.size}px`);
    button.style.setProperty("--top", capsule.color[0]);
    button.style.setProperty("--bottom", capsule.color[1]);
    button.setAttribute("aria-label", `${capsule.label} 캡슐 뽑기`);
    button.dataset.id = capsule.id;
    button.innerHTML = "<span></span><span></span>";
    button.addEventListener("click", () => drawCapsule(capsule.id, button));
    capsuleBin.appendChild(button);
  });

  remainingCount.textContent = capsules.length;
  pickedCount.textContent = picked.length;
  renderHistory();
}

async function drawCapsule(id, node) {
  if (isDrawing) return;
  const capsule = capsules.find((item) => item.id === id);
  if (!capsule) return;

  isDrawing = true;
  setStatus("집게 이동 중");
  resultHelp.textContent = "집게가 선택한 캡슐을 잡으러 갑니다.";

  const binBox = capsuleBin.getBoundingClientRect();
  const capsuleBox = node.getBoundingClientRect();
  const x = capsuleBox.left + capsuleBox.width / 2 - binBox.left;
  const y = capsuleBox.top - binBox.top;

  claw.style.setProperty("--claw-x", `${x}px`);
  claw.style.setProperty("--claw-drop", `${Math.max(86, y + 28)}px`);
  claw.classList.add("moving");
  await wait(580);
  claw.classList.add("dropping");
  await wait(620);

  node.classList.add("grabbed");
  setStatus("캡슐 꺼내는 중");
  await wait(480);

  capsules = capsules.filter((item) => item.id !== id);
  picked.push({
    label: capsule.label,
    group: capsule.group || (activeMode === "prizes" ? "등수" : "이름"),
    drawnAt: new Date().toISOString(),
  });

  openedCapsule.hidden = false;
  openedCapsule.style.setProperty("--top", capsule.color[0]);
  openedCapsule.style.setProperty("--bottom", capsule.color[1]);
  resultText.textContent = capsule.label;
  resultHelp.textContent = "이미 뽑힌 캡슐은 다시 나오지 않습니다.";
  setStatus(`${capsule.label} 뽑힘`);

  claw.classList.remove("dropping", "moving");
  persistState();
  render();
  isDrawing = false;

  if (!capsules.length) {
    setStatus("모든 캡슐을 뽑았습니다");
    resultHelp.textContent = "새 리스트나 등수 입력으로 다시 시작할 수 있습니다.";
  }
}

function shuffleCapsules() {
  if (isDrawing || !capsules.length) return;
  capsules = capsules.map((capsule) => ({
    ...capsule,
    x: randomBetween(4, 86),
    y: randomBetween(12, 78),
    rotate: randomBetween(-22, 22),
  }));
  setStatus("캡슐을 섞었습니다");
  persistState();
  render();
  shakeCapsules();
}

function shakeCapsules() {
  capsuleBin.classList.remove("capsules-shaking");
  requestAnimationFrame(() => {
    capsuleBin.classList.add("capsules-shaking");
  });
}

function renderHistory() {
  historyList.innerHTML = picked
    .map(
      (item, index) => `
        <li>
          <span>${index + 1}</span>
          <strong>${escapeHtml(item.label)}</strong>
          <small>${escapeHtml(item.group || "")} ${formatTime(item.drawnAt)}</small>
        </li>
      `
    )
    .join("");
  historyEmpty.hidden = picked.length > 0;
}

function openHistory() {
  renderHistory();
  historyModal.hidden = false;
  closeHistoryButton.focus();
}

function closeHistory() {
  historyModal.hidden = true;
}

function resetAll() {
  capsules = [];
  picked = [];
  nameInput.value = "";
  renderPrizeRows(defaultPrizeRows);
  openedCapsule.hidden = true;
  resultText.textContent = "아직 뽑지 않았습니다";
  resultHelp.textContent = "캡슐을 직접 선택하면 집게가 와서 뽑아줍니다.";
  setStatus("대기 중");
  localStorage.removeItem("capsuleClawState");
  updateInputCount();
  updatePrizeCount();
  render();
}

function persistState() {
  localStorage.setItem(
    "capsuleClawState",
    JSON.stringify({
      mode: activeMode,
      input: nameInput.value,
      prizeRows: getPrizeRows(),
      capsules,
      picked,
    })
  );
}

function restoreState() {
  const saved = localStorage.getItem("capsuleClawState");
  if (!saved) return;

  try {
    const state = JSON.parse(saved);
    activeMode = state.mode === "prizes" ? "prizes" : "names";
    nameInput.value = state.input || "";
    renderPrizeRows(Array.isArray(state.prizeRows) && state.prizeRows.length ? state.prizeRows : defaultPrizeRows);
    capsules = Array.isArray(state.capsules) ? state.capsules : [];
    picked = Array.isArray(state.picked) ? state.picked : [];
    setStatus(capsules.length ? "저장된 캡슐 복원" : "대기 중");
  } catch {
    localStorage.removeItem("capsuleClawState");
  }
}

function setStatus(message) {
  machineStatus.textContent = message;
}

function shuffleArray(items) {
  return [...items].sort(() => Math.random() - 0.5);
}

function randomBetween(min, max) {
  return Math.round(min + Math.random() * (max - min));
}

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function formatTime(value) {
  return new Intl.DateTimeFormat("ko-KR", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).format(new Date(value));
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => {
    const map = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;",
    };
    return map[char];
  });
}

function escapeAttribute(value) {
  return escapeHtml(value).replace(/`/g, "&#096;");
}
