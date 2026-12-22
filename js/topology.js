// Toy search over the Active-DiNTS topology space: 12 layers between 13 columns
// of 4 resolutions, neighbouring resolutions connected, 120 edges in total.
// The path keeps adjusting itself, one node at a time.
(function () {
  const LAYERS = 12, ROWS = 4;
  const STEP_EVERY = 2200, STEP_GLIDE = 1000, SEARCH_GLIDE = 1400; // ms
  const svg = document.getElementById("topology");
  const rerun = document.getElementById("rerun");
  const pause = document.getElementById("pause");
  if (!svg) return;

  const NS = "http://www.w3.org/2000/svg";
  const narrow = matchMedia("(max-width: 640px)");
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  let edges = [], nodes = [], line, x, y;
  let rows = [], shown = [], pinned = null, last = -1;
  let frame = 0, timer = 0, paused = false, visible = true;

  function add(tag, attrs) {
    const el = document.createElementNS(NS, tag);
    for (const k in attrs) el.setAttribute(k, attrs[k]);
    svg.appendChild(el);
    return el;
  }

  function build() {
    cancelAnimationFrame(frame);
    svg.replaceChildren();
    edges = []; nodes = [];
    const small = narrow.matches;
    const W = small ? 400 : 1300, H = small ? 190 : 250, pad = small ? 12 : 16;
    x = c => pad + c * (W - 2 * pad) / LAYERS;
    y = r => pad + r * (H - 2 * pad) / (ROWS - 1);
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    for (let c = 0; c < LAYERS; c++)
      for (let a = 0; a < ROWS; a++)
        for (let b = Math.max(0, a - 1); b <= Math.min(ROWS - 1, a + 1); b++)
          edges.push({ c, a, b, w: 0, el: add("line", { x1: x(c), y1: y(a), x2: x(c + 1), y2: y(b), "stroke-width": small ? 0.8 : 1.5 }) });
    line = add("polyline", { "stroke-width": small ? 4.4 : 8 });
    for (let c = 0; c <= LAYERS; c++)
      for (let r = 0; r < ROWS; r++)
        nodes.push({ c, r, el: add("circle", { cx: x(c), cy: y(r), r: small ? 4.5 : 7 }) });
    for (const n of nodes.slice()) {
      const hit = add("circle", { cx: x(n.c), cy: y(n.r), r: small ? 15 : 28, class: "hit" });
      hit.addEventListener("pointerenter", () => n.el.classList.add("near"));
      hit.addEventListener("pointerleave", () => n.el.classList.remove("near"));
      hit.addEventListener("click", () => { pinned = n; moveTo(bestPath(), STEP_GLIDE); schedule(); });
    }
  }

  // Highest-scoring path by dynamic programming, through the pinned node if any.
  function bestPath() {
    const allowed = (c, r) => !pinned || pinned.c !== c || pinned.r === r;
    let score = Array.from({ length: ROWS }, (_, r) => allowed(0, r) ? 0 : -Infinity);
    const back = [];
    for (let c = 0; c < LAYERS; c++) {
      const next = Array(ROWS).fill(-Infinity), via = Array(ROWS).fill(0);
      for (const e of edges) {
        if (e.c !== c || !allowed(c + 1, e.b)) continue;
        const s = score[e.a] + e.w;
        if (s > next[e.b]) { next[e.b] = s; via[e.b] = e.a; }
      }
      score = next; back.push(via);
    }
    const path = [score.indexOf(Math.max(...score))];
    for (let c = LAYERS - 1; c >= 0; c--) path.unshift(back[c][path[0]]);
    return path;
  }

  function drawLine() {
    line.setAttribute("points", shown.map((r, c) => `${x(c)},${y(r)}`).join(" "));
  }

  function light() {
    for (const e of edges) e.el.style.strokeOpacity = 0.2 + 0.4 * e.w;
    for (const n of nodes) n.el.classList.toggle("on", rows[n.c] === n.r);
  }

  function moveTo(target, duration) {
    cancelAnimationFrame(frame);
    rows = target;
    light();
    const from = shown.length ? shown.slice() : target;
    if (still.matches || !shown.length) { shown = target.slice(); drawLine(); return; }
    let start = 0;
    frame = requestAnimationFrame(function tick(now) {
      start = start || now;
      const t = Math.min(1, (now - start) / duration), ease = t * t * (3 - 2 * t);
      shown = from.map((r, c) => r + (target[c] - r) * ease);
      drawLine();
      if (t < 1) frame = requestAnimationFrame(tick);
    });
  }

  // One iteration: a single node tries a neighbouring resolution.
  function refine() {
    const options = [];
    for (let c = 0; c <= LAYERS; c++) {
      if (c === last || (pinned && pinned.c === c)) continue;
      for (const r of [rows[c] - 1, rows[c] + 1]) {
        if (r < 0 || r >= ROWS) continue;
        if (c > 0 && Math.abs(r - rows[c - 1]) > 1) continue;
        if (c < LAYERS && Math.abs(r - rows[c + 1]) > 1) continue;
        options.push([c, r]);
      }
    }
    if (!options.length) return;
    const [c, r] = options[Math.floor(Math.random() * options.length)];
    const next = rows.slice();
    next[c] = r; last = c;
    for (const e of edges)
      if (e.c === c || e.c === c - 1) e.w = next[e.c] === e.a && next[e.c + 1] === e.b ? 1 : Math.random() * 0.7;
    moveTo(next, STEP_GLIDE);
  }

  function schedule() {
    clearInterval(timer);
    if (!paused && visible && !document.hidden && !still.matches) timer = setInterval(refine, STEP_EVERY);
  }

  function search() {
    pinned = null; last = -1;
    for (const e of edges) e.w = Math.random();
    moveTo(bestPath(), SEARCH_GLIDE);
    schedule();
  }

  build();
  search();
  rerun.hidden = false;
  rerun.addEventListener("click", search);
  const showPause = () => { pause.hidden = still.matches; };
  showPause();
  pause.addEventListener("click", () => {
    paused = !paused;
    pause.textContent = paused ? "Resume" : "Pause";
    schedule();
  });
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; schedule(); }).observe(svg);
  document.addEventListener("visibilitychange", schedule);
  still.addEventListener("change", () => { showPause(); schedule(); });
  narrow.addEventListener("change", () => { build(); shown = []; moveTo(rows, 0); });
})();
