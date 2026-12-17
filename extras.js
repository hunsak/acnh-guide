/* DIY 레시피 검색, 무 가격 기록장, 미술품·화석·K.K. 노래·너굴 마일 업적 체크리스트 */
(() => {
  "use strict";
  const { esc, matches, store } = Widgets.util;

  /* ───── 공통: 체크 저장 ───── */
  const getSet = (key) => new Set(store.get(key, []));
  function toggleIn(key, id, on) {
    const set = getSet(key);
    on ? set.add(id) : set.delete(id);
    store.set(key, [...set]);
  }

  /* 목록 + 검색 + 체크 + '안 한 것만' 을 갖춘 공통 화면 */
  function listWidget(root, arg, cfg) {
    const state = { q: arg || "", only: false, filter: "all" };
    root.innerHTML = `
      <div class="filters">
        <input type="search" class="finput" placeholder="${esc(cfg.placeholder)}" value="${esc(state.q)}" data-f="q">
        ${cfg.filters ? `<select data-f="filter"><option value="all">${esc(cfg.filters.all)}</option>${cfg.filters.options.map((o) => `<option>${esc(o)}</option>`).join("")}</select>` : ""}
      </div>
      ${cfg.key ? `<div class="filters checks"><label><input type="checkbox" data-f="only"> ${esc(cfg.onlyLabel)}</label></div>` : ""}
      <p class="muted small" data-count></p>
      <div class="${cfg.grid ? "vgrid" : "clist"}" data-list></div>
      <p data-more></p>`;
    let limit = cfg.limit || Infinity;
    const draw = () => {
      const done = cfg.key ? getSet(cfg.key) : new Set();
      const list = cfg.items.filter((it) =>
        (!state.only || !done.has(cfg.id(it))) &&
        (state.filter === "all" || cfg.filters.match(it, state.filter)) &&
        matches(cfg.text(it), state.q));
      root.querySelector("[data-count]").textContent =
        `${list.length}개 표시` + (cfg.key ? ` · ${cfg.doneLabel} ${cfg.items.filter((it) => done.has(cfg.id(it))).length}/${cfg.items.length} (체크하면 이 기기에 저장)` : "");
      root.querySelector("[data-list]").innerHTML =
        list.slice(0, limit).map((it) => cfg.render(it, done.has(cfg.id(it)))).join("") || `<p class="muted">찾는 항목이 없어요.</p>`;
      root.querySelector("[data-more]").innerHTML = list.length > limit
        ? `<button class="more" data-more-btn>${list.length - limit}개 더 보기</button>` : "";
    };
    root.addEventListener("input", (e) => {
      const t = e.target;
      if (t.dataset.done !== undefined) {
        toggleIn(cfg.key, t.dataset.done, t.checked);
        t.closest(".crow, .vcard").classList.toggle("got", t.checked);
        return;
      }
      const f = t.dataset.f;
      if (!f) return;
      state[f] = t.type === "checkbox" ? t.checked : t.value;
      limit = cfg.limit || Infinity;
      draw();
    });
    root.addEventListener("click", (e) => {
      if (e.target.matches("[data-more-btn]")) { limit = Infinity; draw(); }
    });
    draw();
  }

  /* ───── DIY 레시피 ───── */
  // [이름, 영문명, 분류, [[재료, 개수]], 얻는 곳, 시즌, 판매가]
  const R = RECIPES.map((r) => ({ ko: r[0], en: r[1], cat: r[2], mats: r[3], src: r[4], season: r[5], sell: r[6] }));
  const recipeCard = (r, got) => `<label class="crow ${got ? "got" : ""}">
      <input type="checkbox" data-done="${esc(r.en)}" ${got ? "checked" : ""} aria-label="배운 레시피">
      <div class="cmain">
        <div><b>${esc(r.ko)}</b> <span class="muted small">${esc(r.en)}</span>
          <span class="tag">${esc(r.cat)}</span>${r.season ? `<span class="tag new">${esc(r.season)}</span>` : ""}</div>
        <div class="small">🧰 ${r.mats.map(([m, n]) => `${esc(m)} ×${n}`).join(", ")}</div>
        <div class="small muted">📍 ${esc(r.src)}${r.sell ? ` · 판매 ${r.sell.toLocaleString()}벨` : ""}</div>
      </div></label>`;
  function recipes(root, arg) {
    listWidget(root, arg, {
      items: R, key: "acnh-recipes", limit: 60,
      placeholder: "레시피 이름 또는 재료 (예: 금광석, 벚꽃잎)",
      onlyLabel: "아직 안 배운 것만", doneLabel: "배운 레시피",
      filters: { all: "모든 분류", options: [...new Set(R.map((r) => r.cat))].sort(), match: (r, f) => r.cat === f },
      id: (r) => r.en, text: (r) => [r.ko, r.en, r.src, r.season, ...r.mats.map((m) => m[0])].join("|"),
      render: recipeCard,
    });
  }

  /* ───── 미술품 ───── */
  // [이름, 영문명, 실제 작품명, 작가, 종류, 가품 있음]
  const A = ART.map((a) => ({ ko: a[0], en: a[1], real: a[2], artist: a[3], kind: a[4], fake: a[5], realKo: a[6] }));
  const artCard = (a, got) => `<label class="crow ${got ? "got" : ""}">
      <input type="checkbox" data-done="${esc(a.en)}" ${got ? "checked" : ""} aria-label="기증함">
      <div class="cmain">
        <div><b>${esc(a.ko)}</b> <span class="tag">${a.kind}</span>
          ${a.fake ? `<span class="tag warnTag">가품 있음</span>` : `<span class="tag new">항상 진품</span>`}</div>
        <div class="small muted">실제 작품: <b>${esc(a.realKo || a.real)}</b> (${esc(a.real)}) — ${esc(a.artist)}</div>
        ${a.fake ? `<div class="small"><a href="https://www.google.com/search?q=${encodeURIComponent("모동숲 " + a.ko + " 가품 구별")}" target="_blank" rel="noopener">가품 구별법 찾아보기 ↗</a></div>` : ""}
      </div></label>`;
  function art(root, arg) {
    listWidget(root, arg, {
      items: A, key: "acnh-art", placeholder: "작품 이름 또는 실제 작품명 (예: 모나리자, Mona Lisa)",
      onlyLabel: "아직 기증 안 한 것만", doneLabel: "기증한 작품",
      filters: { all: "모든 작품", options: ["가품 있음", "항상 진품", "그림", "조각"],
        match: (a, f) => (f === "가품 있음" ? a.fake : f === "항상 진품" ? !a.fake : a.kind === f) },
      id: (a) => a.en, text: (a) => [a.ko, a.en, a.real, a.realKo, a.artist].join("|"), render: artCard,
    });
  }

  /* ───── 화석 ───── */
  // 화석 이름은 게임 표기(예: 티렉스)라서 흔히 부르는 이름도 검색되게 함
  const DINO = { "T. Rex": "티라노사우루스", "Brachiosaurus": "브라키오사우루스", "Triceratops": "트리케라톱스" };
  const F = FOSSILS.map((f) => ({ ko: f[0], en: f[1], group: f[2], sell: f[3], alias: DINO[f[2]] || "" }));
  const fossilCard = (f, got) => `<label class="crow ${got ? "got" : ""}">
      <input type="checkbox" data-done="${esc(f.en)}" ${got ? "checked" : ""} aria-label="기증함">
      <div class="cmain"><b>${esc(f.ko)}</b> <span class="muted small">${esc(f.en)}</span>
        ${f.group && f.group !== f.en ? `<div class="small muted">${esc(f.group)} 세트</div>` : ""}</div>
      <div class="cprice"><b>${f.sell.toLocaleString()}</b><span class="small muted">벨</span></div></label>`;
  function fossils(root, arg) {
    listWidget(root, arg, {
      items: F, key: "acnh-fossils", placeholder: "화석 이름 (예: 티라노, 트리케라)",
      onlyLabel: "아직 기증 안 한 것만", doneLabel: "기증한 화석",
      id: (f) => f.en, text: (f) => [f.ko, f.en, f.group, f.alias].join("|"), render: fossilCard,
    });
  }

  /* ───── K.K. 노래 ───── */
  const S = SONGS.map((s) => ({ ko: s[0], en: s[1], concertOnly: s[2] }));
  const songCard = (s, got) => `<label class="crow ${got ? "got" : ""}">
      <input type="checkbox" data-done="${esc(s.en)}" ${got ? "checked" : ""} aria-label="가지고 있음">
      <div class="cmain"><b>${esc(s.ko)}</b> <span class="muted small">${esc(s.en)}</span>
        ${s.concertOnly ? `<span class="tag warnTag">콘서트에서만</span>` : ""}</div></label>`;
  function songs(root, arg) {
    listWidget(root, arg, {
      items: S, key: "acnh-songs", placeholder: "노래 제목 (한국어·영어)",
      onlyLabel: "아직 없는 노래만", doneLabel: "모은 노래",
      filters: { all: "모든 노래", options: ["콘서트에서만", "상점에서도 살 수 있음"], match: (s, f) => (f === "콘서트에서만") === s.concertOnly },
      id: (s) => s.en, text: (s) => s.ko + "|" + s.en, render: songCard,
    });
  }

  /* ───── 너굴 마일 업적 ───── */
  const AC = ACHIEVEMENTS.map((a) => ({ id: a[0], text: a[1], tiers: a[2] }));
  function achCard(a) {
    const done = store.get("acnh-ach", {})[a.id] || 0;
    const total = a.tiers.reduce((s, t) => s + t[1], 0);
    const showGoal = a.tiers.some((t) => t[0] > 1);
    return `<div class="crow ${done >= a.tiers.length ? "got" : ""}">
      <div class="cmain">
        <div><b>${esc(a.text)}</b> ${a.tiers.length === 1 ? `<span class="tag new">한 번이면 끝</span>` : ""}</div>
        <div class="tiers">${a.tiers.map((t, i) => `<label class="tier ${i < done ? "on" : ""}">
          <input type="checkbox" data-ach="${a.id}" data-tier="${i + 1}" ${i < done ? "checked" : ""}>
          ${showGoal && t[0] ? t[0].toLocaleString() + " → " : ""}${t[1].toLocaleString()}</label>`).join("")}</div>
      </div>
      <div class="cprice"><b>${total.toLocaleString()}</b><span class="small muted">마일</span></div></div>`;
  }
  function achievements(root, arg) {
    const state = { q: arg || "", only: false, easy: false };
    root.innerHTML = `
      <div class="filters"><input type="search" class="finput" placeholder="업적 검색 (예: 낚시, 무, 꽃)" value="${esc(state.q)}" data-f="q"></div>
      <div class="filters checks">
        <label><input type="checkbox" data-f="only"> 아직 다 못 받은 것만</label>
        <label><input type="checkbox" data-f="easy"> 한 번이면 끝나는 것만</label>
      </div>
      <p class="muted small" data-count></p><div class="clist" data-list></div>`;
    const draw = () => {
      const prog = store.get("acnh-ach", {});
      const list = AC.filter((a) => (!state.only || (prog[a.id] || 0) < a.tiers.length) &&
        (!state.easy || a.tiers.length === 1) && matches(a.text, state.q));
      const got = AC.reduce((s, a) => s + a.tiers.slice(0, prog[a.id] || 0).reduce((x, t) => x + t[1], 0), 0);
      const all = AC.reduce((s, a) => s + a.tiers.reduce((x, t) => x + t[1], 0), 0);
      root.querySelector("[data-count]").textContent = `${list.length}개 표시 · 받은 마일 ${got.toLocaleString()} / ${all.toLocaleString()} (단계를 누르면 저장)`;
      root.querySelector("[data-list]").innerHTML = list.map(achCard).join("") || `<p class="muted">찾는 업적이 없어요.</p>`;
    };
    root.addEventListener("input", (e) => {
      const t = e.target;
      if (t.dataset.ach) {
        const prog = store.get("acnh-ach", {});
        const tier = +t.dataset.tier;
        prog[t.dataset.ach] = t.checked ? tier : tier - 1;   // 단계는 순서대로 쌓임
        store.set("acnh-ach", prog);
        draw();
        return;
      }
      if (t.dataset.f) { state[t.dataset.f] = t.type === "checkbox" ? t.checked : t.value; draw(); }
    });
    draw();
  }

  /* ───── 무 가격 기록장 ───── */
  const DAYS = ["월", "화", "수", "목", "금", "토"];
  // 게임 날짜(오전 5시 기준)의 그 주 일요일
  function weekKey(offsetWeeks = 0) {
    const d = new Date(Date.now() - 5 * 3600 * 1000);
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - d.getDay() + offsetWeeks * 7);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }

  function guessPattern(buy, p) {
    const known = p.map((v, i) => [i, v]).filter(([, v]) => v > 0);
    if (!buy || !known.length) return "월요일 오전 가격부터 입력하면 이번 주 패턴을 추측해 드려요.";
    const r = p.map((v) => (v > 0 ? v / buy : null));
    const max = Math.max(...known.map(([, v]) => v / buy));
    const last = known[known.length - 1][0];
    if (max >= 2) return `🚀 <b>폭등형</b>이에요! 최고 ${Math.round(max * 100)}% — 정점이 지나면 다시 떨어지니 지금이 가장 비쌀 가능성이 커요.`;
    // 처음 오른 지점부터 다음 가격으로 판단
    let rise = -1;
    for (let i = 1; i < 12; i++) if (r[i] && r[i - 1] && r[i] > r[i - 1]) { rise = i; break; }
    if (r[0] !== null && r[0] >= 0.91 && rise === -1) return "〰️ 월요일부터 구매가 근처예요. <b>파동형</b>일 가능성이 높아요 — 구매가보다 높을 때 조금씩 나눠 팔아도 좋아요.";
    if (rise >= 0) {
      const after = r.slice(rise).filter((x) => x !== null);
      if (after[1] >= 1.4) return `📈 연속으로 오르고 있어요. <b>폭등형</b>이면 다음 가격이 2배 이상, <b>소폭 상승형</b>이면 지금 근처(최대 2배)가 정점이에요.`;
      if (after.length >= 2 && after[1] < after[0]) return "〰️ 올랐다가 다시 내렸어요. <b>파동형</b>일 가능성이 높아요.";
      return "📈 가격이 오르기 시작했어요! 다음 반나절 가격이 구매가의 1.4배를 넘으면 폭등 신호예요.";
    }
    if (last >= 6) return "📉 수요일 오후까지 계속 내려가고 있어요. <b>하락형</b>이거나 아주 늦은 상승일 수 있어요. 친구 섬 가격도 확인해 보세요.";
    return "📉 아직 내려가는 중이에요. 하락 뒤 상승(폭등·소폭)인지 판단하려면 며칠 더 입력해 주세요.";
  }

  function turnips(root) {
    const all = store.get("acnh-turnips", {});
    const key = weekKey();
    const w = all[key] || { buy: "", qty: "", p: Array(12).fill("") };
    const save = () => { all[key] = w; store.set("acnh-turnips", all); };
    const input = (name, val, ph) => `<input type="number" inputmode="numeric" min="0" class="tin" data-t="${name}" value="${val}" placeholder="${ph}">`;
    root.innerHTML = `
      <p class="small muted">이번 주 (${key.slice(5).replace("-", "/")} 일요일 시작)</p>
      <div class="tgrid">
        <label>일요일 구매가 ${input("buy", w.buy, "예: 98")}</label>
        <label>산 개수 ${input("qty", w.qty, "예: 4000")}</label>
      </div>
      <div class="table-wrap"><table class="ttable">
        <tr><th></th>${DAYS.map((d) => `<th>${d}</th>`).join("")}</tr>
        <tr><th>오전</th>${DAYS.map((_, i) => `<td>${input("p" + i * 2, w.p[i * 2], "")}</td>`).join("")}</tr>
        <tr><th>오후</th>${DAYS.map((_, i) => `<td>${input("p" + (i * 2 + 1), w.p[i * 2 + 1], "")}</td>`).join("")}</tr>
      </table></div>
      <div class="tip" data-summary></div>
      <p data-prophet></p>
      <h3>지난 기록</h3><div data-history class="small"></div>`;
    const draw = () => {
      const buy = +w.buy, qty = +w.qty, p = w.p.map((v) => +v || 0);
      const best = Math.max(0, ...p);
      const bestIdx = p.indexOf(best);
      let html = guessPattern(buy, p);
      if (buy && best) {
        const profit = (best - buy) * (qty || 0);
        html += `<br>최고가 <b>${best}벨</b> (${DAYS[Math.floor(bestIdx / 2)]} ${bestIdx % 2 ? "오후" : "오전"}, 구매가의 ${Math.round((best / buy) * 100)}%)` +
          (qty ? ` → 이때 팔면 <b>${profit >= 0 ? "+" : ""}${profit.toLocaleString()}벨</b>` : "");
      }
      html += `<br><span class="muted small">⚠️ 다음 주 일요일이 되면 무가 썩어요. 토요일 오후까지 꼭 파세요.</span>`;
      root.querySelector("[data-summary]").innerHTML = html;
      const prices = [w.buy, ...w.p].map((v) => v || "").join(".");
      root.querySelector("[data-prophet]").innerHTML = buy
        ? `<a href="https://turnipprophet.io/?prices=${prices}" target="_blank" rel="noopener">🔮 Turnip Prophet에서 정확한 확률 예측 보기 ↗</a>` : "";
      const past = Object.keys(all).filter((k) => k !== key && all[k].buy).sort().reverse().slice(0, 8);
      root.querySelector("[data-history]").innerHTML = past.length
        ? past.map((k) => {
            const x = all[k], b = Math.max(0, ...x.p.map((v) => +v || 0));
            return `<div class="month-item">${k.slice(5).replace("-", "/")} 주 · 구매 ${x.buy} → 최고 ${b || "-"}` +
              (b && x.qty ? ` · 최대 이익 ${((b - x.buy) * x.qty).toLocaleString()}벨` : "") + `</div>`;
          }).join("")
        : `<p class="muted">아직 지난 기록이 없어요. 매주 기록하면 여기에 쌓여요.</p>`;
    };
    root.addEventListener("input", (e) => {
      const t = e.target.dataset.t;
      if (!t) return;
      if (t.startsWith("p")) w.p[+t.slice(1)] = e.target.value; else w[t] = e.target.value;
      save(); draw();
    });
    draw();
  }

  /* ───── 통합 검색에 레시피·미술품·화석·노래 추가 ───── */
  const baseSearch = Widgets.searchExtra;
  Widgets.searchExtra = (query) => {
    const base = baseSearch(query);
    const q = query.trim();
    if (!q) return base;
    const sections = [
      ["🔨 DIY 레시피", "recipes", R.filter((r) => matches(r.ko + "|" + r.en, q)), (r) => recipeCard(r, getSet("acnh-recipes").has(r.en))],
      ["🖼️ 미술품", "art-list", A.filter((a) => matches([a.ko, a.en, a.real, a.realKo].join("|"), q)), (a) => artCard(a, getSet("acnh-art").has(a.en))],
      ["🦴 화석", "fossil-list", F.filter((f) => matches([f.ko, f.en, f.alias].join("|"), q)), (f) => fossilCard(f, getSet("acnh-fossils").has(f.en))],
      ["🎵 K.K. 노래", "kk-songs", S.filter((s) => matches(s.ko + "|" + s.en, q)), (s) => songCard(s, getSet("acnh-songs").has(s.en))],
    ];
    let html = base.html, count = base.count;
    for (const [title, page, list, card] of sections) {
      if (!list.length) continue;
      count += list.length;
      html += `<h3 class="section">${title} ${list.length}개</h3><div class="clist" data-store-page="${page}">${list.slice(0, 6).map(card).join("")}</div>` +
        (list.length > 6 ? `<p><a href="#/${page}/${encodeURIComponent(q)}">${list.length}개 모두 보기 →</a></p>` : "");
    }
    return { html, count };
  };
  // 검색 결과 화면에서 누른 체크도 저장
  const PAGE_KEY = { recipes: "acnh-recipes", "art-list": "acnh-art", "fossil-list": "acnh-fossils", "kk-songs": "acnh-songs" };
  document.addEventListener("change", (e) => {
    const t = e.target, box = t.closest("[data-store-page]");
    if (t.dataset.done === undefined || !box) return;
    toggleIn(PAGE_KEY[box.dataset.storePage], t.dataset.done, t.checked);
    t.closest(".crow").classList.toggle("got", t.checked);
  });

  Object.assign(Widgets, { recipes, art, fossils, songs, achievements, turnips });
})();
