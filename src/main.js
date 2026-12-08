import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import './style.css';

gsap.registerPlugin(ScrollTrigger);

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

/* -------------------------------------------------------------------------- */
/* Opening sequence: scroll once to raise the drive, scroll again or wait 5s. */
/* -------------------------------------------------------------------------- */
const intro = $('#intro');
const introCopy = $('#intro-copy');
const drive = $('#drive-object');
const spaceWorld = $('#space-world');
const asteroidField = $('#asteroid-field');
const introState = $('#intro-state');
const workSection = $('#work');
let sequenceState = 'opening';
let launchArmed = false;
let idleTimer = null;
let sequenceTimeline = null;

const asteroidPositions = [
  { left: '9%', top: '22%', rotate: -14, size: 92 },
  { left: '21%', top: '70%', rotate: 11, size: 66 },
  { left: '34%', top: '13%', rotate: 7, size: 58 },
  { left: '74%', top: '19%', rotate: -9, size: 86 },
  { left: '83%', top: '66%', rotate: 15, size: 102 },
  { left: '59%', top: '78%', rotate: -5, size: 70 },
  { left: '45%', top: '30%', rotate: 13, size: 52 },
  { left: '13%', top: '47%', rotate: 4, size: 60 },
  { left: '90%', top: '40%', rotate: -12, size: 54 },
  { left: '66%', top: '48%', rotate: 8, size: 62 },
];

asteroidPositions.forEach((position, index) => {
  const asteroid = document.createElement('div');
  asteroid.className = 'asteroid';
  asteroid.innerHTML = `<img src="/work-0${(index % 6) + 1}.svg" alt="" />`;
  asteroid.style.left = position.left;
  asteroid.style.top = position.top;
  asteroid.style.width = `${position.size}px`;
  asteroid.style.transform = `rotate(${position.rotate}deg) translateZ(${(index % 4) * 80}px)`;
  asteroidField.append(asteroid);
});

function onDownIntent() {
  if (sequenceState === 'opening') {
    revealDrive();
    return;
  }
  if (sequenceState === 'drive' && launchArmed) {
    launchDrive();
  }
}

function revealDrive() {
  if (sequenceState !== 'opening') return;
  sequenceState = 'revealing';
  introState.textContent = 'DISC / RISING';

  gsap.set(drive, {
    xPercent: -50,
    yPercent: 105,
    rotationX: 18,
    rotationY: -13,
    rotationZ: -3,
    scale: 0.72,
    opacity: 0,
  });

  const reveal = gsap.timeline({
    onComplete: () => {
      sequenceState = 'drive';
      launchArmed = true;
      introState.textContent = 'SCROLL AGAIN OR WAIT';
      idleTimer = window.setTimeout(launchDrive, 5000);
    },
  });

  reveal.to(introCopy, { y: -35, opacity: 0, duration: 0.7, ease: 'power2.inOut' }, 0);
  reveal.to(drive, {
    yPercent: -50,
    rotationX: 0,
    rotationY: -5,
    rotationZ: 0,
    scale: 0.92,
    opacity: 1,
    duration: 1.45,
    ease: 'expo.out',
  }, 0.08);
}

function positionRotation(index) {
  return index % 2 ? 18 : -18;
}

function launchDrive() {
  if (sequenceState !== 'drive') return;
  sequenceState = 'launching';
  launchArmed = false;
  window.clearTimeout(idleTimer);
  introState.textContent = 'ACCELERATING';

  const asteroids = $$('.asteroid', asteroidField);
  const width = window.innerWidth;
  const height = window.innerHeight;
  const flight = gsap.timeline({ onComplete: finishIntro });
  sequenceTimeline = flight;

  flight.to(spaceWorld, { opacity: 1, duration: 0.35, ease: 'power1.out' }, 0);
  flight.to('.warp-lines', { opacity: 0.92, scale: 1.45, duration: 1.75, ease: 'power3.in' }, 0.06);
  flight.to('.space-stars', { scale: 1.7, opacity: 1, duration: 1.65, ease: 'power3.in' }, 0.05);
  flight.to('#flight-caption', { opacity: 1, duration: 0.25 }, 0.5);
  flight.to('#flight-caption', { opacity: 0, duration: 0.35 }, 1.55);
  flight.to(drive, {
    y: -42,
    x: 18,
    rotationX: 155,
    rotationY: 530,
    rotationZ: 38,
    scale: 0.0001,
    opacity: 0,
    duration: 1.85,
    ease: 'power4.in',
  }, 0.08);

  asteroids.forEach((asteroid, index) => {
    const dx = (parseFloat(asteroid.style.left) / 100 - 0.5) * width;
    const dy = (parseFloat(asteroid.style.top) / 100 - 0.5) * height;
    const length = 1.6 + (index % 3) * 0.12;
    gsap.set(asteroid, { x: 0, y: 0, scale: 0.36, opacity: 0, rotation: (index % 2 ? -18 : 18) });
    const startAt = 0.02 + index * 0.035;
    flight.fromTo(asteroid, { opacity: 0, scale: 0.36, x: 0, y: 0 }, {
      opacity: 0.95, scale: 0.8, rotation: positionRotation(index), duration: 0.24, ease: 'power1.out',
    }, startAt);
    flight.to(asteroid, {
      x: dx * 1.9 + (index % 2 ? -130 : 130),
      y: dy * 1.9 + (index % 3 ? 90 : -90),
      scale: 0.08,
      opacity: 0,
      rotation: (index % 2 ? -100 : 100),
      duration: length,
      ease: 'power3.in',
    }, startAt + 0.2);
  });
}

