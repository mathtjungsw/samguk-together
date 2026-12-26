const toggle = document.querySelector('#motion-toggle');
const scenes = [...document.querySelectorAll('[data-animation]')];
const posters = scenes.map(scene => scene.getAttribute('src'));
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const preferenceKey = 'samguk-farewell-motion';
let preference = null;
try { preference = sessionStorage.getItem(preferenceKey); } catch { /* Private browsing */ }
let playing = preference === 'play' || (preference !== 'pause' && !reducedMotion.matches && !navigator.connection?.saveData);
const nearby = new Set();

function updateScene(scene) {
  const src = playing && nearby.has(scene) && !document.hidden
    ? scene.dataset.animation : posters[scenes.indexOf(scene)];
  if (scene.getAttribute('src') !== src) scene.src = src;
}

function showMotion(next) {
  playing = next;
  scenes.forEach(updateScene);
  toggle.textContent = playing ? '전쟁 GIF 멈춤' : '전쟁 GIF 재생';
}

toggle.hidden = false;
showMotion(playing);
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => {
    for (const {target, isIntersecting} of entries) {
      if (isIntersecting) nearby.add(target);
      else nearby.delete(target);
      updateScene(target);
    }
  }, { rootMargin: '150px' });
  for (const scene of scenes) observer.observe(scene);
} else {
  for (const scene of scenes) nearby.add(scene);
  showMotion(playing);
}

toggle.addEventListener('click', () => {
  preference = playing ? 'pause' : 'play';
  try { sessionStorage.setItem(preferenceKey, preference); } catch { /* Keep in memory */ }
  showMotion(!playing);
});
document.addEventListener('visibilitychange', () => scenes.forEach(updateScene));
reducedMotion.addEventListener('change', event => {
  if (preference === null) showMotion(!event.matches && !navigator.connection?.saveData);
});
