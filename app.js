// The day on the start page: the texts scroll like on any page and rest for a moment, only the light behind them follows. No libraries, nothing is loaded from elsewhere, nothing is measured.
(() => {
  const $ = id => document.getElementById(id), day = $("day-journey");
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = v => v * v * (3 - 2 * v);
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (day) {
    const all = s => [...day.querySelectorAll(s)], stage = day.firstElementChild, shelf = day.querySelector(".phones"), chapters = all(".chapter");
    const layers = [all(".skies > div"), all(".far > div"), all(".near > div")], words = all(".words"), phones = all(".phone"), lines = words.map(w => [...w.children]);
    // Where each light begins, in screens scrolled: its text is then just coming in at the bottom.
    let S = [], tops = [], rest = [], hold = [], total = 1, sunPath, moonPath;
    // [screens scrolled, height of the sun in % of the stage, brightness]
    const paths = () => {
      sunPath = [[0, 47, 1], [S[1], 40, 1], [S[2] - .1, 84, 1], [S[2] + .4, 96, .9], [S[3], 125, 0], [S[4] - .3, 120, 0], [S[4], 86, 1], [S[5] - .1, 26, 1], [total, 24, 1]];
      // On a phone the moon waits until the text has passed its place.
      moonPath = [[0, 95, 0], ...(narrow ? [[S[3] + .55, 40, 0], [S[3] + .8, 27, 1]] : [[S[3] - .3, 85, 0], [S[3] + .35, 27, 1]]), [S[4] - .3, 20, 1], [S[4] + .1, 4, 0], [total, 0, 0]];
    };
    const at = (path, x) => { let i = 1; while (i < path.length - 1 && x > path[i][0]) i++; const [a, b] = [path[i - 1], path[i]], k = clamp((x - a[0]) / (b[0] - a[0] || 1)); return a.map((v, n) => v + (b[n] - v) * k); };
    const show = (el, o) => { const v = o.toFixed(3); if (el._o !== v) { el._o = v; el.style.opacity = v; const seen = o >= .004; if (el._s !== seen) { el._s = seen; el.style.visibility = seen ? "visible" : "hidden"; } } };
    // Whatever comes in fades in on top; what lies below stays until it is covered. So nothing ever shines through.
    const stack = (list, x, from, over) => { const o = list.map((_, i) => i ? ease(clamp((x - S[i] - from) / over)) : 1); list.forEach((el, i) => show(el, o.slice(i + 1).includes(1) ? 0 : o[i])); };
    const minutes = $("minutes"), track = $("track"), number = $("day"), dots = [...$("dots").children], posts = day.querySelector(".posts");
    const stars = $("stars"), sun = $("sun"), moon = $("moon"), bar = document.querySelector(".topbar");
    let narrow = null, height = 1, wanted = 0, shown = -1, frame = 0, last = 0, end = 1, dark = null, solid = null, glass = null;

    function drawStars() {
      const r = Math.min(devicePixelRatio || 1, 2), w = stage.clientWidth, h = stage.clientHeight, c = stars.getContext("2d");
      stars.width = w * r; stars.height = h * r; c.scale(r, r); c.fillStyle = "#fff";
      let s = 7; const next = () => (s = s * 16807 % 2147483647) / 2147483647;
      for (let i = 0; i < w * h / 5200; i++) { c.globalAlpha = .2 + next() * .7; c.beginPath(); c.arc(next() * w, next() * h * .72, next() ** 6 * 1.6 + .5, 0, 7); c.fill(); }
    }
    function draw(now) {
      frame = 0;
      // Only the light follows the finger a little softer than the page itself, equally at 60 and 120 pictures a second.
      const passed = Math.min(now - last || 16, 50); last = now;
      shown = shown < 0 || calm ? wanted : shown + (wanted - shown) * (1 - Math.exp(-passed / 95));
      if (Math.abs(wanted - shown) < .0006) shown = wanted;
      const x = shown;
      layers.forEach(l => stack(l, x, -.25, .5));
      if (!narrow) stack(phones, x, -.16, .32);
      // The texts belong to the page: they never lag behind. They come in with their light and dissolve line by line below the bar.
      const y = scrollY, real = y / height;
      lines.forEach((l, i) => {
        const held = clamp(y - rest[i], 0, hold[i]);
        const o = Math.min(i ? ease(clamp((real - S[i]) / .22)) : 1, i < lines.length - 1 ? ease(clamp((S[i + 1] + .04 - real) / .2)) : 1);
        l.forEach((e, n) => show(e, o && o * ease(clamp((tops[i][n] + held - y - 14) / 68))));
      });
      const [, sy, so] = at(sunPath, x), [, my, mo] = at(moonPath, x);
      sun.style.transform = `translateY(${(sy / 100 * height).toFixed(1)}px)`; show(sun, so);
      moon.style.transform = `translateY(${((my + (narrow ? 26 : 0)) / 100 * height).toFixed(1)}px)`; show(moon, mo);
      show(stars, clamp((x - S[3] + .3) / .6) * clamp((S[4] + .1 - x) / .4));
      // Your time runs out while you scroll through the feed.
      const used = clamp((x - S[1] - .3) / (hold[1] / height * .75 + .15)), left = Math.ceil(45 * (1 - used));
      if (minutes._n !== left) { minutes._n = left; minutes.textContent = left; minutes.classList.toggle("low", left <= 5); }
      track.style.transform = `scaleX(${1 - used})`;
      posts.style.transform = `translateY(${(-62 * clamp((x - S[1] + .2) / (S[2] - S[1]))).toFixed(2)}%)`;
      const n = 1 + Math.round(11 * clamp((x - S[4] - .3) / (hold[4] / height * .75 + .15)));
      if (number._n !== n) { number._n = n; number.textContent = n; dots.forEach((d, i) => d.className = i < n - 1 ? "done" : i === n - 1 ? "now" : ""); }
      const night = x > S[2] - .02 && x < S[4] - .02;
      if (night !== dark) { dark = night; bar.classList.toggle("on-dark", night); }
      if (shown !== wanted) frame = requestAnimationFrame(draw);
    }
    const scroll = () => {
      const y = scrollY, past = y > end - 80, under = y > (narrow ? 24 : end - height);
      wanted = clamp(y / height, 0, total);
      if (past !== solid) { solid = past; bar.classList.toggle("solid", past); }
      // Frosted while an iPhone passes below the bar.
      if (under !== glass) { glass = under; bar.classList.toggle("glass", under); }
      if (!frame) { last = 0; frame = requestAnimationFrame(draw); }
    };
    const size = () => {
      const was = narrow; height = stage.clientHeight; narrow = matchMedia("(max-width: 860px)").matches;
      // Wide: one iPhone stays beside the texts and changes its screen. On a phone each iPhone scrolls along below its text.
      if (narrow !== was) phones.forEach((p, i) => { if (narrow && was === null) return; (narrow ? chapters[i] : shelf).append(p); p.style.opacity = p.style.visibility = ""; p._o = p._s = null; });
      words.forEach((w, i) => chapters[i].style.setProperty("--text-height", `${w.offsetHeight}px`));
      // Where everything lies without resting, how far the page is scrolled when a text begins to rest, and for how long.
      const stop = words.map(w => parseFloat(getComputedStyle(w).top));
      day.classList.add("measuring");
      tops = lines.map((l, i) => l.map(e => chapters[i].offsetTop + words[i].offsetTop + e.offsetTop));
      S = words.map((w, i) => i ? (chapters[i].offsetTop + w.offsetTop + w.offsetHeight / 2) / height - 1 : 0);
      rest = words.map((w, i) => chapters[i].offsetTop + w.offsetTop - stop[i]); hold = chapters.map(c => parseFloat(getComputedStyle(c, "::after").height));
      day.classList.remove("measuring"); end = day.offsetHeight; total = end / height - 1; paths();
      drawStars(); shown = -1; scroll(); };
    addEventListener("scroll", scroll, { passive: true });
    let width = 0; new ResizeObserver(() => { if (stage.clientWidth !== width || Math.abs(day.offsetHeight - end) > 2) { width = stage.clientWidth; size(); } }).observe(day);
    size();
  }

  // The same sum as in the app: an hour a day is 365 hours a year.
  const less = $("less");
  if (less) {
    const change = () => {
      const h = +less.value, out = $("hours"), text = h.toLocaleString(document.documentElement.lang);
      $("days").textContent = Math.floor(h * 365 / 24);
      document.querySelectorAll("[data-per-hour]").forEach(b => b.textContent = Math.floor(b.dataset.perHour * h));
      out.textContent = `${text} ${h === 1 ? out.dataset.one : out.dataset.many}`;
      less.style.setProperty("--part", `${(h - less.min) / (less.max - less.min) * 100}%`);
      $("hour-sun").style.setProperty("--rise", (h - .5) / 5.5);
    };
    less.addEventListener("input", change); change();
  }

  const waiting = document.querySelectorAll(".reveal");
  if (calm || !("IntersectionObserver" in window)) waiting.forEach(e => e.classList.add("in"));
  else { const seen = new IntersectionObserver(l => l.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); seen.unobserve(e.target); } }), { rootMargin: "0px 0px -8% 0px" }); waiting.forEach(e => seen.observe(e)); }
})();
