import { characters } from "./characters.js";

/**
 * 三态：0=无视，1=必须（✅），2=排除（❌）
 * 点击循环：0 -> 1 -> 2 -> 0
 */

const $ = (id) => document.getElementById(id);

const bandChips = $("bandChips");
const instChips = $("instChips");
const schoolChips = $("schoolChips");
const hairChips = $("hairChips");
const eyesChips = $("eyesChips");

const minYear = $("minYear");
const maxYear = $("maxYear");
const yearGuess = $("yearGuess");
const yearRel = $("yearRel");
const applyYearRel = $("applyYearRel");

const minHeight = $("minHeight");
const maxHeight = $("maxHeight");
const heightGuess = $("heightGuess");
const heightRel = $("heightRel");
const applyHeightRel = $("applyHeightRel");

const resetBtn = $("resetBtn");
const summary = $("summary");
const results = $("results");

// ====== 从数据库提取所有可选项 ======
const uniq = (arr) => [...new Set(arr)].filter(Boolean);

const ALL_BANDS = uniq(characters.map(c => c.band));
const ALL_SCHOOLS = uniq(characters.map(c => c.school));
const ALL_HAIR = uniq(characters.map(c => c.hair));
const ALL_EYES = uniq(characters.map(c => c.eyes));

const ALL_INSTRUMENTS = uniq(
  characters.flatMap(c => Array.isArray(c.instruments) ? c.instruments : [])
);

// ====== 状态存储：Map<option, state> ======
function makeStateMap(options){
  const m = new Map();
  options.forEach(o => m.set(o, 0));
  return m;
}

let state = {
  band: makeStateMap(ALL_BANDS),
  school: makeStateMap(ALL_SCHOOLS),
  hair: makeStateMap(ALL_HAIR),
  eyes: makeStateMap(ALL_EYES),
  instruments: makeStateMap(ALL_INSTRUMENTS),
  // 数值范围（空=不限制）
  minYear: "",
  maxYear: "",
  minHeight: "",
  maxHeight: ""
};

function stateToSets(map){
  const must = new Set();
  const ban = new Set();
  for (const [k, v] of map.entries()){
    if (v === 1) must.add(k);
    else if (v === 2) ban.add(k);
  }
  return { must, ban };
}

function chipMark(s){
  if (s === 1) return "✅";
  if (s === 2) return "❌";
  return "·";
}

function renderChips(container, map){
  container.innerHTML = "";
  for (const [label, s] of map.entries()){
    const div = document.createElement("div");
    div.className = `chip state-${s}`;

    const mark = document.createElement("span");
    mark.className = "mark";
    mark.textContent = chipMark(s);

    const text = document.createElement("span");
    text.textContent = label;

    div.append(mark, text);

    div.addEventListener("click", () => {
      const next = (s + 1) % 3;
      map.set(label, next);
      renderAll();
    });

    container.appendChild(div);
  }
}

// ====== 数值范围工具（来自 ↑ ↓ 反馈） ======
function applyRelationToRange(guessVal, rel, minInput, maxInput){
  const g = Number(guessVal);
  if (!Number.isFinite(g) || rel === "") return;

  if (rel === "="){
    minInput.value = String(g);
    maxInput.value = String(g);
  } else if (rel === ">"){
    minInput.value = String(g + 1);
    // max 不动
  } else if (rel === "<"){
    maxInput.value = String(g - 1);
    // min 不动
  }
}

// ====== 过滤逻辑 ======
function inRange(x, lo, hi){
  if (lo !== "" && Number.isFinite(Number(lo)) && x < Number(lo)) return false;
  if (hi !== "" && Number.isFinite(Number(hi)) && x > Number(hi)) return false;
  return true;
}

function passEnum(value, mustSet, banSet){
  if (banSet.has(value)) return false;
  if (mustSet.size === 0) return true;
  return mustSet.has(value);
}

function passInstruments(list, mustSet, banSet){
  const arr = Array.isArray(list) ? list : [];

  // 不能包含任何 ban
  for (const b of banSet){
    if (arr.includes(b)) return false;
  }

  // 必须包含所有 must
  for (const m of mustSet){
    if (!arr.includes(m)) return false;
  }

  return true;
}

