const surfaces = [
  '#hero h1 .hero-line-inner .whitespace-nowrap',
  'main h2 > span:first-child', 'main h3.kx-display',
  'main .about-cred-item', 'main .exp-timeline-card', 'main .cap-pillar-card',
  '#projects [role="tab"]:first-child', 'main button[data-cursor="VIEW"]:not([role="tabpanel"] button)',
  'main .dx-keycap-btn', 'main .dx-keycap-btn-dark',
  '#hero a.hero-bottom-item', 'footer .dx-keycap-btn-dark', 'footer .dx-ticket-mask',
].join(',');
const controls = 'a,button,input,textarea,select,[role="button"],[role="tab"]';
const manual = 'main :is(a,button,h1,h2,h3,h4,p),footer :is(a,button,p)';
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

function bounds(node) {
  const rect = node.getBoundingClientRect();
  if (!node.matches('h2,h3,h4,p,h2 > span') || !rect.width) return rect;
  const range = document.createRange();
  range.selectNodeContents(node);
  const line = Array.from(range.getClientRects()).find(r => r.width > 38);
  if (!line) return rect;
  return { left: line.left, width: line.width, top: rect.top, height: rect.height };
}

function position(rect, ratio, size) {
  const center = rect.left + rect.width * ratio;
  const y = Math.round(rect.top - size.height * .97);
  const x = Math.round(center - size.width / 2);
  if (rect.width < 38 || y < 78 || rect.top > innerHeight - size.height * .2 ||
      x < 0 || x + size.width > document.documentElement.clientWidth) return null;
  return { x, y, center, top: rect.top };
}

export function perchPosition(seat, size) {
  if (!seat?.node.isConnected) return null;
  return position(bounds(seat.node), seat.ratio, size);
}

function elementUnder(pet, x, y) {
  return document.elementsFromPoint(x, y).find(el => !pet.contains(el));
}

// Measure only when choosing a route. Some pinned sections remain behind the
// current one, so their off-layer links shouldn't block a landing.
export function visibleControls(pet) {
  const rects = [];
  for (const node of document.querySelectorAll(controls + ',#projects h2,#projects .project-caption p')) {
    if (node === pet || node.closest('[hidden],[inert]')) continue;
    const r = node.getBoundingClientRect();
    if (!r.width || !r.height || r.bottom <= 0 || r.top >= innerHeight ||
        r.right <= 0 || r.left >= innerWidth) continue;
    const x = (Math.max(0, r.left) + Math.min(innerWidth, r.right)) / 2;
    const y = (Math.max(0, r.top) + Math.min(innerHeight, r.bottom)) / 2;
    if (node.contains(elementUnder(pet, x, y))) rects.push(r);
  }
  return rects;
}

export function safeSpot({ width, height }, x, y, rects) {
  const clear = (left, top) => rects.every(r =>
    left + width <= r.left || left >= r.right || top + height <= r.top || top >= r.bottom);
  if (clear(x, y)) return { x, y };
  const xs = [x, 0, innerWidth - width];
  const ys = [y, Math.max(0, innerHeight - height - 96)];
  for (const r of rects) {
    xs.push(r.left - width - 4, r.right + 4);
    ys.push(r.top - height - 4, r.bottom + 4);
  }
  let best, distance = Infinity;
  for (const left of xs) {
    if (left < 0 || left + width > innerWidth) continue;
    for (const top of ys) {
      if (top < 64 || top + height > innerHeight) continue;
      const d = Math.hypot(left - x, top - y);
      if (d < distance && clear(left, top)) {
        best = { x: left, y: top };
        distance = d;
      }
    }
  }
  return best || { x, y };
}

// Check the seated silhouette, including the sides of the head and shoes.
function hasRoom(pet, pos, size, scale) {
  for (const dy of [.12, .32, .48, .62]) {
    for (const dx of [0, -.21, .21]) {
      const el = elementUnder(pet, pos.center + dx * size.width * scale, pos.top - dy * size.height * scale);
      if (el?.closest(controls + ',p,h1,h2,h3,h4,li,.font-mono,.dx-sticker-badge')) return false;
    }
  }
  return true;
}

