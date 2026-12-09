import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { createDiskScene } from './diskScene.js';
import { stories } from './stories.js';

gsap.registerPlugin(ScrollTrigger);
gsap.defaults({ ease: 'power2.out' });

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const lerp = (a, b, amount) => a + (b - a) * amount;
const mod = (value, total) => ((value % total) + total) % total;
const make = (tag, className, text) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
};

// Shared accessibility preference used by every page-section initializer.
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function createListenerScope() {
  const controller = new AbortController();
  return {
    listen(target, type, handler, options = {}) {
      if (!target) return;
      const normalized = typeof options === 'boolean' ? { capture: options } : options;
      target.addEventListener(type, handler, { ...normalized, signal: controller.signal });
    },
    abort() { controller.abort(); },
  };
}

export function initIntroSequence() {
  const { listen, abort } = createListenerScope();
/* -------------------------------------------------------------------------- */
/* The opening: reveal the real Three.js cartridge, then send it into space.  */
/* -------------------------------------------------------------------------- */
const intro = $('#intro');
const introCopy = $('#intro-copy');
const diskWrap = $('#disk-canvas-wrap');
const spaceWorld = $('#space-world');
const asteroidField = $('#asteroid-field');
const introState = $('#intro-state');
const introProgress = $('#intro-progress span');
const mainContent = $('#main-content');
const workSection = $('#work');

let diskScene = null;
let sequenceState = 'opening';
let idleTimer = 0;
let revealTimeline = null;
let launchTimeline = null;
let lastRevealAt = 0;
let wheelGate = 0;
let activeAsteroids = [];

const asteroidLayout = [
  { left: '8%', top: '19%', size: 98, rotate: -12, depth: 1 },
  { left: '23%', top: '67%', size: 70, rotate: 9, depth: 2 },
  { left: '36%', top: '11%', size: 68, rotate: -6, depth: 3 },
  { left: '75%', top: '18%', size: 104, rotate: 8, depth: 2 },
  { left: '87%', top: '66%', size: 84, rotate: -11, depth: 1 },
  { left: '59%', top: '77%', size: 72, rotate: 7, depth: 3 },
  { left: '47%', top: '28%', size: 58, rotate: -15, depth: 2 },
  { left: '13%', top: '47%', size: 64, rotate: 5, depth: 1 },
  { left: '93%', top: '42%', size: 56, rotate: 13, depth: 3 },
  { left: '66%', top: '49%', size: 62, rotate: -5, depth: 2 },
];

function buildAsteroids() {
  if (!asteroidField || !stories.length) return;
  asteroidLayout.forEach((item, index) => {
    const asteroid = document.createElement('div');
    asteroid.className = 'asteroid';
    asteroid.innerHTML = `<img src="${stories[index % stories.length].image}" alt="" />`;
    asteroid.style.left = item.left;
    asteroid.style.top = item.top;
    asteroid.style.width = `${item.size}px`;
    asteroid.dataset.depth = String(item.depth);
    asteroid.style.transform = `rotate(${item.rotate}deg) translateZ(${item.depth * 55}px)`;
    asteroidField.append(asteroid);
    activeAsteroids.push(asteroid);
  });
}

function clearIdleTimer() {
  window.clearTimeout(idleTimer);
  idleTimer = 0;
  gsap.to(introProgress, { width: '0%', duration: .18, overwrite: true });
}

function armIdleLaunch() {
  clearIdleTimer();
  if (sequenceState !== 'drive') return;
  if (reducedMotion) {
    idleTimer = window.setTimeout(launchDrive, 900);
    gsap.to(introProgress, { width: '100%', duration: .9, ease: 'none' });
  } else {
    idleTimer = window.setTimeout(launchDrive, 5000);
    gsap.to(introProgress, { width: '100%', duration: 5, ease: 'none' });
  }
}

function revealDrive() {
  if (sequenceState !== 'opening') return;
  sequenceState = 'revealing';
  lastRevealAt = performance.now();
  wheelGate = lastRevealAt + 850;
  introState.textContent = 'DISC / RISING';
  $('#raise-disc')?.setAttribute('aria-label', 'The Silver Disc is rising');

  if (!diskScene && !diskWrap.dataset.webglUnavailable) {
    try {
      diskScene = createDiskScene(diskWrap, {
        onDragStart: clearIdleTimer,
        onDragEnd: () => armIdleLaunch(),
      });
      diskScene.model.position.set(0, -2.55, 0);
    } catch (error) {
      console.error('The interactive cartridge could not start; showing the supplied render instead.', error);
      diskWrap.dataset.webglUnavailable = 'true';
      $('#disk-fallback')?.classList.add('is-visible');
    }
  }

  diskWrap.classList.add('is-interactive');
  diskScene?.setInteractive(false);
  diskScene?.setShutterOpen(false);
  gsap.set(diskWrap, { autoAlpha: 1, xPercent: -50, yPercent: 105, scale: .86, rotation: -2 });
  gsap.set(introCopy, { y: 0, autoAlpha: 1 });

  revealTimeline = gsap.timeline({
    onComplete: () => {
      sequenceState = 'drive';
      introState.textContent = 'SCROLL AGAIN OR LET IT GO';
      diskScene?.setInteractive(true);
      armIdleLaunch();
    },
  });
  revealTimeline.to(introCopy, { y: -28, autoAlpha: 0, duration: .62, ease: 'power2.inOut' }, 0);
  revealTimeline.to(diskWrap, { yPercent: -50, scale: 1, rotation: 0, duration: reducedMotion ? .55 : 1.42, ease: 'expo.out' }, .04);
  if (diskScene?.model?.position) {
    revealTimeline.to(diskScene.model.position, {
      y: 0,
      duration: reducedMotion ? .55 : 1.42,
      ease: 'expo.out',
    }, .04);
  } else {
    // WebGL can be unavailable on some browsers or devices. The supplied
    // render still gets the same entrance motion instead of crashing the
    // sequence after the opening copy fades away.
    const fallback = $('#disk-fallback');
    if (fallback) {
      gsap.to(fallback, {
        rotation: 0,
        scale: 1.04,
        duration: reducedMotion ? .55 : 1.42,
        ease: 'expo.out',
      });
    }
  }
  revealTimeline.fromTo('.intro-grid', { autoAlpha: .08 }, { autoAlpha: .28, duration: 1.2 }, .1);
}

function finishIntro() {
  if (sequenceState === 'complete') return;
  sequenceState = 'complete';
  diskScene?.dispose();
  diskScene = null;
  gsap.set(diskWrap, { autoAlpha: 0, pointerEvents: 'none' });
  gsap.to(intro, {
    autoAlpha: 0,
    duration: .55,
    ease: 'power2.inOut',
    onComplete: () => {
      gsap.set(intro, { autoAlpha: 0, pointerEvents: 'none' });
      document.body.classList.remove('intro-locked');
      window.scrollTo({ top: 0, behavior: 'instant' });
      mainContent.setAttribute('aria-hidden', 'false');
    },
  });
}

function launchDrive() {
  if (sequenceState !== 'drive') return;
  clearIdleTimer();
  sequenceState = 'launching';
  introState.textContent = 'ACCELERATING';
  diskScene?.setInteractive(false);
  diskScene?.setShutterOpen(true);

  const width = window.innerWidth;
  const height = window.innerHeight;
  const flight = gsap.timeline({ onComplete: finishIntro });
  launchTimeline = flight;

  flight.to(spaceWorld, { autoAlpha: 1, duration: .24 }, 0);
  flight.to('.space-stars', { scale: 2.8, autoAlpha: 1, duration: 1.9, ease: 'power3.in' }, .02);
  flight.to('#space-streaks', { autoAlpha: .88, scale: 2.8, rotation: 18, duration: 1.75, ease: 'power3.in' }, .02);
  flight.to('#flight-caption', { autoAlpha: 1, duration: .22 }, .35);
  flight.to('#flight-caption', { autoAlpha: 0, duration: .25 }, 1.3);
  flight.to(introCopy, { y: -50, autoAlpha: 0, duration: .32 }, 0);
  flight.to(diskWrap, { scale: .06, autoAlpha: 0, rotation: 16, duration: 1.85, ease: 'power4.in' }, .04);
  if (diskScene) {
    flight.to(diskScene.model.position, {
      z: -158,
      x: 3.2,
      y: .9,
      duration: 1.85,
      ease: 'power4.in',
    }, .04);
    flight.to(diskScene.model.rotation, {
      x: diskScene.model.rotation.x + Math.PI * 2.2,
      y: diskScene.model.rotation.y + Math.PI * 5.4,
      z: diskScene.model.rotation.z + Math.PI * 2.8,
      duration: 1.85,
      ease: 'power4.in',
    }, .04);
  }

  activeAsteroids.forEach((asteroid, index) => {
    const rectX = (parseFloat(asteroid.style.left) / 100 - .5) * width;
    const rectY = (parseFloat(asteroid.style.top) / 100 - .5) * height;
    const startAt = .03 + index * .045;
    const drift = index % 2 ? -1 : 1;
    gsap.set(asteroid, { x: 0, y: 0, scale: .25, autoAlpha: 0, rotation: drift * 10 });
    flight.fromTo(asteroid, { autoAlpha: 0, scale: .25, x: 0, y: 0 }, {
      autoAlpha: 1, scale: .86, duration: .24, ease: 'power1.out',
    }, startAt);
    flight.to(asteroid, {
      x: rectX * 2.05 + drift * 160,
      y: rectY * 2.05 + (index % 3 === 0 ? -110 : 110),
      scale: .08,
      autoAlpha: 0,
      rotation: drift * 85,
      duration: 1.35 + (index % 3) * .12,
      ease: 'power3.in',
    }, startAt + .18);
  });

  flight.to(introState, { autoAlpha: 0, duration: .2 }, 1.3);
  flight.to(introProgress, { width: '100%', duration: 1.4, ease: 'power2.in' }, .12);
}

function skipIntro() {
  if (sequenceState === 'complete') return;
  clearIdleTimer();
  revealTimeline?.kill();
  launchTimeline?.kill();
  sequenceState = 'complete';
  diskScene?.dispose();
  diskScene = null;
  document.body.classList.remove('intro-locked');
  gsap.set(intro, { autoAlpha: 0, pointerEvents: 'none' });
  window.scrollTo({ top: 0, behavior: 'instant' });
}

function onDownIntent() {
  if (sequenceState === 'opening') revealDrive();
  else if (sequenceState === 'drive' && performance.now() > wheelGate) launchDrive();
}

listen($('#raise-disc'), 'click', onDownIntent);
listen($('#skip-intro'), 'click', skipIntro);
buildAsteroids();

listen(window, 'wheel', (event) => {
  if (sequenceState === 'complete') return;
  if (event.deltaY > 5) {
    event.preventDefault();
    onDownIntent();
  } else if (event.deltaY < -5 && sequenceState === 'drive') {
    event.preventDefault();
    clearIdleTimer();
    armIdleLaunch();
  }
}, { passive: false });

let touchStartY = 0;
listen(window, 'touchstart', (event) => {
  touchStartY = event.touches[0]?.clientY ?? 0;
}, { passive: true });
listen(window, 'touchmove', (event) => {
  if (sequenceState === 'complete') return;
  const currentY = event.touches[0]?.clientY ?? touchStartY;
  if (touchStartY - currentY > 12) {
    event.preventDefault();
    touchStartY = currentY;
    onDownIntent();
  } else if (currentY - touchStartY > 12 && sequenceState === 'drive') {
    event.preventDefault();
    clearIdleTimer();
    armIdleLaunch();
  }
}, { passive: false });

listen(window, 'keydown', (event) => {
  if (sequenceState === 'complete') return;
  if (['ArrowDown', 'PageDown', ' ', 'Enter'].includes(event.key)) {
    event.preventDefault();
    onDownIntent();
  }
});

listen(window, 'resize', () => diskScene?.resize());


  return () => {
    abort();
window.clearTimeout(idleTimer);
    revealTimeline?.kill();
    launchTimeline?.kill();
    diskScene?.dispose();
    activeAsteroids.forEach((asteroid) => asteroid.remove());
    document.body.classList.remove('intro-locked');
  };
}

