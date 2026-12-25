// Decides which video moments deserve a capture. Pure functions over RGBA pixels, no DOM.
// Classic script, so the page also works when opened straight from disk.
(function (root) {
  const WIDTH = 320;
  const FLAT_STEP = 6;       // neighbours closer than this belong to the same flat area
  const EDGE_STEP = 24;
  const LONG_LINE = 24;      // longer straight edges are tile borders, not text
  const BLOCK = 10;
  const COLS = 64, ROWS = 36;
  const REACH = 6;           // checked moments looked at before and after each one

  function step(px, a, b) {
    a *= 4; b *= 4;
    return Math.max(Math.abs(px[a] - px[b]), Math.abs(px[a + 1] - px[b + 1]), Math.abs(px[a + 2] - px[b + 2]));
  }

  // Connected areas, with the first and last column of every row they touch.
  function areas(w, h, joined) {
    const seen = new Uint8Array(w * h), stack = new Int32Array(w * h), found = [];
    for (let s = 0; s < w * h; s++) {
      if (seen[s] || !joined(s, s)) continue;
      const left = new Int16Array(h).fill(w), right = new Int16Array(h).fill(-1);
      let n = 0, x0 = w, x1 = -1, y0 = h, y1 = -1, count = 0;
      stack[n++] = s; seen[s] = 1;
      while (n) {
        const p = stack[--n], x = p % w, y = (p - x) / w;
        count++;
        if (x < left[y]) left[y] = x;
        if (x > right[y]) right[y] = x;
        if (x < x0) x0 = x; if (x > x1) x1 = x;
        if (y < y0) y0 = y; if (y > y1) y1 = y;
        if (x > 0 && !seen[p - 1] && joined(p, p - 1)) { seen[p - 1] = 1; stack[n++] = p - 1; }
        if (x < w - 1 && !seen[p + 1] && joined(p, p + 1)) { seen[p + 1] = 1; stack[n++] = p + 1; }
        if (y > 0 && !seen[p - w] && joined(p, p - w)) { seen[p - w] = 1; stack[n++] = p - w; }
        if (y < h - 1 && !seen[p + w] && joined(p, p + w)) { seen[p + w] = 1; stack[n++] = p + w; }
      }
      if (count >= 40) found.push({ x0, x1, y0, y1, count, left, right, seed: s });
    }
    return found;
  }

  function isDisc(a, h) {
    const bw = a.x1 - a.x0 + 1, bh = a.y1 - a.y0 + 1, d = (bw + bh) / 2;
    if (d < 10 || d > h * 0.6 || Math.abs(bw - bh) > Math.max(2, d * 0.1)) return false;
    let error = 0;
    for (let y = a.y0; y <= a.y1; y++) {
      const dy = (y - a.y0 + 0.5) - bh / 2;
      const chord = 2 * Math.sqrt(Math.max(0, d * d / 4 - dy * dy));
      error += Math.abs(a.right[y] - a.left[y] + 1 - chord);
    }
    return error / bh < Math.max(1.2, d * 0.07);
  }

  function findDiscs(px, w, h) {
    const flat = areas(w, h, (p, q) => step(px, p, q) <= FLAT_STEP);
    // photo avatars are not flat, so also look at what is left after removing the background areas
    const rest = new Uint8Array(w * h).fill(1);
    const big = flat.filter(a => a.count > w * h * 0.03 && !isDisc(a, h));
    const seen = new Uint8Array(w * h), stack = [];
    for (const a of big) {
      stack.push(a.seed); seen[a.seed] = 1;
      while (stack.length) {
        const p = stack.pop(), x = p % w;
        rest[p] = 0;
        for (const q of [x > 0 ? p - 1 : -1, x < w - 1 ? p + 1 : -1, p - w, p + w]) {
          if (q >= 0 && q < w * h && !seen[q] && step(px, p, q) <= FLAT_STEP) { seen[q] = 1; stack.push(q); }
        }
      }
    }
    const photos = areas(w, h, (p, q) => rest[p] === 1 && rest[q] === 1);
    return flat.concat(photos).filter(a => isDisc(a, h));
  }

  // Share of the screen with fine detail such as text, leaving out the avatars and tile borders.
  function detailOutside(px, w, h, discs) {
    const across = new Uint8Array(w * h), down = new Uint8Array(w * h);
    for (let y = 1; y < h; y++) for (let x = 1; x < w; x++) {
      const p = y * w + x;
      across[p] = step(px, p, p - w) > EDGE_STEP ? 1 : 0;
      down[p] = step(px, p, p - 1) > EDGE_STEP ? 1 : 0;
    }
    const dropLong = (map, lines, length, at) => {
      for (let i = 0; i < lines; i++) for (let j = 0, from = 0; j <= length; j++) {
        if (j < length && map[at(i, j)]) continue;
        if (j - from >= LONG_LINE) for (let k = from; k < j; k++) map[at(i, k)] = 0;
        from = j + 1;
      }
    };
    dropLong(across, h, w, (y, x) => y * w + x);
    dropLong(down, w, h, (x, y) => y * w + x);
    for (const d of discs) {
      const m = Math.ceil((d.x1 - d.x0) * 0.15) + 1;
      for (let y = Math.max(0, d.y0 - m); y <= Math.min(h - 1, d.y1 + m); y++)
        for (let x = Math.max(0, d.x0 - m); x <= Math.min(w - 1, d.x1 + m); x++) across[y * w + x] = down[y * w + x] = 0;
    }
    let busy = 0, blocks = 0;
    for (let by = 0; by + BLOCK <= h; by += BLOCK) for (let bx = 0; bx + BLOCK <= w; bx += BLOCK) {
      let n = 0;
      for (let y = by; y < by + BLOCK; y++) for (let x = bx; x < bx + BLOCK; x++) n += across[y * w + x] | down[y * w + x];
      blocks++;
      if (n >= 12) busy++;
    }
    return blocks ? busy / blocks : 1;
  }

  // True only when the screen clearly shows meeting avatars and nothing else.
  // With shared content the avatars sit in a side or top strip, so their center is off the middle.
  function isAvatarScreen(px, w, h) {
    const discs = findDiscs(px, w, h);
    if (!discs.length) return false;
    let sum = 0, cx = 0, cy = 0;
    for (const d of discs) {
      const area = (d.x1 - d.x0 + 1) * (d.y1 - d.y0 + 1);
      sum += area; cx += area * (d.x0 + d.x1) / 2; cy += area * (d.y0 + d.y1) / 2;
    }
    if (Math.abs(cx / sum / w - 0.5) > 0.2 || Math.abs(cy / sum / h - 0.5) > 0.2) return false;
    return detailOutside(px, w, h, discs) <= 0.12;
  }

  // Small summary of a screen: the average gray of each cell and whether the cell is one flat color.
  function readScreen(px, w, h) {
    const n = COLS * ROWS;
    const sum = new Float32Array(n), count = new Uint16Array(n), low = new Uint8Array(n).fill(255), high = new Uint8Array(n);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4, c = (y * ROWS / h | 0) * COLS + (x * COLS / w | 0);
      const g = px[i] * 0.299 + px[i + 1] * 0.587 + px[i + 2] * 0.114;
      sum[c] += g; count[c]++;
      if (g < low[c]) low[c] = g;
      if (g > high[c]) high[c] = g;
    }
    const cells = new Uint8Array(n), flat = new Uint8Array(n);
    for (let c = 0; c < n; c++) { cells[c] = count[c] ? sum[c] / count[c] : 0; flat[c] = high[c] - low[c] <= 3 ? 1 : 0; }
    return { cells, flat, avatars: isAvatarScreen(px, w, h) };
  }

  // Average of each cell with its neighbours, up to r cells away. Rows first, then columns.
  function smooth(map, r) {
    const rows = new Float32Array(map.length), out = new Float32Array(map.length);
    const pass = (from, to, lines, length, at) => {
      for (let l = 0; l < lines; l++) for (let k = 0; k < length; k++) {
        const first = Math.max(0, k - r), last = Math.min(length - 1, k + r);
        let sum = 0;
        for (let j = first; j <= last; j++) sum += from[at(l, j)];
        to[at(l, k)] = sum / (last - first + 1);
      }
    };
    pass(map, rows, ROWS, COLS, (y, x) => y * COLS + x);
    pass(rows, out, COLS, ROWS, (x, y) => y * COLS + x);
    return out;
  }

  function isCut(a, b) {
    let changed = 0;
    for (let c = 0; c < a.cells.length; c++) if (Math.abs(a.cells[c] - b.cells[c]) > 18) changed++;
    return changed / a.cells.length > 0.35;
  }

  // Finds the areas with a person on camera. They keep moving between cuts and have almost no flat color.
  // A shared screen that scrolls also moves, but it has flat backgrounds.
  function findCameras(screens, cuts, i) {
    let from = i, to = i;
    while (from > 0 && i - from < REACH && !cuts[from]) from--;
    while (to < screens.length - 1 && to - i < REACH && !cuts[to + 1]) to++;
    const n = COLS * ROWS, camera = new Uint8Array(n), restless = new Uint8Array(n), sure = new Uint8Array(n), now = screens[i];
    let area = 0, cx = 0, cy = 0;
    if (to > from) {
      const moves = new Float32Array(n), flat = new Float32Array(n);
      for (let k = from; k <= to; k++) for (let c = 0; c < n; c++) {
        flat[c] += screens[k].flat[c] / (to - from + 1);
        if (k > from && Math.abs(screens[k].cells[c] - screens[k - 1].cells[c]) > 4) moves[c]++;
      }
      for (let c = 0; c < n; c++) { moves[c] /= to - from; if (moves[c] >= 0.35) restless[c] = 1; }
      const moving = smooth(moves, 2), plain = smooth(flat, 2), around = smooth(flat, 5);
      for (let c = 0; c < n; c++) if (moving[c] >= 0.35 && plain[c] < 0.2) {
        camera[c] = 1; if (around[c] < 0.12) sure[c] = 1; area++; cx += c % COLS; cy += c / COLS | 0;
      }
    }
    // the person can lean out of the area seen as moving
    const wide = smooth(sure, 3), mask = new Uint8Array(n);
    for (let c = 0; c < n; c++) mask[c] = wide[c] > 0 ? 1 : 0;
    return { mask, restless, people: area / n >= 0.02 && fillsScreen(now, camera, cx / area / COLS, cy / area / ROWS) };
  }

  // With shared content the cameras sit in a side or top strip and most of the screen has flat color.
  function fillsScreen(screen, camera, x, y) {
    if (Math.abs(x - 0.5) > 0.3 || Math.abs(y - 0.5) > 0.3) return false;
    const near = smooth(screen.flat, 2), around = smooth(screen.flat, 5);
    let area = 0, plain = 0, picture = 0, margin = 0;
    for (let c = 0; c < camera.length; c++) {
      if (camera[c]) { area++; plain += around[c]; }
      if (near[c] < 0.2) picture++;
      else if (screen.flat[c] && screen.cells[c] < 60) margin++;
    }
    return plain / area < 0.2 && picture / (camera.length - margin) > 0.5;
  }

  // Small changes near the sides and the top are participant thumbnails, clocks and toolbars.
  function inMiddle(c) {
    const x = (c % COLS + 0.5) / COLS, y = ((c / COLS | 0) + 0.5) / ROWS;
    return x > 0.15 && x < 0.85 && y > 0.2;
  }

  function shouldCapture(now, kept, elapsed) {
    const a = now.screen, b = kept.screen, nowIdle = a.avatars || now.people, keptIdle = b.avatars || kept.people;
    if (nowIdle && keptIdle && (now.people || kept.people)) return false;
    let seen = 0, sum = 0, big = 0, small = 0;
    for (let c = 0; c < a.cells.length; c++) {
      if (now.mask[c] || kept.mask[c]) continue;
      const d = Math.abs(a.cells[c] - b.cells[c]);
      seen++; sum += d;
      if (d > 18) big++;
      if (d > 10 && !now.restless[c] && inMiddle(c)) small++;
    }
    if (nowIdle !== keptIdle && isCut(a, b)) return true;
    if (!seen) return false;
    // people talking or joining only move the avatars. A very large change is still saved in case it is a slide.
    if (nowIdle && keptIdle) return sum / seen > 40;
    if (big / a.cells.length > 0.03 && (sum / seen > 12 || big / seen > 0.15)) return true;
    // small edits, such as a new line of text, are saved at most every 45 s
    return elapsed >= 45 && small / a.cells.length > 0.006;
  }

  // Takes every checked screen in order, step seconds apart, and returns the positions worth saving.
  function pickCaptures(screens, step) {
    const cuts = screens.map((s, i) => i > 0 && isCut(s, screens[i - 1]));
    const picked = [];
    let kept = null, at = 0;
    screens.forEach((screen, i) => {
      const now = Object.assign({ screen }, findCameras(screens, cuts, i));
      if (kept && !shouldCapture(now, kept, (i - at) * step)) return;
      kept = now; at = i; picked.push(i);
    });
    return picked;
  }

  const api = { WIDTH, readScreen, pickCaptures };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Captures = api;
})(typeof self !== 'undefined' ? self : this);
