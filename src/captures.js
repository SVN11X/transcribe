// Decides which video moments deserve a capture. Pure functions over RGBA pixels, no DOM.
// Classic script, so the page also works when opened straight from disk.
(function (root) {
  const WIDTH = 320;
  const FLAT_STEP = 6;       // neighbours closer than this belong to the same flat area
  const EDGE_STEP = 24;
  const LONG_LINE = 24;      // longer straight edges are tile borders, not text
  const BLOCK = 10;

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

  function readScreen(px, w, h) {
    const gray = new Uint8Array(w * h);
    for (let i = 0; i < gray.length; i++) gray[i] = px[i * 4] * 0.299 + px[i * 4 + 1] * 0.587 + px[i * 4 + 2] * 0.114;
    // 32 x 32 averages for the coarse comparison
    const sums = new Float32Array(1024), counts = new Uint16Array(1024);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const c = (y * 32 / h | 0) * 32 + (x * 32 / w | 0);
      sums[c] += gray[y * w + x]; counts[c]++;
    }
    const coarse = sums.map((s, i) => counts[i] ? s / counts[i] : 0);
    return { gray, coarse, avatars: isAvatarScreen(px, w, h) };
  }

  function difference(a, b, cell) {
    if (a.length !== b.length) return { mean: 255, fraction: 1 };
    let sum = 0, changed = 0;
    for (let i = 0; i < a.length; i++) { const d = Math.abs(a[i] - b[i]); sum += d; if (d > cell) changed++; }
    return { mean: sum / a.length, fraction: changed / a.length };
  }

  // kept is the last saved screen, or null. elapsed is the seconds since it was saved.
  function shouldCapture(now, kept, elapsed) {
    if (!kept) return true;
    const big = difference(now.coarse, kept.coarse, 18);
    // people talking or joining only move the avatars. A very large change is still saved in case it is a slide.
    if (now.avatars && kept.avatars) return big.mean > 40;
    if (big.mean > 12 || big.fraction > 0.15) return true;
    // small edits, such as a new line of text, are saved at most every 45 s
    return elapsed >= 45 && difference(now.gray, kept.gray, 24).fraction > 0.004;
  }

  const api = { WIDTH, readScreen, shouldCapture };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Captures = api;
})(typeof self !== 'undefined' ? self : this);