export function initStoryCarousel() {
  const { listen, abort } = createListenerScope();
  let isActive = true;
  let cylinderFrame = 0;
/* -------------------------------------------------------------------------- */
/* Story cylinder: the image is curved from twenty independently rotated strips. */
/* -------------------------------------------------------------------------- */
const stage = $('#story-stage');
const pivot = $('#story-pivot');
const storyCounter = $('#story-counter');
const backdrop = $('#expanded-backdrop');
const expandedCard = $('#expanded-card');
const expandedVisual = $('.expanded-visual', expandedCard);
const expandedImage = $('#expanded-image');
const expandedContent = $('.expanded-content', expandedCard);
const closeExpanded = $('#close-expanded');

const SLICES_PER_CARD = 20;
const storyCards = [];
const storyCount = stories.length;
const SLOT_ANGLE = storyCount ? 360 / storyCount : 0;
let radius = 600;
let cardWidth = 460;
let cardHeight = 280;
let cardArcAngle = 42;
let currentAngle = 0;
let targetAngle = 0;
let isDragging = false;
let dragDistance = 0;
let dragStartX = 0;
let dragStartAngle = 0;
let pressedCardIndex = null;
let hoveredCardIndex = null;
let isModalOpen = false;
let currentModalIndex = null;
let sourceCardGroup = null;
let sourceRects = [];
let flightStrips = [];
let flightLayer = null;
let modalAnimation = null;
let isClosingModal = false;
let lastFocusedCard = null;

const normalizeAngle = (degrees) => ((((degrees + 180) % 360) + 360) % 360) - 180;
const make = (tag, className, text) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
};

