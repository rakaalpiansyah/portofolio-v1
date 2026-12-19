import React, { useEffect, useRef } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { findPerch, jumpPoint, perchPosition } from './petPerches';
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
      lastScroll = window.scrollY;
      pet.dataset.perched = seat.node.closest('h1,h2,h3,h4,p') ? 'heading' :
        seat.node.matches('button,a') ? 'control' : 'edge';
      pet.style.setProperty('--seat-scale', Math.min(seat.scale, .88));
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
      const to = perchPosition(seat, from);
      if (!to) return rest();
      pose('jump');
      travelling = true;
      const duration = Math.min(890, 460 + Math.sqrt(Math.hypot(to.x - from.left, to.y - from.top)) * 14);
      player.play(duration * .88, progress => {
        // Join the existing jump at the bottom of the crouch.
        const t = .12 + progress * .88;
        const target = perchPosition(seat, from) || to;
        const { x, y, shadow, tilt } = jumpPoint(from, target, t);
        pet.style.transform = `translate3d(${x-from.left}px,${y-from.top}px,0)`;
        pet.style.setProperty('--shadow', shadow);
        pet.style.setProperty('--tilt', tilt + 'deg');
        player.show('jump', t);
      }, () => landOn(seat));
    }

    function onScroll() {
      if (drag || hidden) return;
      if (!active) {
        if (perch) {
          if (perchPosition(perch, pet.getBoundingClientRect())) follow();
          else reset();
        }
        return;
      }
      lastActivity = performance.now();
      if (perch) {
        cancelAnimationFrame(followFrame);
        followFrame = requestAnimationFrame(follow);
      }
      clearTimeout(scrollTimer);
      scrollTimer = setTimeout(() => {
        if (drag || pet.matches(':focus-visible') || ['lift', 'fall', 'land'].includes(pet.dataset.pose)) return;
        const delta = window.scrollY - lastScroll;
        if (Math.abs(delta) < 42 && (!perch || perchPosition(perch, pet.getBoundingClientRect()))) return;
        lastScroll = window.scrollY;
        const next = findPerch(pet, perch, delta);
        if (next && (next.node !== perch?.node || next.ratio !== perch?.ratio)) {
          // A pinned panel may have moved between waking up and taking off.
          if (seated || drowsy) wake(() => jump(findPerch(pet, perch, delta)));
          else jump(next);
        } else if (!next && (perch || pet.dataset.pose === 'jump')) {
          rest();
          // No safe seat in this viewport. Leave the reading column clear.
          place(4, innerHeight - pet.offsetHeight - 96);
        }
      }, 150);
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
        pet.style.setProperty('--hang', (25 * t*t*(3-2*t)) + '%');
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
        const target = findPerch(pet, null, 1);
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
        player.play(1550, setDrowsy, () => {
          pose('sleep');
          player.loop(perch ? 'nap' : 'sleep', 425);
        });
      }, SLEEP_AFTER - (performance.now() - lastActivity) - 1550);
    }

    // Reverse from the exact posture the visitor interrupted.
    function wake(done = rest) {
      pose('wake');
      const stand = () => {
        const from = seated;
        player.play((done === rest ? 1050 : 380) * from, t => setSeat(from * (1 - t)), done);
      };
      if (!drowsy) return stand();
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
      const bottom = Math.max(0, innerHeight - box.height - (mobile ? 80 : 96));
      const upper = Math.min(bottom, 96);
      const direction = corner < 2 ? 1 : -1;
      const advance = () => { corner = (corner + 1) % 4; };

      if (corner % 2 === 0) {
        const distance = direction > 0 ? right - box.left : box.left - edge;
        const plan = walkPlan(distance, box.height, remaining);
        if (!plan) {
          advance();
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
      if (sleeping) wake();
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
      if (!moved) detach();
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
      // Keep the release link clear unless the visitor dragged below its row.
      const safe = bottom - (innerWidth < 768 ? 80 : 96);
      const floor = Math.max(box.top, box.top > safe ? bottom : safe);
      const plan = fallPlan(box, innerWidth - box.width, floor, vx, vy);
      pose('fall');
      travelling = true;
      player.play(plan.duration, t => {
        const { x, y } = plan.at(t);
        pet.style.transform = `translate3d(${x - box.left}px,${y - box.top}px,0)`;
        pet.style.setProperty('--gap', `${floor - y}px`);
        pet.style.setProperty('--shadow', Math.max(0, 1 - (floor - y) / box.height));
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
      } else if (event.type === 'pointercancel' || moved) rest();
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
