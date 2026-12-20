// These functions also run inline in the production HTML, before the module graph downloads.
export function initialLanguage() {
  const query = new URLSearchParams(location.search).get('lang');
  if (query === 'id' || query === 'en') return query;
  try {
    const saved = localStorage.getItem('portfolio_lang');
    if (saved === 'id' || saved === 'en') return saved;
  } catch {
    // Storage is optional.
  }
  return (navigator.languages?.[0] || navigator.language || 'id').toLowerCase().startsWith('id') ? 'id' : 'en';
}

export function playEntrance(hero, delay = 0) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  // Sample the original GSAP power4.out curve for the browser's animation engine.
  const curve = 'linear(' + Array.from({ length: 101 }, (_, i) => (1 - (1 - i / 100) ** 5).toFixed(6)) + ')';
  const easing = CSS.supports('animation-timing-function', curve) ? curve : 'cubic-bezier(.22,1,.36,1)';
  const animations = [];
  const enter = (node, from, duration, offset) => {
    animations.push(node.animate([from, { transform: 'none', opacity: 1 }], {
      duration, delay: delay + offset, easing, fill: 'backwards',
    }));
  };
  hero.querySelectorAll('.hero-enter-char').forEach((node, i) => {
    enter(node, { transform: 'translateY(112%) rotate(8deg)' }, 820, i * 26);
  });
  hero.querySelectorAll('.hero-line-inner').forEach((node, i) => {
    if (i) enter(node, { transform: 'translateY(112%) skewY(3deg)' }, 910, 240 + (i - 1) * 115);
  });
  hero.querySelectorAll('.hero-bottom-item').forEach((node, i) => {
    enter(node, { transform: 'translateY(18px)', opacity: 0 }, 620, 420 + i * 55);
  });
  return () => animations.forEach(animation => animation.cancel());
}

export function firstPaint(root, lang, animate) {
  const template = document.getElementById('screen-' + lang);
  if (template) {
    root.append(template.content);
    document.documentElement.lang = lang;
  }
  const loader = document.getElementById('intro-logo');
  let showLogo = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  try {
    if (sessionStorage.getItem('raka_preloader_done') === '1') showLogo = false;
  } catch {
    // Private browsing may disable storage.
  }
  const hero = root.querySelector('#hero');
  if (showLogo) {
    const logo = loader.content.firstElementChild.cloneNode(true);
    logo.id = 'splash';
    root.before(logo);
    logo.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-100dvh)' }], {
      delay: 340, duration: 480, easing: 'cubic-bezier(.65,.05,0,1)', fill: 'forwards',
    }).onfinish = () => {
      logo.remove();
      try { sessionStorage.setItem('raka_preloader_done', '1'); } catch {}
    };
    hero.animate([{ visibility: 'hidden' }, { visibility: 'hidden' }], { duration: 820 });
    root.querySelector('.raka-pet')?.animate([{ visibility: 'hidden' }, { visibility: 'hidden' }], { duration: 820 });
  }
  animate(hero, showLogo ? 820 : 0);
  const start = performance.now();
  root.dataset.introStart = String(start);
  root.dataset.introEnd = String(start + (showLogo ? 820 : 0));

  // Preserve the first action even if the visitor beats the application download.
  if (template) {
    const capture = event => {
      const control = event.target.closest('button, a[href^="#"]');
      if (!control || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      if (control.matches('.raka-pet[data-pose], .skip-link')) return;
      event.preventDefault();
      event.stopPropagation();
      root.pendingControl = control;
    };
    root.addEventListener('click', capture, true);
    root.addEventListener('interactive', () => {
      root.removeEventListener('click', capture, true);
      if (root.pendingControl?.isConnected) root.pendingControl.click();
      delete root.pendingControl;
    }, { once: true });
  }
}