function buildStoryCards() {
  stories.forEach((story, index) => {
    const group = make('div', 'card-group');
    group.dataset.cardIndex = String(index);
    const strips = [];
    for (let sliceIndex = 0; sliceIndex < SLICES_PER_CARD; sliceIndex += 1) {
      const strip = make('div', 'card-strip');
      if (sliceIndex === 0) strip.classList.add('is-first');
      if (sliceIndex === SLICES_PER_CARD - 1) strip.classList.add('is-last');
      const inner = make('div', 'card-strip-inner');
      inner.style.backgroundImage = `url("${story.image}")`;
      const shade = make('div', 'strip-shade');
      strip.append(inner, shade);
      group.append(strip);
      strips.push({ strip, inner, shade, sliceIndex });
    }

    const overlay = make('div', 'card-overlay-center');
    overlay.dataset.cardIndex = String(index);
    overlay.setAttribute('role', 'button');
    overlay.setAttribute('tabindex', '0');
    overlay.setAttribute('aria-label', `Open ${story.title}`);
    const badge = make('span', 'card-badge', story.category);
    const caption = make('div', 'card-caption');
    caption.append(make('h3', 'card-title', story.title), make('span', 'card-tags', story.oneLiner || story.tags));
    overlay.append(badge, caption);
    group.append(overlay);
    pivot.append(group);
    storyCards.push({ group, strips, overlay, cardIndex: index, story });
  });
  updateStoryGeometry();
  renderCylinder();
}

function updateStoryGeometry() {
  if (!storyCards.length) return;
  const width = stage.clientWidth || window.innerWidth;
  const height = stage.clientHeight || window.innerHeight;
  radius = clamp(width * .43, 340, 630);
  cardArcAngle = Math.min(SLOT_ANGLE * .82, 42);
  const arcRadians = cardArcAngle * Math.PI / 180;
  cardWidth = radius * arcRadians;
  if (width < 760) cardWidth = Math.min(cardWidth, width * .76);
  cardHeight = Math.min(cardWidth * .62, height * .47);
  const sliceArc = (cardWidth / radius) / SLICES_PER_CARD;
  const sliceWidth = radius * sliceArc + .9;

  storyCards.forEach(({ strips, overlay }) => {
    strips.forEach(({ strip, inner, sliceIndex }) => {
      strip.style.width = `${sliceWidth}px`;
      strip.style.height = `${cardHeight}px`;
      strip.style.marginLeft = `${-sliceWidth / 2}px`;
      strip.style.marginTop = `${-cardHeight / 2}px`;
      inner.style.width = `${cardWidth}px`;
      inner.style.left = `${-sliceIndex * (cardWidth / SLICES_PER_CARD)}px`;
    });
    overlay.style.width = `${cardWidth}px`;
    overlay.style.height = `${cardHeight}px`;
    overlay.style.marginLeft = `${-cardWidth / 2}px`;
    overlay.style.marginTop = `${-cardHeight / 2}px`;
  });
}

