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
  const intro = $('#intro');
  const diskWrap = $('#disk-canvas-wrap');
  const fallback = $('#disk-fallback');
  const heroCopy = $('#intro-copy');
  const heroBottom = $('#hero-bottom');
  const wordCloud = $('#services-word-cloud');
  const spaceExit = $('#space-exit');
  if (!intro || !diskWrap) return undefined;

  let diskScene = null;
  let floatTween = null;
  let cinematic = null;
  let isSeparated = false;
  let cartridgeHidden = false;
  const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
  const reducedMotion = motionPreference.matches;

  try {
    diskScene = createDiskScene(diskWrap);
    diskScene.model.position.set(0, 0, 0);
    diskScene.model.rotation.set(-0.075, 0.12, -0.018);
    diskScene.setInteractive(false);
    diskScene.setSpin(!reducedMotion);
    diskScene.setShutterOpen(false);
    fallback?.classList.remove('is-visible');

    floatTween = gsap.to(diskScene.model.position, {
      y: 0.035,
      duration: 4.8,
      ease: 'sine.inOut',
      yoyo: true,
      repeat: -1,
    });
    if (reducedMotion) floatTween.pause();
  } catch (error) {
    console.error('The Silver Disc 3D scene could not start; showing the supplied render instead.', error);
    diskWrap.dataset.webglUnavailable = 'true';
    fallback?.classList.add('is-visible');
  }

  gsap.set(wordCloud, { autoAlpha: 0 });
  gsap.set(spaceExit, { autoAlpha: 0 });

  if (!reducedMotion) {
    cinematic = gsap.timeline({
      defaults: { ease: 'power2.inOut' },
      scrollTrigger: {
        trigger: intro,
        start: 'top top',
        end: () => `+=${window.innerHeight * 2}`,
        pin: true,
        scrub: 0.42,
        anticipatePin: 1,
        invalidateOnRefresh: true,
        snap: {
          snapTo: 'labelsDirectional',
          duration: { min: 0.14, max: 0.36 },
          delay: 0.04,
          ease: 'power1.inOut',
        },
      },
    });

    cinematic.addLabel('hero', 0);

    // The cartridge shutter slides back, then snaps home with a tiny overshoot.
    if (diskScene) {
      cinematic
        .to(diskScene.shutter.position, { y: 0.37, duration: 0.10, ease: 'power3.in' }, 0.025)
        .to(diskScene.shutter.position, { y: -0.024, duration: 0.075, ease: 'power4.out' }, 0.125)
        .to(diskScene.shutter.position, { y: 0, duration: 0.065, ease: 'back.out(2.2)' }, 0.20)
        .to(diskScene.model.rotation, { x: 0, y: 0, z: 0, duration: 0.40, ease: 'power2.out' }, 0.20)
        .to(diskScene.model.position, { x: 0, y: -0.035, z: -0.10, duration: 0.46, ease: 'power2.out' }, 0.20);
    }

    // Let the hero typography clear, then bring in the service vocabulary.
    cinematic
      .to(heroCopy, { autoAlpha: 0, y: -26, duration: 0.20 }, 0.40)
      .to(heroBottom, { autoAlpha: 0, y: 22, duration: 0.18 }, 0.40)
      .to(wordCloud, { autoAlpha: 0.17, duration: 0.28 }, 0.60);

    // The cartridge retreats. Its platter is detached in world space and comes forward alone.
    if (diskScene) {
      cinematic
        .to(diskScene.model.position, { x: -0.22, y: 0.10, z: -4.4, duration: 0.32, ease: 'power3.in' }, 0.66)
        .to(diskScene.model.scale, { x: 0.62, y: 0.62, z: 0.62, duration: 0.32, ease: 'power3.in' }, 0.66)
        .to(diskScene.disc.position, { x: 0, y: 0, z: 0.30, duration: 0.22, ease: 'power2.out' }, 0.78)
        .to(diskScene.disc.scale, { x: 1.24, y: 1.24, z: 1.24, duration: 0.22, ease: 'power2.out' }, 0.78);
    } else {
      cinematic.to(diskWrap, { scale: 1.08, duration: 0.45, ease: 'power2.out' }, 0.66);
    }

    cinematic.addLabel('discOnly', 1);

    // The next scroll launches only the optical disc into a fast starfield exit.
    cinematic
      .to(wordCloud, { autoAlpha: 0, duration: 0.16 }, 1.02)
      .to(spaceExit, { autoAlpha: 1, duration: 0.10 }, 1.02)
      .to('.space-exit-stars', { scale: 2.9, autoAlpha: 0.95, duration: 0.92, ease: 'power3.in' }, 1.02)
      .to('.space-exit-streaks', { scale: 3.2, rotation: 24, autoAlpha: 0.95, duration: 0.92, ease: 'power3.in' }, 1.02);

    if (diskScene) {
      cinematic
        .to(diskScene.disc.position, { x: 4.5, y: 0.8, z: -145, duration: 0.92, ease: 'power4.in' }, 1.02)
        .to(diskScene.disc.rotation, {
          x: diskScene.disc.rotation.x + Math.PI * 8,
          y: diskScene.disc.rotation.y + Math.PI * 16,
          z: diskScene.disc.rotation.z + Math.PI * 24,
          duration: 0.92,
          ease: 'power4.in',
        }, 1.02);
    }
    cinematic.to(diskWrap, { scale: 0.035, autoAlpha: 0, duration: 0.92, ease: 'power4.in' }, 1.02);
    cinematic.to({}, { duration: 0.06 }, 1.94);
    cinematic.addLabel('launch', 2);

    cinematic.eventCallback('onUpdate', () => {
      const time = cinematic?.time() ?? 0;

      if (diskScene) {
        const shutterIsManual = time >= 0.02 && time <= 0.29;
        diskScene.setShutterManual(shutterIsManual);

        const shouldSeparate = time >= 0.78;
        if (shouldSeparate !== isSeparated) {
          diskScene.setDiscSeparated(shouldSeparate);
          isSeparated = shouldSeparate;
        }

        const shouldHideCartridge = time >= 0.99;
        if (shouldHideCartridge !== cartridgeHidden) {
          diskScene.setCartridgeVisible(!shouldHideCartridge);
          cartridgeHidden = shouldHideCartridge;
        }
      }
    });
  }

  const resize = () => diskScene?.resize();
  const resizeObserver = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
  resizeObserver?.observe(diskWrap);
  window.addEventListener('resize', resize, { passive: true });

  const onMotionPreferenceChange = () => {
    diskScene?.setSpin(!motionPreference.matches);
    if (motionPreference.matches) floatTween?.pause();
    else floatTween?.resume();
  };
  motionPreference.addEventListener?.('change', onMotionPreferenceChange);

  return () => {
    resizeObserver?.disconnect();
    window.removeEventListener('resize', resize);
    motionPreference.removeEventListener?.('change', onMotionPreferenceChange);
    cinematic?.scrollTrigger?.kill();
    cinematic?.kill();
    floatTween?.kill();
    diskScene?.dispose();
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

