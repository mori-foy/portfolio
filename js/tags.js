/* タグからプロジェクトを探す
   - データ元は index.html の Projects カード(data-tags)。カードを足せばタグも自動で増える
   - index.html: タグのボタンを並べる / tags.html#タグ名: 該当する作品を並べる */
(() => {
  const list = document.getElementById("tagList");
  if (!list) return;
  const grid = document.getElementById("tagGrid");

  const tagsOf = (card) => (card.dataset.tags || "").split(",").map((t) => t.trim()).filter(Boolean);

  const renderTags = (cards, current) => {
    const counts = new Map();
    cards.forEach((c) => tagsOf(c).forEach((t) => counts.set(t, (counts.get(t) || 0) + 1)));
    // 先頭に固定するタグ → 作品の多いタグの順(同数なら登場順)
    const pinned = (t) => (t === "AI不使用" ? 1 : 0);
    const links = [...counts].sort((a, b) => pinned(b[0]) - pinned(a[0]) || b[1] - a[1]).map(([tag]) => {
      const a = document.createElement("a");
      a.className = "tag-btn";
      a.href = (grid ? "#" : "tags.html#") + encodeURIComponent(tag);
      a.textContent = tag;
      if (tag === current) a.setAttribute("aria-current", "page");
      return a;
    });
    // 2段に交互に振り分けて、はみ出た分は横スライドで見せる
    // lower のタグは必ず下の段の最後に置く
    const lower = ["ゲーム制作"];
    const isLower = (a) => lower.includes(a.textContent);
    const rest = links.filter((a) => !isLower(a));
    const rows = [0, 1].map((r) => {
      const row = document.createElement("div");
      row.className = "tag-row";
      row.append(...rest.filter((_, i) => i % 2 === r), ...(r ? links.filter(isLower) : []));
      return row;
    });
    list.replaceChildren(...rows);
    const now = list.querySelector("[aria-current]");
    if (now) list.scrollLeft += now.getBoundingClientRect().left - list.getBoundingClientRect().left - 24;
    updateFade();
  };

  // 右に続きがある間だけ、右端をうっすら消して「まだある」ことを伝える
  const updateFade = () => {
    list.classList.toggle("has-more", list.scrollLeft + list.clientWidth < list.scrollWidth - 4);
  };
  list.addEventListener("scroll", updateFade, { passive: true });
  window.addEventListener("resize", updateFade);

  if (!grid) {
    renderTags([...document.querySelectorAll(".work-card")]);
    return;
  }

  const renderPage = (cards) => {
    let tag = "";
    try { tag = decodeURIComponent(location.hash.slice(1)); } catch (e) { /* 壊れたURLは全件表示 */ }
    const hit = cards.filter((c) => tagsOf(c).includes(tag));
    const shown = hit.length ? hit : cards;
    const title = hit.length ? `#${tag}` : "すべてのプロジェクト";
    document.title = `${title} — Minami Morikawa`;
    document.getElementById("tagTitle").textContent = title;
    document.getElementById("tagCount").textContent = `${shown.length} ${shown.length === 1 ? "Project" : "Projects"}`;
    grid.replaceChildren(...shown.map((c) => {
      const a = document.createElement("a");
      a.className = "work-card";
      a.href = c.dataset.page;
      const thumb = c.querySelector(".work-thumb").cloneNode(true);
      const pickup = thumb.querySelector(".featured-badge");
      if (pickup && c.classList.contains("work-card-featured")) pickup.remove();
      a.append(document.importNode(thumb, true), c.querySelector("h3").cloneNode(true), c.querySelector(".work-sub").cloneNode(true));
      return a;
    }));
    renderTags(cards, hit.length ? tag : "");
  };

  fetch("index.html")
    .then((r) => { if (!r.ok) throw new Error(r.status); return r.text(); })
    .then((html) => {
      const cards = [...new DOMParser().parseFromString(html, "text/html").querySelectorAll(".work-card[data-page]")];
      renderPage(cards);
      window.addEventListener("hashchange", () => { renderPage(cards); window.scrollTo(0, 0); });
    })
    .catch(() => {
      grid.innerHTML = '<p>読み込めませんでした。<a href="index.html#works">プロジェクト一覧</a>からご覧ください。</p>';
    });
})();