function renderCylinder() {
  if (!isActive || !storyCards.length || isModalOpen) return;
  currentAngle = lerp(currentAngle, targetAngle, isDragging ? .2 : .085);
  pivot.style.transform = `translateZ(${-radius * .88}px)`;
  const activeIndex = mod(Math.round(currentAngle / SLOT_ANGLE), storyCount);
  storyCounter.innerHTML = `${String(activeIndex + 1).padStart(2, '0')} <i>/</i> ${String(storyCount).padStart(2, '0')}`;
  const sliceStep = cardArcAngle / SLICES_PER_CARD;

  storyCards.forEach(({ group, strips, overlay, cardIndex }) => {
    const centerAngle = normalizeAngle(cardIndex * SLOT_ANGLE - currentAngle);
    if (Math.abs(centerAngle) > 110) {
      group.style.display = 'none';
      return;
    }
    group.style.display = 'block';
    const activeHover = hoveredCardIndex === cardIndex && !isDragging;
    const radialOffset = activeHover ? radius + 25 : radius;
    overlay.style.transform = `rotateY(${centerAngle}deg) translateZ(${radialOffset + 1}px)`;
    overlay.style.opacity = String(Math.max(0, 1 - Math.pow(Math.abs(centerAngle) / 100, 2.2)));

    strips.forEach(({ strip, shade, sliceIndex }) => {
      const offset = (sliceIndex - (SLICES_PER_CARD - 1) / 2) * sliceStep;
      const angle = centerAngle + offset;
      const abs = Math.abs(angle);
      if (abs > 93) {
        strip.style.visibility = 'hidden';
      } else {
        strip.style.visibility = 'visible';
        strip.style.transform = `rotateY(${angle}deg) translateZ(${radialOffset}px)`;
        shade.style.opacity = String(Math.pow(Math.min(1, abs / 90), 1.65) * .72);
      }
    });
  });
  cylinderFrame = requestAnimationFrame(renderCylinder);
}

function stepStory(direction) {
  if (isModalOpen || !storyCards.length) return;
  const activeSlot = Math.round(targetAngle / SLOT_ANGLE);
  targetAngle = (activeSlot + direction) * SLOT_ANGLE;
}

function fillStoryModal(story) {
  $('#expanded-badge').textContent = story.badge || 'FIELD NOTE';
  $('#expanded-title').textContent = story.title || '';
  $('#expanded-summary').textContent = story.summary || '';
  $('#expanded-challenge').textContent = story.challenge || '';
  $('#expanded-work').textContent = story.work || '';
  $('#expanded-impact').textContent = story.impact || '';
  $('#expanded-tags').textContent = story.tags || '';
  expandedImage.src = story.image || '';
  expandedImage.alt = story.imageAlt || story.title || '';
  const note = $('#scenario-note');
  note.textContent = story.note || '';
  note.hidden = !story.note;
}

function createFlightStrips(source) {
  flightLayer?.remove();
  flightLayer = make('div', 'flight-layer');
  flightLayer.setAttribute('aria-hidden', 'true');
  document.body.append(flightLayer);
  const clones = [];
  source.strips.forEach(({ inner, sliceIndex, strip }) => {
    const rect = strip.getBoundingClientRect();
    const clone = make('div', 'flight-strip');
    clone.style.left = `${rect.left}px`;
    clone.style.top = `${rect.top}px`;
    clone.style.width = `${rect.width}px`;
    clone.style.height = `${rect.height}px`;
    clone.style.backgroundImage = inner.style.backgroundImage;
    clone.style.backgroundSize = `${cardWidth}px ${cardHeight}px`;
    clone.style.backgroundPosition = `${-sliceIndex * (cardWidth / SLICES_PER_CARD)}px 0px`;
    flightLayer.append(clone);
    clones.push(clone);
  });
  return clones;
}

function destinationStripRects() {
  const rect = expandedVisual.getBoundingClientRect();
  const sliceWidth = rect.width / SLICES_PER_CARD;
  return Array.from({ length: SLICES_PER_CARD }, (_, index) => ({
    left: rect.left + index * sliceWidth,
    top: rect.top,
    width: sliceWidth + .6,
    height: rect.height,
  }));
}

function openStoryAt(index) {
  if (isModalOpen || !storyCards[index]) return;
  targetAngle = index * SLOT_ANGLE;
  const align = () => {
    if (!isActive) return;
    if (Math.abs(normalizeAngle(index * SLOT_ANGLE - currentAngle)) > .35) {
      requestAnimationFrame(align);
      return;
    }
    openStoryModal(index);
  };
  requestAnimationFrame(align);
}

function openStoryModal(index) {
  const source = storyCards[index];
  if (!source) return;
  isModalOpen = true;
  currentModalIndex = index;
  sourceCardGroup = source.group;
  lastFocusedCard = source.overlay;
  sourceRects = source.strips.map(({ strip }) => {
    const rect = strip.getBoundingClientRect();
    return { left: rect.left, top: rect.top, width: rect.width, height: rect.height };
  });
  fillStoryModal(source.story);
  backdrop.classList.add('is-open');
  backdrop.setAttribute('aria-hidden', 'false');
  document.body.classList.add('modal-open');
  gsap.set(backdrop, { autoAlpha: 0 });
  gsap.set(expandedImage, { autoAlpha: 0 });
  gsap.set(expandedContent, { autoAlpha: 0, y: 15 });
  sourceCardGroup.style.visibility = 'hidden';
  isClosingModal = false;
  flightLayer?.remove();
  flightLayer = null;
  flightStrips = [];

  flightStrips = createFlightStrips(source);
  const destinations = destinationStripRects();
  gsap.to(backdrop, { autoAlpha: 1, duration: .26, ease: 'power1.out' });
  modalAnimation = gsap.to(flightStrips, {
    left: (i) => destinations[i].left,
    top: (i) => destinations[i].top,
    width: (i) => destinations[i].width,
    height: (i) => destinations[i].height,
    backgroundSize: () => `${expandedVisual.clientWidth}px ${expandedVisual.clientHeight}px`,
    backgroundPosition: (i) => `${-i * (expandedVisual.clientWidth / SLICES_PER_CARD)}px 0px`,
    duration: .82,
    stagger: .005,
    ease: 'power3.inOut',
    onComplete: () => {
      // Keep the same strips parked over the modal image. Closing reuses them,
      // so there is only ever one set of transition elements to clean up.
      gsap.set(flightLayer, { autoAlpha: 0 });
      modalAnimation = null;
      gsap.to(expandedImage, { autoAlpha: 1, duration: .16 });
      gsap.to(expandedContent, { autoAlpha: 1, y: 0, duration: .42, ease: 'power2.out' });
      closeExpanded.focus({ preventScroll: true });
    },
  });
}

