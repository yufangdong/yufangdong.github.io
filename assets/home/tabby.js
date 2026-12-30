'use strict';

(() => {
  const cat = document.querySelector('#tabby');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let visible = false;
  let taps = 0;
  let reaction, idle, glance;
  let target = 'front';

  function react(mood) {
    clearTimeout(reaction);
    cat.dataset.mood = mood;
    if (mood === 'yawn') {
      reaction = setTimeout(() => react('happy'), 880);
    } else {
      reaction = setTimeout(() => delete cat.dataset.mood, 1100);
    }
  }

  function scheduleYawn() {
    clearTimeout(idle);
    if (visible && !document.hidden && !reduced.matches) {
      idle = setTimeout(() => react('yawn'), 18000);
    }
  }

  // Hold a direction briefly to avoid flicker when the pointer crosses the nose.
  function gaze(direction) {
    if (direction === target) return;
    clearTimeout(glance);
    target = direction;
    glance = setTimeout(() => { cat.dataset.gaze = target; }, 75);
  }

  function follow(event) {
    if (event.pointerType === 'touch') return;
    const rect = cat.getBoundingClientRect();
    const dx = event.clientX - rect.left - rect.width / 2;
    const dy = event.clientY - rect.top - rect.height * .4;
    const threshold = Math.max(rect.width * .45, Math.abs(dy) * .38);
    if (Math.abs(dx) > threshold) gaze(dx < 0 ? 'left' : 'right');
    else if (cat.contains(event.target) || dy < -rect.height) gaze('tilt');
    else gaze('front');
  }

  function center() { gaze('front'); }
  function watch() {
    if (visible && !document.hidden && !reduced.matches) {
      window.addEventListener('pointermove', follow, {passive: true});
    } else {
      window.removeEventListener('pointermove', follow);
      center();
    }
    scheduleYawn();
  }

  cat.addEventListener('click', () => {
    taps++;
    react(taps % 3 === 0 ? 'yawn' : 'happy');
    scheduleYawn();
  });
  document.documentElement.addEventListener('pointerleave', center);
  window.addEventListener('blur', center);
  document.addEventListener('visibilitychange', watch);
  reduced.addEventListener('change', watch);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    watch();
  }).observe(cat);
  cat.hidden = false;
})();