function finishIntro() {
  drive.remove();
  sequenceState = 'complete';
  gsap.to(intro, {
    opacity: 0,
    duration: 0.55,
    ease: 'power2.inOut',
    onComplete: () => {
      intro.remove();
      document.body.classList.remove('sequence-lock');
      window.scrollTo({ top: Math.max(0, workSection.offsetTop - 82), behavior: 'instant' });
      ScrollTrigger.refresh();
    },
  });
}

function skipIntro(targetId) {
  if (sequenceState === 'complete') return;
  window.clearTimeout(idleTimer);
  sequenceTimeline?.kill();
  sequenceState = 'complete';
  intro.remove();
  document.body.classList.remove('sequence-lock');
  const target = targetId ? document.getElementById(targetId) : workSection;
  window.setTimeout(() => {
    ScrollTrigger.refresh();
    target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, 50);
}

window.addEventListener('wheel', (event) => {
  if (sequenceState === 'complete') return;
  if (event.deltaY > 0) {
    event.preventDefault();
    onDownIntent();
  }
}, { passive: false });

let touchStartY = 0;
window.addEventListener('touchstart', (event) => {
  touchStartY = event.touches[0]?.clientY ?? 0;
}, { passive: true });
window.addEventListener('touchmove', (event) => {
  if (sequenceState === 'complete') return;
  const currentY = event.touches[0]?.clientY ?? touchStartY;
  if (touchStartY - currentY > 12) {
    event.preventDefault();
    touchStartY = currentY;
    onDownIntent();
  }
}, { passive: false });

window.addEventListener('keydown', (event) => {
  if (sequenceState === 'complete') return;
  if (['ArrowDown', 'PageDown', ' ', 'Enter'].includes(event.key)) {
    event.preventDefault();
    onDownIntent();
  }
});

/* -------------------------------------------------------------------------- */
/* Curved work gallery: each image sits on a perspective cylinder.            */
/* -------------------------------------------------------------------------- */
const workItems = [
  { category: 'BRAND SYSTEM', title: 'Identity, with intention.', description: 'A visual language with a clear point of view, built to stay recognisable wherever the business shows up.' },
  { category: 'DIGITAL EXPERIENCE', title: 'Commerce in motion.', description: 'A connected shopping experience that makes discovery, product detail and checkout feel like one continuous journey.' },
  { category: 'SYSTEMS / AUTOMATION', title: 'The connected business.', description: 'A clearer operational picture, fewer repetitive hand-offs and the right information available when it matters.' },
  { category: 'CAMPAIGN / MOTION', title: 'Form follows feeling.', description: 'An expressive campaign system that turns an idea into a recognisable visual world across formats.' },
  { category: 'PRODUCT DESIGN', title: 'Built around people.', description: 'A digital product shaped around actual user needs, with thoughtful interface details and a useful flow.' },
  { category: 'BRAND × TECHNOLOGY', title: 'One language, everywhere.', description: 'A joined-up brand and digital ecosystem where the identity, experience and underlying tools feel related.' },
];

const gallery = $('#gallery-cylinder');
const cards = $$('.work-card');
let activeWork = 0;
let pointerStart = null;
let pointerDistance = 0;
let galleryDragged = false;

function renderGallery() {
  const radius = window.innerWidth < 760 ? 560 : 880;
  const step = window.innerWidth < 760 ? 29 : 23;
  cards.forEach((card, index) => {
    let difference = index - activeWork;
    const count = cards.length;
    while (difference > count / 2) difference -= count;
    while (difference < -count / 2) difference += count;
    const angle = difference * step;
    const radians = angle * Math.PI / 180;
    const x = Math.sin(radians) * radius;
    const z = Math.cos(radians) * radius - radius;
    const scale = Math.max(0.68, 1 - Math.abs(difference) * 0.075);
    const opacity = Math.max(0, 1 - Math.abs(difference) * 0.24);
    card.style.marginLeft = `${-card.offsetWidth / 2}px`;
    card.style.marginTop = `${-card.offsetHeight / 2}px`;
    card.style.zIndex = String(100 - Math.abs(difference));
    card.style.opacity = String(opacity);
    card.style.pointerEvents = Math.abs(difference) > 2 ? 'none' : 'auto';
    card.style.filter = `saturate(${Math.max(0.35, 1 - Math.abs(difference) * 0.15)})`;
    card.style.transform = `translate3d(${x}px, ${difference * 4}px, ${z}px) rotateY(${angle * 0.92}deg) scale(${scale})`;
    card.classList.toggle('is-active', difference === 0);
    card.setAttribute('aria-pressed', difference === 0 ? 'true' : 'false');
  });

  const item = workItems[activeWork];
  $('#gallery-current').textContent = String(activeWork + 1).padStart(2, '0');
  $('#gallery-category').textContent = item.category;
  $('#gallery-title').textContent = item.title;
  $('#gallery-description').textContent = item.description;
}

function changeWork(direction) {
  activeWork = (activeWork + direction + cards.length) % cards.length;
  renderGallery();
}

$('#gallery-prev').addEventListener('click', () => changeWork(-1));
$('#gallery-next').addEventListener('click', () => changeWork(1));
cards.forEach((card) => card.addEventListener('click', () => {
  if (galleryDragged) return;
  activeWork = Number(card.dataset.index);
  renderGallery();
}));

gallery.addEventListener('pointerdown', (event) => {
  pointerStart = event.clientX;
  pointerDistance = 0;
  galleryDragged = false;
  gallery.classList.add('is-dragging');
  gallery.setPointerCapture(event.pointerId);
});
gallery.addEventListener('pointermove', (event) => {
  if (pointerStart === null) return;
  pointerDistance = event.clientX - pointerStart;
  if (Math.abs(pointerDistance) > 10) galleryDragged = true;
});
function finishGalleryDrag() {
  if (pointerStart === null) return;
  if (Math.abs(pointerDistance) > 48) changeWork(pointerDistance < 0 ? 1 : -1);
  gallery.classList.remove('is-dragging');
  pointerStart = null;
  window.setTimeout(() => { galleryDragged = false; }, 80);
}
gallery.addEventListener('pointerup', finishGalleryDrag);
gallery.addEventListener('pointercancel', finishGalleryDrag);
window.addEventListener('resize', renderGallery);
renderGallery();

/* -------------------------------------------------------------------------- */
/* Service explorer: a focused panel instead of a row of generic cards.        */
/* -------------------------------------------------------------------------- */
const serviceContent = {
  brand: {
    kicker: 'MAKE THEM REMEMBER YOU', title: 'Branding', suffix: '& identity.',
    description: 'We turn what makes your business different into a clear, consistent identity people can recognise, understand and trust.',
    glyph: 'S<span>/</span>D',
    items: [
      ['Brand strategy & positioning', 'Audience research, market framing, brand architecture, positioning and a practical direction for the business.'],
      ['Naming & verbal identity', 'Brand naming, tone of voice, messaging systems, taglines and the language used across every touchpoint.'],
      ['Visual identity systems', 'Logo design, typography, colour, graphic language, art direction and flexible identity rules.'],
      ['Brand applications', 'Stationery, pitch decks, packaging, signage, social templates, campaign assets and brand guidelines.'],
      ['Content & motion language', 'Art direction, campaign systems, branded motion, social content and repeatable creative templates.'],
    ],
  },
  tech: {
    kicker: 'MAKE IT WORK BETTER', title: 'Technology', suffix: 'solutions.',
    description: 'We design and build practical digital tools that reduce friction, connect information and help a business operate with more clarity.',
    glyph: '{<span>;</span>}',
    items: [
      ['Websites & digital platforms', 'Responsive marketing websites, landing pages, content systems, portals and practical web experiences.'],
      ['Web apps & custom software', 'Purpose-built internal tools, dashboards, workflow applications and software for specific business needs.'],
      ['Automation & integrations', 'Process mapping, workflow automation, API connections, data movement and fewer repetitive hand-offs.'],
      ['Business systems & CRM', 'CRM setup and customisation, operational workflows, reporting views and integrations between existing tools.'],
      ['Data, hosting & maintenance', 'Database design, deployment setup, performance improvements, backups and ongoing technical care.'],
    ],
  },
  integrated: {
    kicker: 'MAKE THE WHOLE THING CLICK', title: 'Brand', suffix: '× technology.',
    description: 'We connect strategy, identity, experience and engineering so the business feels coherent from the first impression to the tools behind the scenes.',
    glyph: 'S<span>×</span>D',
    items: [
      ['Brand-led websites', 'A distinctive visual identity translated into a clear digital experience, from art direction to development.'],
      ['Digital product design & build', 'User journeys, UX and UI design, prototypes, design systems and front-end implementation.'],
      ['E-commerce ecosystems', 'Brand and storefront strategy, product presentation, commerce flows, integrations and analytics.'],
      ['Launch & campaign systems', 'A connected launch across brand identity, landing pages, content, motion and campaign assets.'],
      ['Digital transformation', 'A joined-up review of how a business communicates, sells, serves customers and gets work done.'],
    ],
  },
};

function renderService(key) {
  const data = serviceContent[key];
  $$('.service-tab').forEach((tab) => {
    const active = tab.dataset.service === key;
    tab.classList.toggle('active', active);
    tab.setAttribute('aria-selected', active ? 'true' : 'false');
  });
  $('#service-kicker').textContent = data.kicker;
  $('#service-title').innerHTML = `${data.title}<br /><em>${data.suffix}</em>`;
  $('#service-description').textContent = data.description;
  $('#visual-glyph').innerHTML = data.glyph;
  $('#service-visual').dataset.service = key;
  $('#service-list').innerHTML = data.items.map(([title, detail], index) => `
    <details ${index === 0 ? 'open' : ''}>
      <summary>${title}</summary>
      <p>${detail}</p>
    </details>
  `).join('');
}

$$('.service-tab').forEach((tab) => tab.addEventListener('click', () => renderService(tab.dataset.service)));

/* -------------------------------------------------------------------------- */
/* Cursor swarm: intentionally overdesigned mock website gets rebuilt live.    */
/* -------------------------------------------------------------------------- */
const transformationStage = $('#transformation-stage');
const cursorSwarm = $('#cursor-swarm');
const insertButton = $('#insert-disc');
const replayButton = $('#replay-demo');
const transformationStatus = $('#transformation-status');
let demoTimeline = null;
let demoRebuilt = false;

function makeCursor(index) {
  const cursor = document.createElement('div');
  cursor.className = 'cursor-agent';
  cursor.innerHTML = `
    <svg viewBox="0 0 20 26" aria-hidden="true"><path d="M2 1.5 17.5 15l-7.2.8-3.2 7.1L2 1.5Z" /></svg>
    <span>SD-${String(index + 1).padStart(2, '0')}</span>
  `;
  cursorSwarm.append(cursor);
  return cursor;
}

function resetDemo() {
  demoTimeline?.kill();
  demoRebuilt = false;
  $('#demo-desktop').classList.remove('is-refined');
  $('#demo-mobile').classList.remove('is-refined');
  transformationStage.classList.remove('is-repairing');
  cursorSwarm.innerHTML = '';
  insertButton.disabled = false;
  insertButton.innerHTML = '<span class="insert-icon">◉</span> INSERT THE SILVER DISC <span>↗</span>';
  replayButton.hidden = true;
  transformationStatus.textContent = 'STATUS: A LITTLE TOO MUCH GRADIENT';
}

function runTransformation() {
  if (demoRebuilt) return;
  demoRebuilt = true;
  insertButton.disabled = true;
  insertButton.textContent = 'DISC INSERTED / REBUILDING';
  transformationStatus.textContent = 'STATUS: DISPATCHING DESIGN SWARM';
  transformationStage.classList.add('is-repairing');

  const stageRect = transformationStage.getBoundingClientRect();
  const cursors = Array.from({ length: 26 }, (_, index) => makeCursor(index));
  const destinations = cursors.map((_, index) => ({
    x: Math.random() * Math.max(80, stageRect.width - 40),
    y: Math.random() * Math.max(140, stageRect.height - 90),
  }));

  cursors.forEach((cursor) => gsap.set(cursor, {
    x: Math.random() * Math.max(80, stageRect.width),
    y: Math.random() * Math.max(100, stageRect.height),
    scale: 0.65 + Math.random() * 0.6,
    opacity: 0,
    rotation: -12 + Math.random() * 24,
  }));

  demoTimeline = gsap.timeline({
    onComplete: () => {
      cursorSwarm.innerHTML = '';
      transformationStage.classList.remove('is-repairing');
      insertButton.disabled = false;
      insertButton.textContent = 'THE SILVER DISC IS IN';
      replayButton.hidden = false;
      transformationStatus.textContent = 'STATUS: DESIGN REBUILT / SIGNAL CLEAN';
    },
  });

  demoTimeline.to(cursors, { opacity: 1, duration: 0.22, stagger: 0.025, ease: 'power1.out' }, 0);
  demoTimeline.to(cursors, {
    x: (index) => destinations[index].x,
    y: (index) => destinations[index].y,
    rotation: (index) => (index % 2 ? 12 : -12),
    duration: 0.85,
    stagger: 0.025,
    ease: 'power2.inOut',
  }, 0.16);
  demoTimeline.to(transformationStatus, { color: '#d9a34d', duration: 0.2 }, 0.4);
  demoTimeline.call(() => {
    transformationStatus.textContent = 'STATUS: STRIPPING THE TEMPLATE LAYERS';
    $('#demo-desktop').classList.add('is-refined');
    $('#demo-mobile').classList.add('is-refined');
  }, null, 1.05);
  demoTimeline.to(cursors, {
    x: (index) => destinations[index].x * 0.35 + stageRect.width * 0.3,
    y: (index) => destinations[index].y * 0.35 + stageRect.height * 0.25,
    scale: 0.35,
    duration: 0.62,
    stagger: 0.012,
    ease: 'power3.inOut',
  }, 1.08);
  demoTimeline.call(() => {
    transformationStatus.textContent = 'STATUS: REBUILDING HIERARCHY / TYPE / SPACING';
  }, null, 1.55);
  demoTimeline.to(cursors, { opacity: 0, scale: 0.1, duration: 0.35, stagger: 0.01, ease: 'power2.in' }, 1.85);
  demoTimeline.to(transformationStage, { '--repair-glow': 0, duration: 0.3 }, 2.1);
}

insertButton.addEventListener('click', runTransformation);
replayButton.addEventListener('click', resetDemo);

/* -------------------------------------------------------------------------- */
/* Netlify Forms: static HTML detection + Akismet + honeypot + reCAPTCHA.       */
/* -------------------------------------------------------------------------- */
const contactForm = $('#contact-form');
contactForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const status = $('#form-status');
  const submit = $('#form-submit');
  const formData = new FormData(contactForm);

  // Netlify rejects the honeypot server-side too. Do not send a bot-filled form.
  if (String(formData.get('bot-field') ?? '').trim()) return;
  if (!contactForm.reportValidity()) return;

  submit.disabled = true;
  status.textContent = 'SENDING YOUR ENQUIRY…';
  try {
    const response = await fetch('/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams(formData).toString(),
    });
    if (!response.ok) throw new Error(`Form submission returned ${response.status}`);
    contactForm.reset();
    status.textContent = 'THANK YOU. YOUR MESSAGE IS IN THE SYSTEM.';
  } catch (error) {
    console.error('SilverDisk form submission failed:', error);
    status.textContent = 'THAT DID NOT GO THROUGH. PLEASE EMAIL HELLO@SILVERDISK.STUDIO.';
  } finally {
    submit.disabled = false;
  }
});

