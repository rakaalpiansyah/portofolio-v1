import './ambient.css';
import './components/PortfolioPet.css';
import './index.css';
import { startInk } from './heroInk';
import { startPet } from './components/petController';

const root = document.getElementById('root');
const splash = document.getElementById('splash')?.getAnimations()[0];
const controller = new AbortController();

function hydrate() {
  if (controller.signal.aborted) return;
  controller.abort();
  import('./hydrate.jsx');
}

// Run the first screen independently so the entrance doesn't compete with
// setting up the rest of the page. Any input starts hydration immediately.
if (splash && !location.hash && !scrollY && matchMedia('(max-width: 767px)').matches) {
  splash.finished.then(() => {
    if (controller.signal.aborted) return;
    const hero = root.querySelector('#hero');
    hero.dataset.idle = 'true';
    startInk(hero, hero.querySelector('canvas'));
    startPet(root.querySelector('.raka-pet'), false, false);
    const entrance = Array.from(hero.querySelectorAll('.hero-bottom-item'))
      .flatMap(node => node.getAnimations())
      .filter(animation => animation.effect.getTiming().iterations === 1);
    Promise.allSettled(entrance.map(animation => animation.finished)).then(hydrate);
  }, hydrate);
  for (const type of ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchstart', 'scroll', 'click']) {
    window.addEventListener(type, hydrate, { passive: true, signal: controller.signal });
  }
} else {
  hydrate();
}
