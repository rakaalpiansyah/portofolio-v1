import React, { useEffect, useRef } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { findPerch, jumpPoint, perchPosition, safeSpot, visibleControls } from './petPerches';
import { climbPlan, fallPlan, spritePlayer, walkPlan } from './petMotion';
import './PortfolioPet.css';

const SIT_AFTER = 15000;
const SLEEP_AFTER = 30000;

export default function PortfolioPet({ stopped, hidden }) {
  const ref = useRef(null);
  const greeting = useRef(0);
  const { lang } = useLanguage();
  const label = lang === 'id' ? 'Sapa Mini Raka. Seret ke tulisan atau tombol untuk duduk.' : 'Greet Mini Raka. Drag onto text or a button to sit.';

  useEffect(() => {
    const pet = ref.current;
    const active = !stopped && !hidden;
    let lastActivity = performance.now();
    const controller = new AbortController();
    const player = spritePlayer(pet);
    let timer, drag;
    let travelling = false;
    let moved = false;
    let corner = 0;
    let seated = 0;
    let drowsy = 0;
    let perch, scrollTimer, followFrame;
    let lastScroll = window.scrollY;

    function ground(height) {
      const inset = parseFloat(getComputedStyle(pet).getPropertyValue('--floor-inset'));
      return Math.max(0, innerHeight - height - inset);
    }

    function detach() {
      cancelAnimationFrame(followFrame);
      perch = null;
      delete pet.dataset.perched;
      pet.style.removeProperty('--hang');
      pet.style.removeProperty('--seat-scale');
    }

    function follow() {
      if (!perch || drag) return;
      const pos = perchPosition(perch, pet.getBoundingClientRect());
      // Stay at the last visible point while the next target scrolls into view.
      if (pos) place(pos.x, pos.y);
    }

    function settle(duration = 720) {
      pose('settle');
      player.play(duration, setSeat, sit);
    }

    function landOn(seat, manual = false) {
      const pos = perchPosition(seat, pet.getBoundingClientRect());
      if (!pos) return rest();
      cancel();
      perch = seat;
      if (manual) lastScroll = window.scrollY;
      pet.dataset.perched = seat.node.closest('h1,h2,h3,h4,p') ? 'heading' :
        seat.node.matches('button,a') ? 'control' : 'edge';
      place(pos.x, pos.y);
      if (active) settle(manual ? 360 : 620);
      else {
        pose('sit');
        setSeat(1);
      }
    }

    function jump(seat) {
      if (!seat) return rest();
      detach();
      seated = drowsy = 0;
      pose('prepare');
      player.play(285, t => player.show('prepare', t), () => takeOff(seat));
    }

    function takeOff(seat) {
      const from = pet.getBoundingClientRect();
      const to = seat.point || perchPosition(seat, from);
      if (!to) return rest();
      pose('jump');
      travelling = true;
      const duration = Math.min(890, 460 + Math.sqrt(Math.hypot(to.x - from.left, to.y - from.top)) * 14);
      player.play(duration * .88, progress => {
        // Join the existing jump at the bottom of the crouch.
        const t = .12 + progress * .88;
        const { x, y, shadow, tilt } = jumpPoint(from, to, t);
        pet.style.transform = `translate3d(${x-from.left}px,${y-from.top}px,0)`;
        pet.style.setProperty('--shadow', shadow);
        pet.style.setProperty('--tilt', tilt + 'deg');
        player.show('jump', t);
      }, () => {
        // A scroll may have carried the ledge away during flight. Finish the
        // landing at the original destination before choosing another one.
        const live = !seat.point && perchPosition(seat, from);
        if (live && Math.hypot(live.x - to.x, live.y - to.y) < 10) return landOn(seat);
        pose('land');
        pet.style.setProperty('--impact', .4);
        player.play(260, t => player.show('land', t), () => {
          rest();
          if (!seat.point) queueScroll(true);
        });
      });
    }

    function avoidControls() {
      const box = pet.getBoundingClientRect();
      const point = safeSpot(box, box.x, box.y, visibleControls(pet));
      if (point.x !== box.x || point.y !== box.y) {
        if (travelling) rest();
        place(point.x, point.y);
      }
    }

    function queueScroll(retry = false) {
      clearTimeout(scrollTimer);
      scrollTimer = setTimeout(chooseSeat, 150, retry);
    }

    function chooseSeat(retry) {
      if (drag || pet.matches(':focus-visible')) return;
      if (['prepare','jump','land','fall','wake','settle','wave','joy'].includes(pet.dataset.pose)) {
        return queueScroll(retry);
      }
      const delta = window.scrollY - lastScroll;
      const box = pet.getBoundingClientRect();
      const attached = perchPosition(perch, box);
      if (!retry && Math.abs(delta) < 42 && (attached || !perch)) {
        if (!perch) avoidControls();
        return;
      }
      lastScroll = window.scrollY;
      const next = findPerch(pet, perch, delta);
      if (next && next.node === perch?.node && next.ratio === perch.ratio) return;
      if (!next && attached) return;
      if (!next && !perch) {
        if (travelling) rest();
        avoidControls();
        return;
      }
      if (seated || drowsy) {
        wake(() => {
          const target = findPerch(pet, perch, delta);
          jump(target || { point: safeSpot(box, 4, ground(box.height), visibleControls(pet)) });
        });
      } else jump(next);
    }

    function onScroll() {
      if (drag || hidden) return;
      if (!active) {
        if (perch) {
          if (perchPosition(perch, pet.getBoundingClientRect())) follow();
          else reset();
        } else {
          clearTimeout(scrollTimer);
          scrollTimer = setTimeout(avoidControls, 100);
        }
        return;
      }
      lastActivity = performance.now();
      player.preloadLedge();
      if (perch) {
        cancelAnimationFrame(followFrame);
        followFrame = requestAnimationFrame(follow);
      }
      queueScroll();
    }

    function place(x, y) {
      const clamp = (value, max) => Math.max(0, Math.min(value, max));
      pet.style.left = clamp(x, innerWidth - pet.offsetWidth) + 'px';
      pet.style.top = clamp(y, innerHeight - pet.offsetHeight) + 'px';
    }

    function cancel() {
      clearTimeout(timer);
      player.cancel();
      if (travelling) {
        if (!pet.hidden) {
          const { left, top } = pet.getBoundingClientRect();
          place(left, top);
        }
        travelling = false;
        pet.style.removeProperty('transform');
        pet.style.removeProperty('--shadow');
        pet.style.removeProperty('--tilt');
        pet.style.removeProperty('--grip');
        pet.style.removeProperty('--gap');
      }
    }

    function pose(name) {
      cancel();
      pet.dataset.pose = name;
    }

    function setSeat(t) {
      follow();
      seated = t;
      if (perch) {
        const eased = t*t*(3-2*t);
        const hang = pet.dataset.perched === 'heading' ? 27 : 25;
        pet.style.setProperty('--hang', (hang * eased) + '%');
        pet.style.setProperty('--seat-scale', 1 - (1 - Math.min(perch.scale, .88)) * eased);
      }
      player.show(perch ? 'perch' : 'settle', t);
    }

    function setDrowsy(t) {
      drowsy = t;
      player.show(perch ? 'nod' : 'doze', t);
    }

    function rest(delay = 2200) {
      detach();
      pose('idle');
      seated = drowsy = 0;
      if (!active) return player.show('idle');
      const remaining = SIT_AFTER - (performance.now() - lastActivity);
      if (remaining <= 0) {
        const target = !pet.matches(':focus-visible') && findPerch(pet, null, 1);
        if (target) jump(target);
        else settle();
        return;
      }
      player.loop('idle', 480);
      timer = setTimeout(walk, Math.min(delay, remaining));
    }

    function sit() {
      pose('sit');
      if (perch) player.loop('swing', 72);
      else player.loop('sit', 520);
      timer = setTimeout(() => {
        pose('doze');
        player.finishSwing(() => player.play(1550, setDrowsy, () => {
          pose('sleep');
          player.loop(perch ? 'nap' : 'sleep', 425);
        }));
      }, SLEEP_AFTER - (performance.now() - lastActivity) - 1550);
    }

    // Reverse from the exact posture the visitor interrupted.
    function wake(done = rest) {
      pose('wake');
      const stand = () => {
        const from = seated;
        player.play((done === rest ? 1050 : 380) * from, t => setSeat(from * (1 - t)), done);
      };
      if (!drowsy) return player.finishSwing(stand);
      const from = drowsy;
      player.play(850 * from, t => setDrowsy(from * (1 - t)), stand);
    }

    function walk() {
      const remaining = SIT_AFTER - (performance.now() - lastActivity);
      if (remaining < 950 || pet.matches(':focus-visible')) return rest();
      const box = pet.getBoundingClientRect();
      const mobile = innerWidth < 768;
      const edge = mobile ? 5 : 16;
      const right = Math.max(edge, innerWidth - box.width - edge);
      const bottom = ground(box.height);
      const upper = Math.min(bottom, 96);
      // A drag or a visit to a ledge can interrupt a climb. Walk back to
      // the wall before reaching for it again.
      if (corner === 1 && right - box.left > box.height * .37) corner = 0;
      if (corner === 3 && box.left - edge > box.height * .37) corner = 2;
      const direction = corner < 2 ? 1 : -1;
      const advance = () => { corner = (corner + 1) % 4; };

      if (corner % 2 === 0) {
        const distance = direction > 0 ? right - box.left : box.left - edge;
        let clear = distance;
        for (const r of visibleControls(pet)) {
          if (r.bottom <= box.top || r.top >= box.bottom) continue;
          if (direction > 0 && r.right > box.left) clear = Math.min(clear, r.left - box.right);
          if (direction < 0 && r.left < box.right) clear = Math.min(clear, box.left - r.right);
        }
        const plan = walkPlan(clear, box.height, remaining);
        if (!plan) {
          if (clear < distance) corner = direction > 0 ? 2 : 0;
          else advance();
          return rest();
        }
        pose('walk');
        travelling = true;
        pet.style.setProperty('--face', direction);
        player.play(plan.duration, progress => {
          const [clip, t, offset] = plan.at(progress);
          player.show(clip, t);
          pet.style.transform = `translate3d(${direction * offset}px,0,0)`;
        }, () => {
          if (distance - plan.distance < box.height * .37) {
            advance();
            rest(350);
          } else rest();
        });
      } else {
        const distance = (corner === 1 ? upper : bottom) - box.top;
        if (Math.abs(distance) < 6) {
          advance();
          return rest();
        }
        const plan = climbPlan(distance, box.height);
        const edgeX = direction > 0 ? innerWidth - box.width : 0;
        pose('climb');
        travelling = true;
        pet.style.setProperty('--face', direction);
        player.play(plan.duration, progress => {
          const { clip, t, y, grip } = plan.at(progress);
          const x = (edgeX - box.left) * grip;
          pet.style.transform = `translate3d(${x}px,${y}px,0)`;
          // Fingertips sit 51 pixels inside the 224-pixel Blender frame.
          pet.style.setProperty('--grip', `${direction * grip * 51 / 224 * 100}%`);
          pet.style.setProperty('--shadow', 1 - grip);
          player.show(clip, t);
        }, () => {
          advance();
          rest();
        });
      }
    }

    function activity(event) {
      if (!active || drag || pet.contains(event.target)) return;
      const sleeping = ['sit', 'doze', 'sleep', 'settle'].includes(pet.dataset.pose);
      if (sleeping && event.type === 'pointermove') return;
      lastActivity = performance.now();
      if (sleeping && !pet.matches(':focus-visible')) wake();
    }

    function greet(event) {
      if (event.detail && moved) return;
      clearTimeout(scrollTimer);
      lastActivity = performance.now();
      if (!active) {
        detach();
        pose('hello');
        player.show('wave', .4);
        timer = setTimeout(rest, 950);
      } else if (seated || drowsy) {
        wake();
      } else {
        const joy = greeting.current++ % 2;
        const name = joy ? 'joy' : 'wave';
        pose(name);
        player.play(joy ? 840 : 1320, t => player.show(name, joy ? t : (2*t)%1), rest);
      }
    }

    function grab(event) {
      if (!event.isPrimary || event.button !== 0) return;
      event.preventDefault();
      clearTimeout(scrollTimer);
      cancel();
      const { left, top } = pet.getBoundingClientRect();
      moved = false;
      drag = {
        left, top, x: event.clientX, y: event.clientY, id: event.pointerId,
        time: event.timeStamp, dx: 0, dy: 0, vx: 0, vy: 0,
      };
      pet.setPointerCapture(event.pointerId);
    }

    function move(event) {
      if (drag?.id !== event.pointerId) return;
      const dx = event.clientX - drag.x;
      const dy = event.clientY - drag.y;
      if (!moved && Math.hypot(dx, dy) < 4) return;
      if (!moved) {
        player.preloadLedge();
        detach();
      }
      if (!moved && active) {
        seated = drowsy = 0;
        pose('lift');
        player.loop('lift', 75);
      }
      const dt = Math.max(8, event.timeStamp - drag.time);
      const blend = 1 - Math.exp(-dt / 45);
      drag.vx += ((dx - drag.dx) * 1000 / dt - drag.vx) * blend;
      drag.vy += ((dy - drag.dy) * 1000 / dt - drag.vy) * blend;
      Object.assign(drag, { dx, dy, time: event.timeStamp });
      moved = true;
      place(drag.left + dx, drag.top + dy);
    }

    function drop(vx, vy) {
      const box = pet.getBoundingClientRect();
      const bottom = innerHeight - box.height;
      const safe = ground(box.height);
      const floor = Math.max(box.top, box.top > safe ? bottom : safe);
      const plan = fallPlan(box, innerWidth - box.width, floor, vx, vy);
      const end = plan.at(1);
      const safeEnd = safeSpot(box, end.x, floor, visibleControls(pet));
      const shiftX = safeEnd.x - end.x;
      const shiftY = safeEnd.y - floor;
      pose('fall');
      travelling = true;
      player.play(Math.max(plan.duration, Math.min(360, Math.hypot(shiftX, shiftY) * 3)), t => {
        const { x, y } = plan.at(t);
        const ease = t*t*(3-2*t);
        const left = Math.max(0, Math.min(innerWidth - box.width, x + shiftX * ease));
        const top = Math.max(0, Math.min(bottom, y + shiftY * ease));
        const gap = Math.max(0, safeEnd.y - top);
        pet.style.transform = `translate3d(${left - box.left}px,${top - box.top}px,0)`;
        pet.style.setProperty('--gap', `${gap}px`);
        pet.style.setProperty('--shadow', Math.max(0, 1 - gap / box.height));
        player.show('fall', t);
      }, () => {
        pose('land');
        corner = pet.offsetLeft < innerWidth / 2 ? 0 : 2;
        pet.style.setProperty('--impact', plan.strength);
        player.play(430, t => player.show('land', t), rest);
      });
    }

    function release(event) {
      if (drag?.id !== event.pointerId) return;
      const { vx, vy, time } = drag;
      drag = null;
      lastActivity = performance.now();
      const seat = moved && event.type === 'pointerup' &&
        findPerch(pet, null, 0, { x: event.clientX, y: event.clientY });
      if (seat) {
        landOn(seat, true);
      } else if (moved && active) {
        const momentum = event.type === 'pointercancel' ? 0 : Math.exp(-Math.max(0, event.timeStamp - time) / 65);
        drop(vx * momentum, vy * momentum);
      } else if (event.type === 'pointercancel' || moved) {
        rest();
        avoidControls();
      }
      else timer = setTimeout(rest, 150);
    }

    function reset() {
      clearTimeout(scrollTimer);
      cancel();
      drag = null;
      place(pet.offsetLeft, pet.offsetTop);
      lastActivity = performance.now();
      rest();
    }

    rest();

    const options = { signal: controller.signal };
    pet.addEventListener('focus', () => {
      if (!drag && pet.matches(':focus-visible') &&
          ['walk','climb','prepare','jump','wake'].includes(pet.dataset.pose)) rest();
    }, options);
    pet.addEventListener('click', greet, options);
    pet.addEventListener('pointerdown', grab, options);
    pet.addEventListener('pointermove', move, options);
    pet.addEventListener('pointerup', release, options);
    pet.addEventListener('pointercancel', release, options);
    pet.addEventListener('lostpointercapture', release, options);
    window.addEventListener('resize', reset, options);
    window.addEventListener('scroll', onScroll, { ...options, passive: true });
    for (const event of ['pointermove', 'pointerdown', 'keydown']) {
      window.addEventListener(event, activity, { ...options, passive: true });
    }
    return () => {
      controller.abort();
      clearTimeout(scrollTimer);
      detach();
      cancel();
    };
  }, [hidden, stopped]);

  return (
    <button ref={ref} type="button" draggable={false} hidden={hidden} className="raka-pet"
      aria-label={label} title={label} data-still={stopped || undefined}>
      <span aria-hidden="true" />
    </button>
  );
}