function createModalFlightStrips() {
  if (!flightLayer) {
    flightLayer = make('div', 'flight-layer');
    flightLayer.setAttribute('aria-hidden', 'true');
    document.body.append(flightLayer);
  }
  const rect = expandedVisual.getBoundingClientRect();
  const story = stories[currentModalIndex];
  const sliceWidth = rect.width / SLICES_PER_CARD;
  const clones = [];
  for (let index = 0; index < SLICES_PER_CARD; index += 1) {
    const clone = make('div', 'flight-strip');
    clone.style.left = `${rect.left + index * sliceWidth}px`;
    clone.style.top = `${rect.top}px`;
    clone.style.width = `${sliceWidth + .6}px`;
    clone.style.height = `${rect.height}px`;
    clone.style.backgroundImage = `url("${story.image}")`;
    clone.style.backgroundSize = `${rect.width}px ${rect.height}px`;
    clone.style.backgroundPosition = `${-index * sliceWidth}px 0px`;
    flightLayer.append(clone);
    clones.push(clone);
  }
  return clones;
}

function closeStoryModal() {
  if (!isModalOpen || isClosingModal || !sourceCardGroup || !sourceRects.length) return;
  isClosingModal = true;

  // Interrupt an opening or previous tween, but keep its exact current strip
  // positions. The same strip set now travels back to the original card.
  modalAnimation?.kill();
  gsap.killTweensOf(backdrop);
  gsap.killTweensOf(expandedImage);
  gsap.killTweensOf(expandedContent);

  if (!flightStrips.length) {
    flightStrips = createModalFlightStrips();
  }
  gsap.set(flightLayer, { autoAlpha: 1 });
  gsap.to(expandedContent, { autoAlpha: 0, y: 12, duration: .18, overwrite: 'auto' });
  gsap.to(expandedImage, { autoAlpha: 0, duration: .18, overwrite: 'auto' });
  gsap.to(backdrop, { autoAlpha: 0, duration: .68, ease: 'power1.inOut', overwrite: 'auto' });

  modalAnimation = gsap.to(flightStrips, {
    left: (index) => sourceRects[index].left,
    top: (index) => sourceRects[index].top,
    width: (index) => sourceRects[index].width,
    height: (index) => sourceRects[index].height,
    backgroundSize: `${cardWidth}px ${cardHeight}px`,
    backgroundPosition: (index) => `${-index * (cardWidth / SLICES_PER_CARD)}px 0px`,
    duration: .68,
    stagger: .004,
    ease: 'power3.inOut',
    overwrite: true,
    onComplete: () => {
      // Removing the parent guarantees no detached slices survive the modal.
      flightLayer?.remove();
      flightLayer = null;
      flightStrips = [];
      sourceCardGroup.style.visibility = 'visible';
      backdrop.classList.remove('is-open');
      backdrop.setAttribute('aria-hidden', 'true');
      document.body.classList.remove('modal-open');
      gsap.set(backdrop, { clearProps: 'all' });
      gsap.set(expandedImage, { clearProps: 'all' });
      gsap.set(expandedContent, { clearProps: 'all' });
      sourceCardGroup = null;
      sourceRects = [];
      currentModalIndex = null;
      isModalOpen = false;
      isClosingModal = false;
      modalAnimation = null;
      lastFocusedCard?.focus({ preventScroll: true });
      renderCylinder();
    },
  });
}

$('#story-prev').addEventListener('click', () => stepStory(-1));
$('#story-next').addEventListener('click', () => stepStory(1));
listen(closeExpanded, 'click', closeStoryModal);
listen(backdrop, 'click', (event) => {
  if (event.target === backdrop) closeStoryModal();
});

listen(stage, 'wheel', (event) => {
  if (isModalOpen || !storyCards.length) return;
  event.preventDefault();
  const delta = Math.abs(event.deltaY) > Math.abs(event.deltaX) ? event.deltaY : event.deltaX;
  targetAngle += delta * .045;
}, { passive: false });

listen(stage, 'pointerdown', (event) => {
  if (isModalOpen || event.target.closest('.carousel-button')) return;
  isDragging = true;
  dragDistance = 0;
  hoveredCardIndex = null;
  pressedCardIndex = Number(event.target.closest('[data-card-index]')?.dataset.cardIndex ?? NaN);
  if (!Number.isFinite(pressedCardIndex)) pressedCardIndex = null;
  stage.classList.add('is-dragging');
  dragStartX = event.clientX;
  dragStartAngle = targetAngle;
  stage.setPointerCapture?.(event.pointerId);
});

listen(stage, 'pointermove', (event) => {
  if (isModalOpen) return;
  if (isDragging) {
    const dx = event.clientX - dragStartX;
    dragDistance = Math.abs(dx);
    targetAngle = dragStartAngle - (dx / window.innerWidth) * 135;
    return;
  }
  const card = event.target.closest('[data-card-index]');
  hoveredCardIndex = card ? Number(card.dataset.cardIndex) : null;
});

listen(stage, 'pointerleave', () => {
  if (!isDragging) hoveredCardIndex = null;
});

function finishPointer() {
  if (!isDragging) return;
  const shouldOpen = dragDistance < 7 && pressedCardIndex !== null;
  const selected = pressedCardIndex;
  isDragging = false;
  stage.classList.remove('is-dragging');
  pressedCardIndex = null;
  dragDistance = 0;
  if (shouldOpen) openStoryAt(selected);
}
listen(stage, 'pointerup', finishPointer);
listen(stage, 'pointercancel', finishPointer);
listen(stage, 'keydown', (event) => {
  if (event.key === 'Enter' || event.key === ' ') {
    const card = event.target.closest('[data-card-index]');
    if (card) { event.preventDefault(); openStoryAt(Number(card.dataset.cardIndex)); }
  }
  if (event.key === 'ArrowRight') { event.preventDefault(); stepStory(1); }
  if (event.key === 'ArrowLeft') { event.preventDefault(); stepStory(-1); }
});
listen(window, 'keydown', (event) => {
  if (event.key === 'Escape' && isModalOpen) closeStoryModal();
});

