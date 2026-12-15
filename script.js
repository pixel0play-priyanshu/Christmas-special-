const slides = [...document.querySelectorAll('.slide')];
const dots = [...document.querySelectorAll('.dot')];
const currentNo = document.getElementById('currentNo');
const prevBtn = document.getElementById('prevBtn');
const nextBtn = document.getElementById('nextBtn');
const music = document.getElementById('bgMusic');
const musicToggle = document.getElementById('musicToggle');
const musicLabel = document.getElementById('musicLabel');
let current = 0;
let busy = false;

// Personalize the greeting without changing the shared message.
// Example: yoursite.github.io/december-magic/?to=Riya
const params = new URLSearchParams(location.search);
const recipient = params.get('to');
if (recipient) {
  const safeName = recipient.trim().slice(0, 32);
  if (safeName) document.getElementById('friendName').textContent = safeName;
}

// Gentle snowfall, kept intentionally lightweight for phones.
const snowLayer = document.querySelector('.snow-layer');
for (let i = 0; i < 34; i++) {
  const flake = document.createElement('span');
  flake.className = 'flake';
  flake.style.left = Math.random() * 100 + '%';
  flake.style.animationDuration = (9 + Math.random() * 13) + 's';
  flake.style.animationDelay = (-Math.random() * 18) + 's';
  flake.style.opacity = (0.25 + Math.random() * 0.65).toFixed(2);
  flake.style.transform = `scale(${0.45 + Math.random() * 1.1})`;
  snowLayer.appendChild(flake);
}

function setTheme(index) {
  document.body.classList.toggle('newyear', index >= 3);
}
function showSlide(next, direction = 1) {
  if (busy || next < 0 || next >= slides.length || next === current) return;
  busy = true;
  const old = slides[current];
  const incoming = slides[next];
  const oldIndex = current;
  current = next;
  setTheme(current);
  currentNo.textContent = String(current + 1).padStart(2, '0');
  dots.forEach((dot, i) => dot.classList.toggle('active', i === current));
  prevBtn.disabled = current === 0;
  nextBtn.disabled = current === slides.length - 1;

  if (window.gsap) {
    gsap.set(incoming, {autoAlpha: 1, x: direction * 95, z: -140, rotateY: direction * -13, scale: .91});
    gsap.to(old, {autoAlpha: 0, x: direction * -80, z: -120, rotateY: direction * 12, scale: .94, duration: .65, ease: 'power3.inOut'});
    gsap.to(incoming, {x: 0, z: 0, rotateY: 0, scale: 1, duration: .9, ease: 'power4.out', onComplete: () => {
      old.classList.remove('active'); incoming.classList.add('active'); gsap.set(incoming, {clearProps:'all'}); busy = false;
    }});
    gsap.fromTo(incoming.querySelectorAll('.eyebrow,h1,h2,.lead,.message,.signature,.primary-btn,.text-btn'),
      {y: 18, opacity: 0}, {y: 0, opacity: 1, duration: .65, stagger: .07, delay: .18, ease: 'power2.out'});
  } else {
    old.classList.remove('active'); incoming.classList.add('active'); busy = false;
  }
}
document.querySelectorAll('.next-btn').forEach(btn => btn.addEventListener('click', () => showSlide(current + 1, 1)));
document.querySelectorAll('.replay-btn').forEach(btn => btn.addEventListener('click', () => {
  if (current === 0) return;
  showSlide(0, -1);
}));
prevBtn.addEventListener('click', () => showSlide(current - 1, -1));
nextBtn.addEventListener('click', () => showSlide(current + 1, 1));
dots.forEach((dot, i) => dot.addEventListener('click', () => showSlide(i, i > current ? 1 : -1)));

musicToggle.addEventListener('click', async () => {
  if (music.paused) {
    try {
      await music.play();
      musicLabel.textContent = 'Pause music';
      musicToggle.setAttribute('aria-label', 'Pause music');
    } catch (e) {
      musicLabel.textContent = 'Add song file';
      alert('Add your Snowman audio file at assets/snowman.mp3, then try again.');
    }
  } else {
    music.pause();
    musicLabel.textContent = 'Play music';
    musicToggle.setAttribute('aria-label', 'Play music');
  }
});

// Touch-friendly horizontal swipe navigation.
let touchStartX = 0;
document.addEventListener('touchstart', e => { touchStartX = e.changedTouches[0].clientX; }, {passive:true});
document.addEventListener('touchend', e => {
  const delta = e.changedTouches[0].clientX - touchStartX;
  if (Math.abs(delta) > 65) showSlide(current + (delta < 0 ? 1 : -1), delta < 0 ? 1 : -1);
}, {passive:true});

// Subtle pointer parallax on the decorative art; disabled for touch devices.
if (window.matchMedia('(hover: hover)').matches) {
  document.querySelectorAll('.hero-art').forEach(art => {
    art.addEventListener('pointermove', e => {
      const r = art.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - .5;
      const y = (e.clientY - r.top) / r.height - .5;
      art.style.transform = `perspective(700px) rotateY(${x * 7}deg) rotateX(${-y * 6}deg)`;
    });
    art.addEventListener('pointerleave', () => art.style.transform = '');
  });
}