function filterCharacters(){
  const bandSets = stateToSets(state.band);
  const schoolSets = stateToSets(state.school);
  const hairSets = stateToSets(state.hair);
  const eyesSets = stateToSets(state.eyes);
  const instSets = stateToSets(state.instruments);

  const loY = minYear.value.trim();
  const hiY = maxYear.value.trim();
  const loH = minHeight.value.trim();
  const hiH = maxHeight.value.trim();

  return characters.filter(c => {
    if (!passEnum(c.band, bandSets.must, bandSets.ban)) return false;
    if (!passEnum(c.school, schoolSets.must, schoolSets.ban)) return false;
    if (!passEnum(c.hair, hairSets.must, hairSets.ban)) return false;
    if (!passEnum(c.eyes, eyesSets.must, eyesSets.ban)) return false;
    if (!passInstruments(c.instruments, instSets.must, instSets.ban)) return false;

    if (!inRange(c.year, loY, hiY)) return false;
    if (!inRange(c.height, loH, hiH)) return false;

    return true;
  });
}

function renderResults(list){
  results.innerHTML = "";

  if (list.length === 0){
    results.innerHTML = `<div class="card muted">没有候选了：说明你的条件互相冲突（或者你点错了✅/❌）</div>`;
    return;
  }

  const sorted = [...list].sort((a, b) => {
    // 先按乐队，再按年级，再按身高
    if (a.band !== b.band) return String(a.band).localeCompare(String(b.band));
    if (a.year !== b.year) return a.year - b.year;
    return a.height - b.height;
  });

  for (const c of sorted){
    const item = document.createElement("div");
    item.className = "result-item";

    const img = document.createElement("img");
    img.src = c.image || "";
    img.alt = c.name;
    img.loading = "lazy";
    img.decoding = "async";
    img.addEventListener("error", () => { img.style.visibility = "hidden"; }, { once: true });

    const meta = document.createElement("div");
    meta.className = "result-meta";

    const name = document.createElement("div");
    name.className = "result-name";
    name.textContent = c.name;

    const sub = document.createElement("div");
    sub.className = "result-sub";
    sub.textContent = `${c.band} · ${c.school} · 年级 ${c.year} · ${c.height}cm · ${c.instruments.join("/")}`;

    meta.append(name, sub);
    item.append(img, meta);
    results.appendChild(item);
  }
}

function renderSummary(list){
  summary.className = "card muted";
  summary.textContent = `当前候选：${list.length} 人（数据库共 ${characters.length} 人）`;
}

// ====== 总渲染入口 ======
function renderAll(){
  renderChips(bandChips, state.band);
  renderChips(instChips, state.instruments);
  renderChips(schoolChips, state.school);
  renderChips(hairChips, state.hair);
  renderChips(eyesChips, state.eyes);

  const filtered = filterCharacters();
  renderSummary(filtered);
  renderResults(filtered);
}

// ====== 事件 ======
[minYear, maxYear, minHeight, maxHeight].forEach(el => {
  el.addEventListener("input", () => renderAll());
});

applyYearRel.addEventListener("click", () => {
  applyRelationToRange(yearGuess.value, yearRel.value, minYear, maxYear);
  renderAll();
});

applyHeightRel.addEventListener("click", () => {
  applyRelationToRange(heightGuess.value, heightRel.value, minHeight, maxHeight);
  renderAll();
});

resetBtn.addEventListener("click", () => {
  state = {
    band: makeStateMap(ALL_BANDS),
    school: makeStateMap(ALL_SCHOOLS),
    hair: makeStateMap(ALL_HAIR),
    eyes: makeStateMap(ALL_EYES),
    instruments: makeStateMap(ALL_INSTRUMENTS),
    minYear: "",
    maxYear: "",
    minHeight: "",
    maxHeight: ""
  };

  minYear.value = "";
  maxYear.value = "";
  minHeight.value = "";
  maxHeight.value = "";
  yearGuess.value = "";
  heightGuess.value = "";
  yearRel.value = "";
  heightRel.value = "";

  renderAll();
});

// 启动
renderAll();