/* -------------------------------------------------------------------------- */
/* Navigation, mobile menu and entrance reveals.                              */
/* -------------------------------------------------------------------------- */
$$('.main-nav a').forEach((link) => link.addEventListener('click', (event) => {
  const targetId = link.getAttribute('href')?.slice(1);
  if (sequenceState !== 'complete') {
    event.preventDefault();
    skipIntro(targetId);
  }
  $('.site-header').classList.remove('menu-open');
  $('.menu-toggle').setAttribute('aria-expanded', 'false');
}));

$('.brand').addEventListener('click', (event) => {
  if (sequenceState !== 'complete') {
    event.preventDefault();
    skipIntro('work');
  }
});

const menuToggle = $('.menu-toggle');
menuToggle.addEventListener('click', () => {
  const open = $('.site-header').classList.toggle('menu-open');
  menuToggle.setAttribute('aria-expanded', String(open));
});

const revealTargets = $$('.section-topline, .section-heading, .gallery-wrap, .service-explorer, .showcase-heading, .transformation-stage, .contact-layout');
if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  revealTargets.forEach((element) => {
    gsap.fromTo(element,
      { y: 24, autoAlpha: 0 },
      { y: 0, autoAlpha: 1, duration: 0.8, ease: 'power2.out',
        scrollTrigger: { trigger: element, start: 'top 88%', once: true } },
    );
  });
}

renderService('brand');
ScrollTrigger.refresh();