buildStoryCards();
listen(window, 'resize', () => {
  if (!isModalOpen) updateStoryGeometry();
});


  return () => {
    abort();
isActive = false;
    cancelAnimationFrame(cylinderFrame);
    modalAnimation?.kill();
    flightLayer?.remove();
    flightLayer = null;
    flightStrips = [];
    if (sourceCardGroup) sourceCardGroup.style.visibility = 'visible';
    document.body.classList.remove('modal-open');
    pivot?.replaceChildren();
    gsap.killTweensOf([backdrop, expandedImage, expandedContent]);
  };
}

export function initServiceExplorer() {
  const { listen, abort } = createListenerScope();
/* -------------------------------------------------------------------------- */
/* Service explorer: all three pillars can be revisited in either direction.  */
/* -------------------------------------------------------------------------- */
const pillarData = {
  revenue: {
    kicker: 'PILLAR A / THE REVENUE ENGINE',
    title: 'Revenue &<br /><em>sales systems.</em>',
    description: 'Make every enquiry easier to capture, every next step easier to follow and the whole sales picture easier to see.',
    outcome: 'Clear ownership. Timely follow-up. A pipeline you can actually see.',
    art: 'FOLLOW THE FLOW',
    items: [
      ['Lead capture & CRM setup', 'Bring enquiries from forms, calls and supported messaging tools into one clean intake process. Configure contacts, pipelines, deal stages, ownership and reminders.'],
      ['Sales & follow-up automation', 'Build practical sequences for missed-call recovery, timely follow-ups, quotation workflows and dormant-client rebooking. Keep a person in control of important conversations.'],
      ['Sales visibility & reporting', 'Create dashboards that show lead sources, response time, pipeline movement, sales activity and conversions without turning reporting into another admin job.'],
    ],
  },
  operations: {
    kicker: 'PILLAR B / THE OPERATING ENGINE',
    title: 'Operations &<br /><em>AI automation.</em>',
    description: 'Remove avoidable repetition from the everyday work. Connect the tools you already use, then automate the hand-offs that keep slowing people down.',
    outcome: 'Less duplicate work. Cleaner hand-offs. More dependable routines.',
    art: 'MAKE THE FLOW WORK',
    items: [
      ['Business process automation', 'Automate repetitive administration, approvals, data entry, status updates and hand-offs. Start with the process, then choose an appropriate tool.'],
      ['Tool and system integrations', 'Connect forms, spreadsheets, CRM, communication tools and other business applications where supported. Use self-hosted or lower-cost workflow stacks when they make sense.'],
      ['Practical AI workflows', 'Introduce internal knowledge assistants and routine inquiry handling where they help. Keep human oversight for decisions, exceptions and customer-sensitive work.'],
      ['Operational audits, SOPs & training', 'Map bottlenecks, redesign workflows, document standard operating procedures and train the team to use the system confidently.'],
    ],
  },
  meancore: {
    kicker: 'PILLAR C / THE EXTERNAL EXPERIENCE',
    title: 'Brand & digital<br /><em>experience.</em>',
    description: 'Meancore by Silver Disc shapes how a business is understood and experienced, then connects the digital front door to the systems behind it.',
    outcome: 'A clearer point of view. A consistent identity. A useful digital experience.',
    art: 'MAKE IT MEAN SOMETHING',
    items: [
      ['Brand strategy & identity', 'Research, positioning, naming, visual identity systems, verbal identity, messaging and creative direction.'],
      ['Creative & communication design', 'Graphic design, art direction, marketing collateral, packaging, editorial design and brand storytelling.'],
      ['Advertising & marketing', 'Campaign strategy, audience research, copywriting, social content and digital advertising.'],
      ['Commercial media production', 'Product and corporate photography, brand films, promotional videos, interviews and testimonials.'],
      ['Motion, animation & visual effects', 'Motion graphics, 3D animation, visual effects, product visualisation and animated brand identities.'],
      ['Websites & digital experiences', 'Conversion-focused websites, UI/UX, landing pages, interactive experiences and e-commerce interfaces. Forms and lead capture can connect directly into Silver Disc CRM and workflows.'],
    ],
  },
};

const pillarTabs = $$('.pillar-tab');
const pillarKicker = $('#pillar-kicker');
const pillarTitle = $('#pillar-title');
const pillarDescription = $('#pillar-description');
const pillarOutcome = $('#pillar-outcome');
const deliverablesList = $('#deliverables-list');
const pillarArtNumber = $('#pillar-art-number');
const pillarArtCaption = $('#pillar-art-caption');

function renderPillar(key) {
  const data = pillarData[key];
  if (!data) return;
  pillarTabs.forEach((tab) => {
    const active = tab.dataset.pillar === key;
    tab.classList.toggle('is-active', active);
    tab.setAttribute('aria-selected', String(active));
    tab.tabIndex = active ? 0 : -1;
  });
  pillarKicker.textContent = data.kicker;
  pillarTitle.innerHTML = data.title;
  pillarDescription.textContent = data.description;
  pillarOutcome.lastElementChild.textContent = data.outcome;
  const number = key === 'revenue' ? '01' : key === 'operations' ? '02' : '03';
  pillarArtNumber.textContent = number;
  pillarArtCaption.textContent = data.art;
  deliverablesList.replaceChildren();
  data.items.forEach(([title, description], index) => {
    const details = make('details', 'deliverable');
    if (index === 0) details.open = true;
    const summary = make('summary', '', title);
    const body = make('p', '', description);
    const itemIndex = make('span', 'deliverable-index', String(index + 1).padStart(2, '0'));
    summary.prepend(itemIndex);
    details.append(summary, body);
    deliverablesList.append(details);
  });
  gsap.fromTo('.pillar-panel-intro > *, .deliverable', { y: 10, autoAlpha: .35 }, { y: 0, autoAlpha: 1, duration: .42, stagger: .035, ease: 'power2.out', overwrite: true });
  gsap.fromTo('.art-rings', { rotation: -38, scale: .88 }, { rotation: 0, scale: 1, duration: .65, ease: 'power3.out', overwrite: true });
}

pillarTabs.forEach((tab, index) => {
  listen(tab, 'click', () => renderPillar(tab.dataset.pillar));
  listen(tab, 'keydown', (event) => {
    if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    const next = mod(index + (event.key === 'ArrowRight' ? 1 : -1), pillarTabs.length);
    pillarTabs[next].focus();
    renderPillar(pillarTabs[next].dataset.pillar);
  });
});
renderPillar('revenue');


  return () => {
    abort();
gsap.killTweensOf(['.pillar-panel-intro > *', '.deliverable', '.art-rings']);
  };
}