// Explicit drops can target additional visible text and controls. Automatic jumps
// use a shorter list so scrolling doesn't require measuring every text node.
export function findPerch(pet, previous, direction, point) {
  const size = pet.getBoundingClientRect();
  const feet = { x: size.left + size.width/2, y: size.top + size.height*.96 };
  let best;
  for (const node of document.querySelectorAll(point ? surfaces + ',' + manual : surfaces)) {
    if (node.closest('[hidden],[inert],[aria-hidden="true"]')) continue;
    const rect = bounds(node);
    if (rect.width < 38 || rect.top < 62 || rect.top > innerHeight - (point ? 12 : 42)) continue;
    if (node.checkVisibility?.({ opacityProperty: true, visibilityProperty: true }) === false) continue;

    let preference = rect.width > 330 ? .26 : .5;
    let score = Math.abs(rect.top - innerHeight * (direction > 0 ? .67 : .46));
    if (point) {
      const inside = point.x >= rect.left - 8 && point.x <= rect.left + rect.width + 8 &&
        point.y >= rect.top - 14 && point.y <= rect.top + Math.min(rect.height, 138);
      const near = feet.x >= rect.left - 12 && feet.x <= rect.left + rect.width + 12 &&
        Math.abs(feet.y - rect.top) < size.height * .32;
      if (!inside && !near) continue;
      preference = clamp(((inside ? point.x : feet.x) - rect.left) / rect.width, .08, .92);
      score = inside ? Math.abs(point.y - rect.top) * .16 : Math.abs(feet.y - rect.top);
      if (node.matches(controls)) score -= 18;
      else if (node.matches('h1,h2') && node.children.length) score += 75;
    } else {
      if (node === previous?.node) score += innerHeight;
      score += .06 * Math.abs(rect.left + preference * rect.width - feet.x);
    }
    if (best && score >= best.score) continue;
    // Prefer a corner for dangling shoes, leaving the center of a label readable.
    const edge = Math.min(.18, size.width * .18 / rect.width);
    const ratios = [...new Set([edge, 1-edge, preference, .5, .18, .82, .09, .91])];
    for (const ratio of ratios) {
      const pos = position(rect, ratio, size);
      if (!pos) continue;
      const middle = Math.min(ratio, 1-ratio) > edge + .01;
      const cost = score + Math.abs(ratio - preference) * rect.width * .18 +
        (middle && node.matches('a,button,h1 *,h2 *,h3') ? 48 : 0);
      if (best && cost >= best.score) continue;
      const hit = elementUnder(pet, pos.center, pos.top + 6);
      if (!hit || !(node.contains(hit) || hit.contains(node))) continue;
      const scale = hasRoom(pet, pos, size, 1) ? 1 : .74;
      if (scale < 1 && !hasRoom(pet, pos, size, scale)) continue;
      const total = cost + (1 - scale) * 110;
      if (!best || total < best.score) best = { node, ratio, scale, score: total };
    }
  }
  return best;
}

export function jumpPoint(from, to, progress) {
  // Blender's crouch and landing each occupy 22% of the clip. Gravity is
  // constant during flight, with the apex earlier for downward jumps.
  const t = clamp((progress - .22) / .56, 0, 1);
  const span = Math.hypot(to.x - from.left, to.y - from.top);
  const minY = Math.min(from.top, to.y);
  const apex = Math.min(minY, Math.max(84, minY - Math.min(32 + span * .1, 116)));
  const rise = Math.sqrt(Math.max(0, from.top - apex));
  const fall = Math.sqrt(Math.max(0, to.y - apex));
  const air = 4 * t * (1 - t);
  return {
    x: from.left + (to.x - from.left) * t,
    y: apex + ((1 - t) * rise - t * fall) ** 2,
    shadow: 1 - air,
    tilt: clamp((to.x - from.left) / 30, -10, 10) * air,
  };
}
