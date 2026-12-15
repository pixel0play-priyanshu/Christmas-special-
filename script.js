/* A Little December Magic — lightweight paper-cut scenes */
const slides = [...document.querySelectorAll('.slide')];
const sceneSlugs = slides.map(slide => slide.dataset.scene);
const dots = [...document.querySelectorAll('.dot')];
const currentNo = document.getElementById('currentNo');
const sceneCounter = document.querySelector('.scene-counter');
const progressFill = document.getElementById('progressFill');
const prevBtn = document.getElementById('prevBtn');
const nextBtn = document.getElementById('nextBtn');
const music = document.getElementById('bgMusic');
const musicToggle = document.getElementById('musicToggle');
const musicLabel = document.getElementById('musicLabel');
const themeMeta = document.querySelector('meta[name="theme-color"]');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const params = new URLSearchParams(location.search);
const recipient = params.get('to');
const friendName = document.getElementById('friendName');
let current = Math.max(0, sceneSlugs.indexOf(params.get('scene')));
let changingScene = false;
let autoplayBlocked = false;
let audioUnavailable = false;

if (recipient && friendName) {
  const safeName = recipient.trim().slice(0, 32);
  if (safeName) friendName.textContent = safeName;
}

slides.forEach((slide, index) => slide.classList.toggle('active', index === current));

function updateScene(index, animate = true, updateHistory = true) {
  if (index < 0 || index >= slides.length || (changingScene && animate)) return;
  if (index === current && !animate) {
    syncSceneChrome();
    return;
  }

  const previous = current;
  current = index;
  changingScene = animate;
  slides.forEach((slide, i) => {
    slide.classList.toggle('active', i === current);
    slide.classList.toggle('is-entering', i === current && animate && !reducedMotion);
  });
  document.body.dataset.scene = sceneSlugs[current];
  document.body.classList.toggle('newyear', current >= 3);
  if (themeMeta) themeMeta.content = current >= 3 ? '#09111a' : '#10251e';
  document.title = `${slides[current].querySelector('h1, h2').textContent.trim()} | A Little December Magic`;
  syncSceneChrome();

  if (updateHistory) {
    const url = new URL(location.href);
    if (current === 0) url.searchParams.delete('scene');
    else url.searchParams.set('scene', sceneSlugs[current]);
    history.pushState({ scene: sceneSlugs[current] }, '', url);
  }

  if (animate && !reducedMotion) {
    window.setTimeout(() => {
      slides[current].classList.remove('is-entering');
      changingScene = false;
    }, 740);
  } else {
    changingScene = false;
  }
  if (previous !== current) attemptAutoplay();
}

function syncSceneChrome() {
  const heading = slides[current].querySelector('h1, h2').textContent.trim();
  document.title = `${heading} | A Little December Magic`;
  currentNo.textContent = String(current + 1).padStart(2, '0');
  sceneCounter.setAttribute('aria-label', `Scene ${current + 1} of ${slides.length}`);
  progressFill.style.width = `${((current + 1) / slides.length) * 100}%`;
  dots.forEach((dot, i) => {
    dot.classList.toggle('active', i === current);
    if (i === current) dot.setAttribute('aria-current', 'step');
    else dot.removeAttribute('aria-current');
  });
  prevBtn.disabled = current === 0;
  nextBtn.disabled = current === slides.length - 1;
}

syncSceneChrome();
document.body.dataset.scene = sceneSlugs[current];
document.body.classList.toggle('newyear', current >= 3);

function goTo(index) {
  if (index !== current) updateScene(index);
}

document.querySelectorAll('.next-btn').forEach(button => {
  button.addEventListener('click', () => goTo(current + 1));
});
document.querySelector('.replay-btn').addEventListener('click', () => goTo(0));
prevBtn.addEventListener('click', () => goTo(current - 1));
nextBtn.addEventListener('click', () => goTo(current + 1));
dots.forEach((dot, index) => dot.addEventListener('click', () => goTo(index)));

document.addEventListener('keydown', event => {
  if (event.key === 'ArrowRight') goTo(current + 1);
  if (event.key === 'ArrowLeft') goTo(current - 1);
});

document.addEventListener('touchstart', event => {
  const touch = event.changedTouches[0];
  document.documentElement.dataset.touchStartX = touch.clientX;
  document.documentElement.dataset.touchStartY = touch.clientY;
}, { passive: true });

document.addEventListener('touchend', event => {
  const startX = Number(document.documentElement.dataset.touchStartX);
  const startY = Number(document.documentElement.dataset.touchStartY);
  const dx = event.changedTouches[0].clientX - startX;
  const dy = event.changedTouches[0].clientY - startY;
  if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.2) {
    goTo(current + (dx < 0 ? 1 : -1));
  }
}, { passive: true });

window.addEventListener('popstate', () => {
  const scene = new URLSearchParams(location.search).get('scene');
  const index = sceneSlugs.indexOf(scene);
  updateScene(index < 0 ? 0 : index, true, false);
});

if (!window.matchMedia('(pointer: coarse)').matches && !reducedMotion) {
  window.addEventListener('pointermove', event => {
    const x = (event.clientX / innerWidth - 0.5) * 2;
    const y = (event.clientY / innerHeight - 0.5) * 2;
    document.documentElement.style.setProperty('--pointer-x', `${x.toFixed(3)}`);
    document.documentElement.style.setProperty('--pointer-y', `${y.toFixed(3)}`);
  }, { passive: true });
}

function setMusicState(state) {
  musicToggle.classList.toggle('is-playing', state === 'playing');
  if (state === 'playing') {
    musicLabel.textContent = 'Music on';
    musicToggle.setAttribute('aria-label', 'Pause music');
  } else if (state === 'blocked') {
    musicLabel.textContent = 'Tap for music';
    musicToggle.setAttribute('aria-label', 'Play music');
  } else if (state === 'missing') {
    musicLabel.textContent = 'Add song file';
    musicToggle.setAttribute('aria-label', 'Add the song file to enable music');
    musicToggle.title = 'Add an authorized MP3 at assets/snowman.mp3';
  } else {
    musicLabel.textContent = 'Play music';
    musicToggle.setAttribute('aria-label', 'Play music');
    musicToggle.removeAttribute('title');
  }
}

async function attemptAutoplay() {
  if (audioUnavailable || !music.paused) return;
  try {
    await music.play();
    autoplayBlocked = false;
    setMusicState('playing');
  } catch (error) {
    if (music.error) {
      audioUnavailable = true;
      setMusicState('missing');
    } else if (error.name === 'NotAllowedError') {
      autoplayBlocked = true;
      setMusicState('blocked');
    } else {
      console.error('Could not start the greeting music.', error);
      setMusicState('blocked');
    }
  }
}

music.addEventListener('play', () => setMusicState('playing'));
music.addEventListener('pause', () => {
  if (!audioUnavailable) setMusicState(autoplayBlocked ? 'blocked' : 'paused');
});
music.addEventListener('error', () => {
  audioUnavailable = true;
  setMusicState('missing');
});
musicToggle.addEventListener('click', async () => {
  if (!music.paused) {
    music.pause();
    return;
  }
  await attemptAutoplay();
});

function retryAfterGesture(event) {
  if (event.target instanceof Element && event.target.closest('#musicToggle')) return;
  if (autoplayBlocked && !audioUnavailable) attemptAutoplay();
}

document.addEventListener('pointerdown', retryAfterGesture, { passive: true });
document.addEventListener('keydown', retryAfterGesture);

attemptAutoplay();
