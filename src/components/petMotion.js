import atlas from '../../art/atlas.js';

// One acceleration step, whole strides, then a step back to neutral.
export function walkPlan(distance, height, available) {
  const step = height * atlas.step;
  const beat = 340;
  const cycles = Math.min(
    Math.floor((distance / step - 1) / 2),
    Math.floor(available / (beat * 2)) - 1,
    7,
  );
  if (cycles < 0) return null;
  const beats = 2 + cycles * 2;
  return {
    duration: beats * beat,
    distance: (beats - 1) * step,
    at(progress) {
      const t = progress * beats;
      if (t < 1) return ['start', t, step * t * t / 2];
      if (t < beats - 1) return ['walk', ((t - 1) / 2) % 1, step * (t - .5)];
      const left = beats - t;
      return ['stop', 1 - left, step * (beats - 1 - left * left / 2)];
    },
  };
}

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export function climbPlan(distance, height) {
  const cycles = Math.max(1, Math.round(Math.abs(distance) / (atlas.climbStep * height)));
  const mount = 500;
  const duration = 2 * mount + cycles * 680;
  return {
    duration,
    at(progress) {
      const time = progress * duration;
      if (time < mount || time > duration - mount) {
        const t = Math.min(time, duration - time) / mount;
        return { clip: 'mount', t, grip: t*t*(3-2*t), y: time < mount ? 0 : distance };
      }
      const travel = (time - mount) / (duration - 2 * mount);
      const phase = (travel * cycles) % 1;
      const t = distance < 0 ? phase : (1 - phase) % 1;
      return { clip: 'climb', t, grip: 1, y: travel * distance };
    },
  };
}

export function fallPlan({ left, top }, right, floor, vx, vy) {
  const gravity = 2600;
  const startY = clamp(vy, -Math.min(850, Math.sqrt(2 * gravity * top)), 950);
  const startX = clamp(vx, -850, 850);
  const impact = Math.sqrt(startY ** 2 + 2 * gravity * (floor - top));
  const seconds = (impact - startY) / gravity;
  return {
    duration: seconds * 1000,
    strength: clamp(impact / 1450, .2, 1),
    at(progress) {
      const t = progress * seconds;
      const x = left + startX * (1 - Math.exp(-3*t)) / 3;
      const y = top + startY*t + gravity*t*t/2;
      return { x: clamp(x, 0, right), y: progress === 1 ? floor : clamp(y, 0, floor) };
    },
  };
}

export function spritePlayer(pet) {
  const sprite = pet.firstElementChild;
  const extra = new Image();
  const full = new Image();
  const highDpi = matchMedia('(min-width: 768px) and (min-resolution: 1.5dppx)');
  let previous, sheet;
  let raf, tick;

  function preloadMotion() {
    if (full.src) return;
    full.fetchPriority = 'low';
    full.src = import.meta.env.BASE_URL + (highDpi.matches ? 'raka-pet.webp' : 'raka-pet-compact.webp');
  }

  function preloadLedge() {
    if (!extra.src) extra.src = import.meta.env.BASE_URL + 'raka-ledge.webp';
  }

  function cancel() {
    cancelAnimationFrame(raf);
    clearTimeout(tick);
    extra.onload = null;
    full.onload = null;
  }

  function show(name, progress = 0) {
    const [first, length] = atlas.clips[name];
    let frame = first + Math.min(length - 1, Math.floor(progress * length));
    const split = atlas.cols * atlas.rows;
    extra.onload = null;
    full.onload = null;
    if (name !== 'idle' && frame < split && !full.naturalWidth) {
      preloadMotion();
      full.onload = () => show(name, progress);
      return;
    }
    if (frame >= split && (!extra.complete || !extra.naturalWidth)) {
      preloadLedge();
      // Keep a matching pose visible on slow connections, including a static reduced-motion seat.
      extra.onload = () => show(name, progress);
      frame = atlas.clips[name === 'prepare' || !full.naturalWidth ? 'idle' : 'sit'][0];
    }
    if (frame === previous) return;
    previous = frame;
    const ledge = frame >= split;
    const idle = frame < atlas.clips.idle[1];
    const texture = idle ? null : ledge ? extra : full;
    const rows = idle ? 1 : ledge ? atlas.ledgeRows : atlas.rows;
    const cols = idle ? atlas.clips.idle[1] : atlas.cols;
    if (sheet !== texture) {
      sprite.style.backgroundImage = texture ? `url("${texture.src}")` : '';
      sprite.style.backgroundSize = `${cols * 100}% ${rows * 100}%`;
      sheet = texture;
    }
    const x = (frame % cols) / (cols - 1);
    const y = idle ? 0 : Math.floor((ledge ? frame - split : frame) / cols) / (rows - 1);
    sprite.style.backgroundPosition = `${x * 100}% ${y * 100}%`;
  }

  function loop(name, interval) {
    const length = atlas.clips[name][1];
    let index = 0;
    function draw() {
      show(name, index / length);
      const blink = index === 5 && (name === 'idle' || name === 'sit');
      index = (index + 1) % length;
      tick = setTimeout(draw, blink ? 105 : interval);
    }
    draw();
  }

  function play(duration, draw, done) {
    if (duration <= 0) return done();
    const start = performance.now();
    function update(now) {
      const progress = Math.min(1, Math.max(0, (now - start) / duration));
      draw(progress);
      if (progress < 1) raf = requestAnimationFrame(update);
      else done();
    }
    update(start);
  }

  // Both knees pass through neutral twice per cycle in the Blender clip.
  function finishSwing(done) {
    const [first, length] = atlas.clips.swing;
    const frame = previous - first;
    if (frame < 0 || frame >= length) return done();
    const steps = Math.round(frame * 2 / length) * length / 2 - frame;
    play(Math.abs(steps) * 38, t => {
      show('swing', Math.round(frame + steps * t * (2 - t)) % length / length);
    }, done);
  }
  return { cancel, show, loop, play, finishSwing, preloadLedge, preloadMotion };
}