export function initTransformationDemo() {
  const { listen, abort } = createListenerScope();
/* -------------------------------------------------------------------------- */
/* A knowingly awful website, repaired by a swarm of very particular cursors. */
/* -------------------------------------------------------------------------- */
const demoDesktop = $('#demo-desktop');
const demoMobile = $('#demo-mobile');
const insertButton = $('#insert-disc');
const replayButton = $('#replay-demo');
const swarm = $('#cursor-swarm');
const transformStatus = $('#transformation-status');
const cursorMarkup = `<svg viewBox="0 0 24 30" aria-hidden="true"><path d="M2 1.5 21.5 17l-8.4 1.2-4.4 8.1L2 1.5Z" fill="currentColor" stroke="#000" stroke-width="1.25" stroke-linejoin="round"/></svg>`;
let demoTransformed = false;
let demoTimeline = null;
let swarmCursors = [];

function setDemoCopy(refined) {
  const targets = [demoDesktop, demoMobile];
  targets.forEach((demo, index) => {
    const heading = demo.querySelector('h3');
    const description = demo.querySelector('.demo-description');
    const kicker = demo.querySelector('.demo-kicker');
    if (refined) {
      heading.innerHTML = 'Make the next step <b>obvious.</b>';
      description.textContent = 'A clearer way to bring enquiries in, keep work moving and give your team room to do what matters.';
      kicker.textContent = index === 0 ? 'CONNECTED BUSINESS SYSTEMS' : 'LESS MANUAL WORK';
      const stats = demo.querySelectorAll('.demo-stats span, .mobile-mini-stats b');
      stats.forEach((item, statIndex) => {
        const copy = ['CLEAR OWNERSHIP', 'FEWER HAND-OFFS', 'BETTER VISIBILITY'];
        item.textContent = index === 0 ? copy[statIndex] : ['CLEAR', 'CONNECTED'][statIndex];
      });
      const cta = demo.querySelector('.demo-cta');
      if (cta) cta.innerHTML = 'SEE HOW IT WORKS <span>↗</span>';
      const pill = demo.querySelector('.demo-pill');
      if (pill) pill.textContent = 'BUILT AROUND YOUR BUSINESS';
      const navButton = demo.querySelector('.demo-nav button');
      if (navButton) navButton.textContent = 'START A CONVERSATION';
    } else {
      heading.innerHTML = 'Unlock the power of your <b>potential.</b>';
      description.textContent = index === 0 ? "Transform your workflow with our revolutionary all-in-one platform designed for tomorrow's leaders." : 'Transform your workflow with our revolutionary platform.';
      kicker.textContent = index === 0 ? 'NEXT-GEN DIGITAL EMPOWERMENT' : 'NEXT-GEN DIGITAL';
      const stats = demo.querySelectorAll('.demo-stats span, .mobile-mini-stats b');
      stats.forEach((item, statIndex) => {
        const copy = ['MORE AMAZING', 'FUTURE READY', 'POSSIBILITIES'];
        item.textContent = index === 0 ? copy[statIndex] : ['500%', '24/7'][statIndex];
      });
      const cta = demo.querySelector('.demo-cta');
      if (cta) cta.innerHTML = index === 0 ? 'START YOUR JOURNEY <span>→</span>' : 'START NOW →';
      const pill = demo.querySelector('.demo-pill');
      if (pill) pill.textContent = 'THE FUTURE IS HERE ✨';
      const navButton = demo.querySelector('.demo-nav button');
      if (navButton) navButton.textContent = 'GET STARTED';
    }
  });
}

function createSwarm() {
  swarm.replaceChildren();
  swarmCursors = [];
  for (let index = 0; index < 22; index += 1) {
    const cursor = make('div', 'swarm-cursor');
    cursor.innerHTML = cursorMarkup;
    swarm.append(cursor);
    swarmCursors.push(cursor);
  }
}

function resetDemo() {
  demoTimeline?.kill();
  demoTransformed = false;
  demoDesktop.classList.remove('demo-refined');
  demoMobile.classList.remove('demo-refined');
  setDemoCopy(false);
  createSwarm();
  gsap.set(swarmCursors, { autoAlpha: 0, x: '50%', y: '50%', scale: .7, rotation: 0 });
  transformStatus.textContent = 'STATUS: THE GRADIENT IS DOING TOO MUCH';
  insertButton.disabled = false;
  insertButton.hidden = false;
  replayButton.hidden = true;
}

function transformDemo() {
  if (demoTransformed) return;
  demoTransformed = true;
  insertButton.disabled = true;
  transformStatus.textContent = 'DEPLOYING A SMALL ARMY OF GOOD TASTE';
  createSwarm();

  const stageRect = $('#device-stage').getBoundingClientRect();
  const laptopRect = $('.laptop-screen-frame').getBoundingClientRect();
  const phoneRect = $('.phone-screen').getBoundingClientRect();
  const targets = swarmCursors.map((_, index) => {
    const usePhone = index % 4 === 0;
    const rect = usePhone ? phoneRect : laptopRect;
    const x = rect.left - stageRect.left + rect.width * (.12 + ((index * 37) % 76) / 100);
    const y = rect.top - stageRect.top + rect.height * (.13 + ((index * 23) % 72) / 100);
    return { x, y };
  });

  demoTimeline = gsap.timeline({
    onComplete: () => {
      swarmCursors.forEach((cursor) => cursor.remove());
      swarmCursors = [];
      transformStatus.textContent = 'THERE. NOW THE PAGE KNOWS WHAT IT IS SAYING.';
      insertButton.hidden = true;
      replayButton.hidden = false;
    },
  });

  swarmCursors.forEach((cursor, index) => {
    const startX = $('#device-stage').clientWidth * (.47 + ((index % 5) - 2) * .015);
    const startY = $('#device-stage').clientHeight * (.45 + ((index % 7) - 3) * .025);
    gsap.set(cursor, { x: startX, y: startY, autoAlpha: 0, scale: .55 + (index % 4) * .1, rotation: (index % 2 ? 7 : -7) });
    demoTimeline.to(cursor, { autoAlpha: .95, duration: .12 }, .03 + index * .018);
    demoTimeline.to(cursor, {
      x: targets[index].x,
      y: targets[index].y,
      duration: .55 + (index % 3) * .12,
      ease: 'power3.inOut',
    }, .08 + index * .025);
    demoTimeline.to(cursor, { scale: .4, duration: .12, yoyo: true, repeat: 1 }, .42 + index * .02);
    demoTimeline.to(cursor, {
      x: targets[index].x + ((index % 2) ? -28 : 28),
      y: targets[index].y + ((index % 3) ? 16 : -16),
      rotation: (index % 2 ? -12 : 12),
      duration: .32,
      ease: 'power2.inOut',
    }, .83 + index * .014);
  });

  demoTimeline.to('#transformation-status', { color: '#fff', duration: .25 }, .35);
  demoTimeline.add(() => {
    transformStatus.textContent = 'RESCUING THE HIERARCHY';
  }, .72);
  demoTimeline.add(() => {
    transformStatus.textContent = 'REWRITING THE NOISE';
    setDemoCopy(true);
    demoDesktop.classList.add('demo-refined');
    demoMobile.classList.add('demo-refined');
  }, 1.18);
  demoTimeline.to([demoDesktop, demoMobile], { scale: 1.005, duration: .2, yoyo: true, repeat: 1, ease: 'power1.inOut' }, 1.4);
  demoTimeline.to(swarmCursors, { autoAlpha: 0, scale: .2, duration: .24, stagger: .012 }, 1.72);
  demoTimeline.to('#transformation-status', { color: '#999', duration: .3 }, 1.75);
}

listen(insertButton, 'click', transformDemo);
listen(replayButton, 'click', resetDemo);
createSwarm();
gsap.set(swarmCursors, { autoAlpha: 0 });


  return () => {
    abort();
demoTimeline?.kill();
    swarmCursors.forEach((cursor) => cursor.remove());
    gsap.killTweensOf([demoDesktop, demoMobile, transformStatus]);
  };
}

