/* 주민 도감·생물 도감 화면과, 통합 검색에 끼워 넣는 주민·생물 결과 */
(() => {
  "use strict";

  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const CHO = "ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ";
  const cho = (s) => [...s].map((ch) => {
    const c = ch.charCodeAt(0) - 0xac00;
    return c >= 0 && c <= 11171 ? CHO[Math.floor(c / 588)] : ch;
  }).join("");
  const norm = (s) => String(s).toLowerCase().replace(/\s+/g, "");
  const matches = (hay, q) => {
    q = norm(q);
    if (!q) return true;
    return /^[ㄱ-ㅎ]+$/.test(q) ? cho(norm(hay)).includes(q) : norm(hay).includes(q);
  };
  const store = {
    get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
    set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
  };
  const uniq = (arr) => [...new Set(arr)].sort((a, b) => a.localeCompare(b, "ko"));
  const opts = (list, sel) => list.map((v) => `<option ${v === sel ? "selected" : ""}>${esc(v)}</option>`).join("");

  /* ───── 주민 ───── */
  // [이름, 영문명, 종, 성격, 성별, 생일, 취미, 말버릇, 버전]
  const V = VILLAGERS.map((r) => ({
    ko: r[0], en: r[1], species: r[2], pers: r[3], gender: r[4], bday: r[5],
    month: +r[5].split("/")[0], day: +r[5].split("/")[1], hobby: r[6], phrase: r[7], ver: r[8],
  }));
  const today = new Date();
  const isToday = (v) => v.month === today.getMonth() + 1 && v.day === today.getDate();

  const mine = () => new Set(store.get("acnh-mine", []));
  function villagerCard(v) {
    const isMine = mine().has(v.en);
    return `<div class="vcard ${isMine ? "mine" : ""}">
      <div class="vhead"><b>${isToday(v) ? "🎂 " : ""}${esc(v.ko)}</b> <span class="muted small">${esc(v.en)}</span>
        <span class="gender ${v.gender === "♂" ? "m" : "f"}">${v.gender}</span></div>
      <button class="minebtn" data-mine="${esc(v.en)}" aria-pressed="${isMine}">${isMine ? "🏠 우리 섬 주민" : "＋ 우리 섬 주민으로"}</button>
      <div class="small"><span class="tag">${esc(v.species)}</span><span class="tag">${esc(v.pers)}</span>
        ${v.ver !== "1.0.0" ? `<span class="tag new">${v.ver === "2.0.0" ? "2.0 추가" : "산리오"}</span>` : ""}</div>
      <div class="small muted">생일 ${v.month}월 ${v.day}일 · 취미 ${esc(v.hobby)} · 말버릇 “${esc(v.phrase)}”</div>
    </div>`;
  }

  function villagers(root, arg) {
    const state = { q: arg || "", species: "전체", pers: "전체", month: "전체", mineOnly: false };
    root.innerHTML = `
      <div class="filters">
        <input type="search" class="finput" placeholder="이름·종·성격·말버릇 (초성 가능)" value="${esc(state.q)}" data-f="q">
        <select data-f="species"><option value="전체">모든 종</option>${opts(uniq(V.map((v) => v.species)))}</select>
        <select data-f="pers"><option value="전체">모든 성격</option>${opts(uniq(V.map((v) => v.pers)))}</select>
        <select data-f="month"><option value="전체">모든 생일</option>${Array.from({ length: 12 }, (_, i) => `<option value="${i + 1}">${i + 1}월 생일</option>`).join("")}</select>
      </div>
      <div class="filters checks"><label><input type="checkbox" data-f="mineOnly"> 🏠 우리 섬 주민만 보기</label></div>
      <p class="muted small" data-count></p>
      <div class="vgrid" data-list></div>`;
    const draw = () => {
      const my = mine();
      const list = V.filter((v) =>
        (!state.mineOnly || my.has(v.en)) &&
        (state.species === "전체" || v.species === state.species) &&
        (state.pers === "전체" || v.pers === state.pers) &&
        (state.month === "전체" || v.month === +state.month) &&
        matches([v.ko, v.en, v.species, v.pers, v.phrase, v.hobby].join("|"), state.q));
      if (state.month !== "전체") list.sort((a, b) => a.day - b.day);
      root.querySelector("[data-count]").textContent = `${list.length}명 · 우리 섬 주민 ${my.size}명 (카드의 버튼으로 표시, 이 기기에 저장)`;
      root.querySelector("[data-list]").innerHTML = list.map(villagerCard).join("") ||
        `<p class="muted">조건에 맞는 주민이 없어요.</p>`;
    };
    root.addEventListener("input", (e) => {
      const f = e.target.dataset.f;
      if (f) { state[f] = e.target.type === "checkbox" ? e.target.checked : e.target.value; draw(); }
    });
    root.addEventListener("click", (e) => { if (e.target.dataset.mine) setTimeout(draw); });
    draw();
  }

  // 우리 섬 주민 버튼 (도감·검색 결과 어디서나)
  document.addEventListener("click", (e) => {
    const en = e.target.dataset && e.target.dataset.mine;
    if (!en) return;
    const set = mine();
    set.has(en) ? set.delete(en) : set.add(en);
    if (set.size > 10 && set.has(en)) { set.delete(en); alert("섬 주민은 최대 10명이에요."); }
    store.set("acnh-mine", [...set]);
    const on = set.has(en);
    e.target.textContent = on ? "🏠 우리 섬 주민" : "＋ 우리 섬 주민으로";
    e.target.setAttribute("aria-pressed", on);
    e.target.closest(".vcard").classList.toggle("mine", on);
  });

  /* ───── 생물 ───── */
  // [종류, 이름, 영문명, 가격, 장소, 날씨, 그림자/속도, 북 월비트, 남 월비트, 시각 24자리, 시간 표기]
  const TYPE_NAME = { fish: "🐟 물고기", bug: "🦋 곤충", sea: "🦀 해산물" };
  const C = CRITTERS.map((r) => ({
    type: r[0], ko: r[1], en: r[2], price: r[3], where: r[4], weather: r[5], shadow: r[6],
    mN: r[7], mS: r[8], hours: r[9], time: r[10],
  }));
  const inMonth = (bits, m) => !!(bits & (1 << (m - 1)));
  const nextM = (m) => (m % 12) + 1;
  const prevM = (m) => ((m + 10) % 12) + 1;

  function monthText(bits) {
    if (bits === 4095) return "연중";
    // 구간이 시작되는 달부터 12달을 한 바퀴 돌며 연속 구간을 묶음 (12월→1월 이어짐 포함)
    let m = 1;
    while (!(inMonth(bits, m) && !inMonth(bits, prevM(m)))) m++;
    const ranges = [];
    for (let i = 0; i < 12; i++, m = nextM(m)) {
      if (!inMonth(bits, m)) continue;
      if (!inMonth(bits, prevM(m))) ranges.push([m, m]);
      else ranges[ranges.length - 1][1] = m;
    }
    return ranges.map(([x, y]) => (x === y ? `${x}월` : `${x}~${y}월`)).join(", ");
  }

  const caught = () => new Set(store.get("acnh-caught", []));
  const bonus = (c) => c.type === "fish" ? "저스틴" : c.type === "bug" ? "레온" : "";

  function critterRow(c, month, hemi, got) {
    const bits = hemi === "N" ? c.mN : c.mS;
    const last = bits !== 4095 && inMonth(bits, month) && !inMonth(bits, nextM(month));
    const fresh = bits !== 4095 && inMonth(bits, month) && !inMonth(bits, prevM(month));
    const b = bonus(c);
    return `<label class="crow ${got ? "got" : ""}">
      <input type="checkbox" data-caught="${esc(c.en)}" ${got ? "checked" : ""}>
      <div class="cmain">
        <div><b>${esc(c.ko)}</b> <span class="muted small">${esc(c.en)}</span>
          ${last ? `<span class="tag warnTag">이번 달까지</span>` : ""}${fresh ? `<span class="tag new">이번 달 새로</span>` : ""}</div>
        <div class="small muted">${esc(c.where)} · ${esc(c.time)} · ${esc(monthText(bits))}${c.shadow ? " · " + esc(c.shadow) : ""}${c.weather ? " · " + esc(c.weather) : ""}</div>
      </div>
      <div class="cprice"><b>${c.price.toLocaleString()}</b><span class="small muted">벨</span>
        ${b ? `<div class="small muted">${b} ${(c.price * 1.5).toLocaleString()}</div>` : ""}</div>
    </label>`;
  }

  function critters(root, arg) {
    const now = new Date();
    const state = {
      type: "all", month: now.getMonth() + 1, hemi: store.get("acnh-hemi", "N"),
      nowOnly: false, lastOnly: false, notCaught: false, sort: "price", q: arg || "",
    };
    root.innerHTML = `
      <div class="filters">
        <input type="search" class="finput" placeholder="이름 검색 (초성 가능)" value="${esc(state.q)}" data-f="q">
        <select data-f="type"><option value="all">모든 종류</option>${Object.entries(TYPE_NAME).map(([k, v]) => `<option value="${k}">${v}</option>`).join("")}</select>
        <select data-f="month">${Array.from({ length: 12 }, (_, i) => `<option value="${i + 1}" ${i + 1 === state.month ? "selected" : ""}>${i + 1}월</option>`).join("")}<option value="0">모든 달</option></select>
        <select data-f="hemi"><option value="N" ${state.hemi === "N" ? "selected" : ""}>북반구</option><option value="S" ${state.hemi === "S" ? "selected" : ""}>남반구</option></select>
        <select data-f="sort"><option value="price">비싼 순</option><option value="name">이름 순</option></select>
      </div>
      <div class="filters checks">
        <label><input type="checkbox" data-f="nowOnly"> 지금 시각에 나오는 것만</label>
        <label><input type="checkbox" data-f="lastOnly"> 이번 달이 마지막인 것만</label>
        <label><input type="checkbox" data-f="notCaught"> 아직 안 잡은 것만</label>
      </div>
      <p class="muted small" data-count></p>
      <div class="clist" data-list></div>`;
    const draw = () => {
      const got = caught();
      const m = +state.month, hour = new Date().getHours();
      let list = C.filter((c) => {
        const bits = state.hemi === "N" ? c.mN : c.mS;
        return (state.type === "all" || c.type === state.type) &&
          (!m || inMonth(bits, m)) &&
          (!state.nowOnly || c.hours[hour] === "1") &&
          (!state.lastOnly || (m && bits !== 4095 && !inMonth(bits, nextM(m)))) &&
          (!state.notCaught || !got.has(c.en)) &&
          matches(c.ko + "|" + c.en, state.q);
      });
      list.sort(state.sort === "price" ? (a, b) => b.price - a.price : (a, b) => a.ko.localeCompare(b.ko, "ko"));
      const total = C.filter((c) => state.type === "all" || c.type === state.type);
      root.querySelector("[data-count]").textContent =
        `${list.length}종 표시 · 잡은 생물 ${total.filter((c) => got.has(c.en)).length}/${total.length} (체크하면 이 기기에 저장)`;
      root.querySelector("[data-list]").innerHTML = list.map((c) => critterRow(c, m || now.getMonth() + 1, state.hemi, got.has(c.en))).join("") ||
        `<p class="muted">조건에 맞는 생물이 없어요.</p>`;
    };
    root.addEventListener("input", (e) => {
      const t = e.target;
      if (t.dataset.caught !== undefined) {
        const set = caught();
        t.checked ? set.add(t.dataset.caught) : set.delete(t.dataset.caught);
        store.set("acnh-caught", [...set]);
        t.closest(".crow").classList.toggle("got", t.checked);
        return;
      }
      const f = t.dataset.f;
      if (!f) return;
      state[f] = t.type === "checkbox" ? t.checked : t.value;
      if (f === "hemi") store.set("acnh-hemi", t.value);
      draw();
    });
    draw();
  }

  /* ───── 통합 검색에 붙는 결과 ───── */
  function searchExtra(query) {
    const q = query.trim();
    if (!q) return { html: "", count: 0 };
    const vs = V.filter((v) => matches(v.ko + "|" + v.en, q) || norm(v.species) === norm(q) || norm(v.pers) === norm(q));
    const cs = C.filter((c) => matches(c.ko + "|" + c.en, q));
    const m = new Date().getMonth() + 1, hemi = store.get("acnh-hemi", "N"), got = caught();
    let html = "";
    if (cs.length) {
      html += `<h3 class="section">🎣 생물 ${cs.length}종</h3><div class="clist">` +
        cs.slice(0, 8).map((c) => critterRow(c, m, hemi, got.has(c.en))).join("") + `</div>` +
        (cs.length > 8 ? `<p><a href="#/critters/${encodeURIComponent(q)}">생물 도감에서 ${cs.length}종 모두 보기 →</a></p>` : "");
    }
    if (vs.length) {
      html += `<h3 class="section">🐻 주민 ${vs.length}명</h3><div class="vgrid">` + vs.slice(0, 8).map(villagerCard).join("") + `</div>` +
        (vs.length > 8 ? `<p><a href="#/villagers/${encodeURIComponent(q)}">주민 도감에서 ${vs.length}명 모두 보기 →</a></p>` : "");
    }
    return { html, count: vs.length + cs.length };
  }

  // 체크박스는 검색 결과 화면에서도 저장
  document.addEventListener("change", (e) => {
    const t = e.target;
    if (t.dataset.caught === undefined || t.closest("[data-widget]")) return;
    const set = caught();
    t.checked ? set.add(t.dataset.caught) : set.delete(t.dataset.caught);
    store.set("acnh-caught", [...set]);
    t.closest(".crow").classList.toggle("got", t.checked);
  });

  /* ───── 홈 화면 '이번 달' 보조 정보 ───── */
  function monthlyExtra(m) {
    const hemi = store.get("acnh-hemi", "N");
    const bitsOf = (c) => (hemi === "N" ? c.mN : c.mS);
    const leaving = C.filter((c) => bitsOf(c) !== 4095 && inMonth(bitsOf(c), m) && !inMonth(bitsOf(c), nextM(m)));
    const bdays = V.filter((v) => v.month === m).sort((a, b) => a.day - b.day);
    const my = mine();
    const now = new Date(); now.setHours(0, 0, 0, 0);
    const until = (v) => {
      let d = new Date(now.getFullYear(), v.month - 1, v.day);
      if (d < now) d = new Date(now.getFullYear() + 1, v.month - 1, v.day);
      return Math.round((d - now) / 86400000);
    };
    const mineList = V.filter((v) => my.has(v.en)).map((v) => [v, until(v)]).sort((a, b) => a[1] - b[1]);
    const myHtml = my.size
      ? `<div class="month-item">🏠 우리 섬 주민 생일: ${mineList.slice(0, 3).map(([v, d]) =>
          `<b>${esc(v.ko)}</b> ${v.month}/${v.day} <span class="tag ${d <= 7 ? "warnTag" : ""}">${d === 0 ? "오늘!" : "D-" + d}</span>`).join(" ")}</div>`
      : `<div class="month-item muted small">🏠 <a href="#/villagers">주민 도감</a>에서 우리 섬 주민을 표시하면 생일을 미리 알려 줘요.</div>`;
    const todays = V.filter(isToday);
    return `
      <div class="month-item">🎣 <a href="#/critters">이번 달이 마지막인 생물 <b>${leaving.length}종</b></a>
        <span class="muted small">(${leaving.slice(0, 4).map((c) => esc(c.ko)).join(", ")}${leaving.length > 4 ? " …" : ""})</span></div>
      <div class="month-item">🎂 <a href="#/villagers">${m}월 생일 주민 ${bdays.length}명</a>
        ${todays.length ? `<span class="small"> · 오늘: <b>${todays.map((v) => esc(v.ko)).join(", ")}</b></span>` : ""}</div>` + myHtml;
  }

  window.Widgets = { villagers, critters, searchExtra, monthlyExtra, util: { esc, matches, store, cho, norm } };
})();
