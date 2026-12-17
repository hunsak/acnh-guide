(() => {
  "use strict";

  const $ = (sel) => document.querySelector(sel);
  const els = {
    q: $("#q"), cats: $("#cats"), home: $("#home"), results: $("#results"),
    list: $("#list"), info: $("#resultInfo"), article: $("#article"),
  };

  /* ───── 한글 초성 ───── */
  const CHO = "ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ";
  const toChosung = (str) =>
    [...str].map((ch) => {
      const c = ch.charCodeAt(0) - 0xac00;
      return c >= 0 && c <= 11171 ? CHO[Math.floor(c / 588)] : ch;
    }).join("");
  const isChosungOnly = (s) => /^[ㄱ-ㅎ]+$/.test(s);
  const norm = (s) => s.toLowerCase().replace(/\s+/g, "");
  const stripHtml = (html) => {
    const d = document.createElement("div");
    d.innerHTML = html;
    return d.textContent.replace(/\s+/g, " ").trim();
  };
  const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

  /* ───── 검색 인덱스 ───── */
  const catName = Object.fromEntries(CATEGORIES.map((c) => [c.id, c.name]));
  const INDEX = GUIDE.map((g) => {
    const text = stripHtml(g.body);
    const head = g.title + " " + g.tags.join(" ");
    return {
      g, text,
      nTitle: norm(g.title),
      nTags: norm(g.tags.join("|")),
      nSummary: norm(g.summary),
      nText: norm(text),
      cho: toChosung(norm(head)),
    };
  });

  function search(query) {
    const tokens = query.trim().split(/\s+/).filter(Boolean).map((t) => t.toLowerCase());
    if (!tokens.length) return [];
    const out = [];
    for (const d of INDEX) {
      let score = 0, ok = true;
      for (const t of tokens) {
        let s = 0;
        if (isChosungOnly(t)) {
          if (d.cho.includes(t)) s = 6;
        } else {
          if (d.nTitle.includes(t)) s += 10;
          if (d.nTags.includes(t)) s += 7;
          if (d.nSummary.includes(t)) s += 4;
          if (d.nText.includes(t)) s += 2 + Math.min(3, d.nText.split(t).length - 2);
          if (d.nTitle.startsWith(t)) s += 3;
        }
        if (!s) { ok = false; break; }
        score += s;
      }
      if (ok) out.push({ d, score });
    }
    // AND 결과가 없으면 OR로 완화
    if (!out.length && tokens.length > 1) {
      return tokens.flatMap((t) => search(t)).reduce((acc, r) => {
        const ex = acc.find((a) => a.d === r.d);
        ex ? (ex.score += r.score) : acc.push(r);
        return acc;
      }, []).sort((a, b) => b.score - a.score);
    }
    return out.sort((a, b) => b.score - a.score);
  }

  function highlight(text, tokens) {
    let html = esc(text);
    const words = tokens.filter((t) => !isChosungOnly(t) && t.length > 0);
    if (!words.length) return html;
    const re = new RegExp("(" + words.map((w) => escRe(esc(w))).join("|") + ")", "gi");
    return html.replace(re, "<mark>$1</mark>");
  }

  function snippet(text, tokens) {
    const lower = text.toLowerCase();
    let pos = -1;
    for (const t of tokens) {
      const i = lower.indexOf(t);
      if (i >= 0 && (pos < 0 || i < pos)) pos = i;
    }
    if (pos < 0) return null;
    const start = Math.max(0, pos - 30);
    return (start > 0 ? "…" : "") + text.slice(start, pos + 70) + "…";
  }

  /* ───── 화면 ───── */
  let currentCat = "all";

  function renderCats() {
    const all = [{ id: "all", name: "🏠 전체" }, ...CATEGORIES];
    els.cats.innerHTML = all.map((c) =>
      `<button data-cat="${c.id}" class="${c.id === currentCat ? "on" : ""}">${c.name}</button>`).join("");
  }

  function itemHtml(g, tokens = [], text = "") {
    const snip = tokens.length ? snippet(text, tokens) : null;
    return `<a class="item" href="#/${g.id}">
      <h3>${highlight(g.title, tokens)}</h3>
      <p><span class="tag">${catName[g.cat]}</span>${highlight(snip || g.summary, tokens)}</p>
    </a>`;
  }

  function show(which) {
    els.home.hidden = which !== "home";
    els.results.hidden = which !== "results";
    els.article.hidden = which !== "article";
  }

  function renderSearch(query) {
    const tokens = query.trim().split(/\s+/).filter(Boolean).map((t) => t.toLowerCase());
    const res = search(query);
    els.info.textContent = res.length
      ? `"${query}" 검색 결과 ${res.length}건`
      : `"${query}"에 대한 결과가 없어요. 다른 단어나 초성(예: ㅁㅈㅅ)으로 검색해 보세요.`;
    const extra = window.Widgets ? Widgets.searchExtra(query) : { html: "", count: 0 };
    els.info.textContent = res.length + extra.count
      ? `"${query}" 검색 결과: 공략 ${res.length}건${extra.count ? ` · 도감 ${extra.count}건` : ""}`
      : `"${query}"에 대한 결과가 없어요. 다른 단어나 초성(예: ㅁㅈㅅ)으로 검색해 보세요.`;
    els.list.innerHTML = extra.html + (res.length && extra.count ? `<h3 class="section">📖 공략 ${res.length}건</h3>` : "") +
      res.map((r) => itemHtml(r.d.g, tokens, r.d.text)).join("");
    show("results");
  }

  function renderCategory(cat) {
    const items = GUIDE.filter((g) => g.cat === cat);
    els.info.textContent = `${catName[cat]} — ${items.length}개 글`;
    els.list.innerHTML = items.map((g) => itemHtml(g)).join("");
    show("results");
  }

  function renderArticle(path, query) {
    const [id, ...rest] = path.split("/");
    const arg = rest.join("/");
    const g = GUIDE.find((x) => x.id === id);
    if (!g) return route("");
    const related = GUIDE.filter((x) => x.cat === g.cat && x.id !== g.id).slice(0, 6);
    const recent = store.get("acnh-recent", []).filter((x) => x !== g.id);
    store.set("acnh-recent", [g.id, ...recent].slice(0, 8));
    const fav = store.get("acnh-fav", []).includes(g.id);
    els.article.innerHTML = `
      <div class="arttop"><button class="back" data-back>← 뒤로</button>
        <button class="favbtn ${fav ? "on" : ""}" data-fav="${g.id}" aria-pressed="${fav}">${fav ? "★ 즐겨찾기됨" : "☆ 즐겨찾기"}</button></div>
      <p><span class="tag">${catName[g.cat]}</span></p>
      <h1>${esc(g.title)}</h1>
      <p class="muted">${esc(g.summary)}</p>
      <div class="body">${g.body}</div>
      <div class="related"><b>같은 분류의 글</b><br>
        ${related.map((r) => `<a href="#/${r.id}">${esc(r.title)}</a>`).join("")}
      </div>`;
    const widget = els.article.querySelector("[data-widget]");
    if (widget && window.Widgets) Widgets[widget.dataset.widget](widget, arg);
    else if (query) markInArticle(els.article.querySelector(".body"), query);
    show("article");
    window.scrollTo(0, 0);
  }

  function markInArticle(root, query) {
    const words = query.trim().split(/\s+/).filter((t) => t && !isChosungOnly(t));
    if (!words.length) return;
    const re = new RegExp("(" + words.map(escRe).join("|") + ")", "gi");
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    let first = null;
    for (const n of nodes) {
      if (!re.test(n.nodeValue)) continue;
      re.lastIndex = 0;
      const span = document.createElement("span");
      span.innerHTML = esc(n.nodeValue).replace(re, "<mark>$1</mark>");
      n.replaceWith(span);
      first = first || span.querySelector("mark");
    }
    if (first) setTimeout(() => first.scrollIntoView({ block: "center", behavior: "smooth" }), 50);
  }

  /* ───── 홈 위젯 ───── */
  const store = {
    get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
    set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
  };

  // 진행 체크는 항목 id로 저장 — 중간에 새 단계가 들어가도 기존 체크가 밀리지 않음
  function progressDone() {
    const old = store.get("acnh-progress", null);
    if (Array.isArray(old)) {   // 예전(순서 번호) 저장을 한 번만 옮김
      store.set("acnh-steps", old.map((i) => CHECKLIST[i] && CHECKLIST[i].id).filter(Boolean));
      localStorage.removeItem("acnh-progress");
    }
    return new Set(store.get("acnh-steps", []));
  }

  function renderChecklist() {
    const done = progressDone();
    $("#checklist").innerHTML = CHECKLIST.map((c) => `
      <li class="${done.has(c.id) ? "done" : ""}">
        <input type="checkbox" data-step="${c.id}" ${done.has(c.id) ? "checked" : ""} aria-label="${esc(c.text)}">
        <span><a href="#/${c.link}">${esc(c.text)}</a></span>
      </li>`).join("");
    const count = CHECKLIST.filter((c) => done.has(c.id)).length;
    const pct = Math.round((count / CHECKLIST.length) * 100);
    $("#bar").style.width = pct + "%";
    const next = CHECKLIST.findIndex((c) => !done.has(c.id));
    $("#progressText").innerHTML = next < 0
      ? `🎉 모두 완료! (${pct}%)`
      : `${pct}% 완료 · 다음 목표: <a href="#/${CHECKLIST[next].link}">${esc(CHECKLIST[next].text)}</a>`;
  }

  // 게임과 같이 오전 5시에 하루가 바뀜
  const gameDay = () => {
    const d = new Date(Date.now() - 5 * 3600 * 1000);
    return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
  };

  function renderDaily() {
    let saved = store.get("acnh-daily", { day: "", done: [] });
    if (saved.day !== gameDay()) saved = { day: gameDay(), done: [] };
    store.set("acnh-daily", saved);
    $("#daily").innerHTML = DAILY.map((t, i) => `
      <li class="${saved.done.includes(i) ? "done" : ""}">
        <input type="checkbox" data-daily="${i}" ${saved.done.includes(i) ? "checked" : ""} aria-label="${esc(t)}">
        <span>${esc(t)}</span>
      </li>`).join("");
  }

  function renderMonthly() {
    const m = new Date().getMonth() + 1;
    const next = (m % 12) + 1;
    $("#monthly").innerHTML =
      `<p><b>${m}월</b></p>` + MONTHLY[m].map((e) => `<div class="month-item">${esc(e)}</div>`).join("") +
      `<p class="muted small" style="margin-top:12px">다음 달(${next}월) 미리보기: ${esc(MONTHLY[next][0])} …</p>` +
      (window.Widgets ? Widgets.monthlyExtra(m) : "") +
      `<p><a href="#/events">연간 이벤트 달력 보기 →</a></p>`;
  }

  function renderShortcuts() {
    const byId = (id) => GUIDE.find((g) => g.id === id);
    const fav = store.get("acnh-fav", []).map(byId).filter(Boolean);
    const recent = store.get("acnh-recent", []).map(byId).filter(Boolean).slice(0, 5);
    const links = (list) => list.map((g) => `<a class="chiplink" href="#/${g.id}">${esc(g.title.split(" — ")[0].split(" (")[0])}</a>`).join("");
    $("#shortcuts").innerHTML =
      `<div><b>⭐ 즐겨찾기</b> ${fav.length ? links(fav) : `<span class="muted small">글 위쪽의 ☆ 버튼으로 추가해요.</span>`}</div>` +
      (recent.length ? `<div style="margin-top:8px"><b>🕘 최근 본 글</b> ${links(recent)}</div>` : "");
  }

  function renderQuick() {
    $("#quick").innerHTML = QUICK.map((q) => `<button data-q="${esc(q)}">${esc(q)}</button>`).join("");
  }

  /* ───── 라우팅 ───── */
  let lastQuery = "";
  function route() {
    const h = decodeURIComponent(location.hash.slice(1));
    if (h.startsWith("/")) {
      renderArticle(h.slice(1), lastQuery);
    } else if (h.startsWith("q=")) {
      const q = h.slice(2);
      if (els.q.value !== q) els.q.value = q;
      lastQuery = q;
      currentCat = "all"; renderCats();
      renderSearch(q);
    } else if (h.startsWith("cat=")) {
      currentCat = h.slice(4); renderCats();
      lastQuery = "";
      renderCategory(currentCat);
    } else {
      currentCat = "all"; renderCats();
      lastQuery = ""; els.q.value = "";
      renderChecklist(); renderDaily(); renderShortcuts(); renderMonthly();
      show("home");
    }
  }

  let timer;
  els.q.addEventListener("input", () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      const q = els.q.value.trim();
      const target = q ? "#q=" + encodeURIComponent(q) : "#";
      if (location.hash !== target) history.replaceState(null, "", target === "#" ? location.pathname : target);
      route();
    }, 120);
  });
  els.q.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      const first = els.list.querySelector(".item");
      if (first && !els.results.hidden) location.hash = first.getAttribute("href");
    } else if (e.key === "Escape") {
      els.q.value = ""; location.hash = "";
    }
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "/" && document.activeElement !== els.q) { e.preventDefault(); els.q.focus(); els.q.select(); }
  });

  document.addEventListener("click", (e) => {
    const t = e.target;
    if (t.matches("[data-cat]")) {
      location.hash = t.dataset.cat === "all" ? "" : "cat=" + t.dataset.cat;
    } else if (t.matches("[data-q]")) {
      els.q.value = t.dataset.q;
      location.hash = "q=" + encodeURIComponent(t.dataset.q);
    } else if (t.matches("[data-back]")) {
      history.length > 1 ? history.back() : (location.hash = "");
    } else if (t.matches("[data-fav]")) {
      const id = t.dataset.fav;
      let fav = store.get("acnh-fav", []);
      const on = !fav.includes(id);
      fav = on ? [id, ...fav] : fav.filter((x) => x !== id);
      store.set("acnh-fav", fav);
      t.classList.toggle("on", on); t.setAttribute("aria-pressed", on);
      t.textContent = on ? "★ 즐겨찾기됨" : "☆ 즐겨찾기";
    } else if (t.matches("[data-home]")) {
      e.preventDefault(); history.pushState(null, "", location.pathname); route();
    }
  });

  document.addEventListener("change", (e) => {
    const t = e.target;
    if (t.dataset.step !== undefined) {
      const done = progressDone();
      t.checked ? done.add(t.dataset.step) : done.delete(t.dataset.step);
      store.set("acnh-steps", [...done]);
      renderChecklist();
    } else if (t.dataset.daily !== undefined) {
      const i = +t.dataset.daily;
      const saved = store.get("acnh-daily", { day: gameDay(), done: [] });
      saved.done = t.checked ? [...new Set([...saved.done, i])] : saved.done.filter((x) => x !== i);
      store.set("acnh-daily", saved);
      t.closest("li").classList.toggle("done", t.checked);
    }
  });

  window.addEventListener("hashchange", route);
  renderQuick();
  route();

  // 웹앱(홈 화면 추가) & 오프라인 지원
  if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  }
})();