export function initContactAndNavigation() {
  const { listen, abort } = createListenerScope();
  const root = document.querySelector('#root');
/* -------------------------------------------------------------------------- */
/* Contact form: native Netlify capture, honeypot + managed reCAPTCHA.         */
/* -------------------------------------------------------------------------- */
const contactForm = $('#contact-form');
const formStatus = $('#form-status');
const submitButton = $('#form-submit');

listen(contactForm, 'submit', async (event) => {
  event.preventDefault();
  if (!contactForm.reportValidity()) return;
  const botField = contactForm.elements.namedItem('bot-field');
  if (botField?.value) {
    formStatus.textContent = 'THANK YOU. YOUR MESSAGE HAS BEEN RECEIVED.';
    contactForm.reset();
    return;
  }

  submitButton.disabled = true;
  formStatus.textContent = 'SENDING YOUR MESSAGE…';
  try {
    const payload = new URLSearchParams(new FormData(contactForm)).toString();
    const response = await fetch('/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: payload,
    });
    if (!response.ok) throw new Error(`Submission failed (${response.status})`);
    contactForm.reset();
    formStatus.textContent = "MESSAGE SENT. WE'LL BE IN TOUCH.";
  } catch (error) {
    console.error(error);
    formStatus.textContent = 'THAT DID NOT GO THROUGH. EMAIL US DIRECTLY INSTEAD.';
  } finally {
    submitButton.disabled = false;
  }
});

/* -------------------------------------------------------------------------- */
/* Small navigation, anchor polish and in-view motion.                         */
/* -------------------------------------------------------------------------- */
const menuToggle = $('.menu-toggle');
const mainNav = $('.main-nav');
listen(menuToggle, 'click', () => {
  const open = menuToggle.getAttribute('aria-expanded') !== 'true';
  menuToggle.setAttribute('aria-expanded', String(open));
  menuToggle.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
  mainNav.classList.toggle('is-open', open);
});
listen(mainNav, 'click', (event) => {
  if (event.target.closest('a')) {
    mainNav.classList.remove('is-open');
    menuToggle.setAttribute('aria-expanded', 'false');
    menuToggle.setAttribute('aria-label', 'Open navigation');
  }
});

if (!reducedMotion) {
  const revealTargets = $$('.section-meta, .work-intro, .services-heading, .approach-heading, .transformation-heading, .contact-layout, .process-step, .package-card');
  revealTargets.forEach((element) => {
    gsap.fromTo(element, { y: 24, autoAlpha: .1 }, {
      y: 0,
      autoAlpha: 1,
      duration: .68,
      ease: 'power2.out',
      scrollTrigger: { trigger: element, start: 'top 88%', once: true },
    });
  });
}
  return () => {
    abort();
ScrollTrigger.getAll().forEach((trigger) => {
      if (trigger.trigger && root?.contains?.(trigger.trigger)) trigger.kill();
    });
    gsap.killTweensOf(root ? [...root.querySelectorAll('*')] : []);
  };
}

