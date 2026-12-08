import { stories } from './stories.js';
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
  const storyImage = stories.length ? stories[index % stories.length].image : '';
  if (storyImage) asteroid.innerHTML = '<img src="' + storyImage + '" alt="" />';
  else asteroid.innerHTML = '<span aria-hidden="true">SD</span>';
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
/* Curved client-story cylinder. Each card is a set of vertical image strips. */
/* -------------------------------------------------------------------------- */

const stage = $('#story-stage');
const pivot = $('#story-pivot');
const emptyStories = $('#stories-empty');
const counter = $('#story-counter');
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
let cardWidth = 480;
let cardHeight = 270;
let cardArcAngle = 0;
let currentAngle = 0;
let targetAngle = 0;
let isDragging = false;
let dragDistance = 0;
let startX = 0;
let dragStartAngle = 0;
let pressedCardIndex = null;
let hoveredCardIndex = null;
let isModalOpen = false;
let activeAnimation = null;
let activeFlightStrips = [];
let activeSourceGroup = null;
let activeSourceRects = [];
let activeStoryIndex = null;

const lerp = (a, b, t) => a + (b - a) * t;
const normalizeAngle = (degrees) => ((((degrees + 180) % 360) + 360) % 360) - 180;
const make = (tag, className, textValue) => {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (textValue !== undefined) element.textContent = textValue;
  return element;
};

function buildStoryCards() {
  if (!stories.length) {
    emptyStories.hidden = false;
    counter.textContent = '00 / 00';
    return;
  }

  emptyStories.hidden = true;
  stories.forEach((story, cardIndex) => {
    const group = make('div', 'card-group');
    group.dataset.cardIndex = String(cardIndex);
    const strips = [];

    for (let sliceIndex = 0; sliceIndex < SLICES_PER_CARD; sliceIndex += 1) {
      const strip = make('div', 'card-strip');
      if (sliceIndex === 0) strip.classList.add('is-first');
      if (sliceIndex === SLICES_PER_CARD - 1) strip.classList.add('is-last');
      const inner = make('div', 'card-strip-inner');
      if (story.image) inner.style.backgroundImage = 'url("' + story.image + '")';
      const shade = make('div', 'strip-shade');
      strip.append(inner, shade);
      group.append(strip);
      strips.push({ strip, inner, shade, sliceIndex });
    }

    const overlay = make('div', 'card-overlay-center');
    overlay.dataset.cardIndex = String(cardIndex);
    overlay.setAttribute('role', 'button');
    overlay.setAttribute('tabindex', '0');
    overlay.setAttribute('aria-label', 'Open case study: ' + story.title);
    const badge = make('span', 'card-badge', story.badge || 'CLIENT STORY');
    const caption = make('div', 'card-caption');
    caption.append(
      make('h3', 'card-title', story.title),
      make('span', 'card-tags', story.tags || '')
    );
    overlay.append(badge, caption);
    group.append(overlay);
    pivot.append(group);

    storyCards.push({ group, strips, overlay, cardIndex, story });
  });

  updateGeometry();
  renderCylinder();
}

function updateGeometry() {
  if (!storyCards.length) return;

  const viewportWidth = window.innerWidth;
  const viewportHeight = window.innerHeight;
  radius = Math.max(280, Math.min(760, viewportWidth * 0.43));
  cardArcAngle = SLOT_ANGLE * 0.92;
  const arcRadians = (cardArcAngle * Math.PI) / 180;
  cardWidth = radius * arcRadians;
  cardHeight = Math.min(cardWidth * 0.56, viewportHeight * 0.44);
  const sliceArcRadians = arcRadians / SLICES_PER_CARD;
  const sliceWidth = radius * sliceArcRadians + 0.9;

  storyCards.forEach(({ strips, overlay }) => {
    strips.forEach(({ strip, inner, sliceIndex }) => {
      strip.style.width = sliceWidth + 'px';
      strip.style.height = cardHeight + 'px';
      strip.style.marginLeft = (-sliceWidth / 2) + 'px';
      strip.style.marginTop = (-cardHeight / 2) + 'px';
      inner.style.width = cardWidth + 'px';
      inner.style.left = (-sliceIndex * (cardWidth / SLICES_PER_CARD)) + 'px';
    });

    overlay.style.width = cardWidth + 'px';
    overlay.style.height = cardHeight + 'px';
    overlay.style.marginLeft = (-cardWidth / 2) + 'px';
    overlay.style.marginTop = (-cardHeight / 2) + 'px';
  });
}

function renderCylinder() {
  if (!storyCards.length || isModalOpen) return;

  currentAngle = lerp(currentAngle, targetAngle, isDragging ? 0.18 : 0.085);
  pivot.style.transform = 'translateZ(' + (-radius * 0.88) + 'px)';

  const nearestSlot = ((Math.round(currentAngle / SLOT_ANGLE) % storyCount) + storyCount) % storyCount;
  counter.textContent = String(nearestSlot + 1).padStart(2, '0') + ' / ' + String(storyCount).padStart(2, '0');

  const sliceStepDegrees = cardArcAngle / SLICES_PER_CARD;
  storyCards.forEach(({ group, strips, overlay, cardIndex }) => {
    const centerAngle = normalizeAngle(cardIndex * SLOT_ANGLE - currentAngle);
    if (Math.abs(centerAngle) > 108) {
      group.style.display = 'none';
      return;
    }
    group.style.display = 'block';

    const isHovered = hoveredCardIndex === cardIndex && !isDragging;
    const radialOffset = isHovered ? radius + 28 : radius;
    overlay.style.transform = 'rotateY(' + centerAngle + 'deg) translateZ(' + (radialOffset + 1) + 'px)';
    overlay.style.opacity = String(Math.max(0, 1 - Math.pow(Math.abs(centerAngle) / 92, 2.4)));

    strips.forEach(({ strip, shade, sliceIndex }) => {
      const offset = (sliceIndex - (SLICES_PER_CARD - 1) / 2) * sliceStepDegrees;
      const theta = centerAngle + offset;
      const absTheta = Math.abs(theta);
      if (absTheta > 92) {
        strip.style.visibility = 'hidden';
      } else {
        strip.style.visibility = 'visible';
        strip.style.transform = 'rotateY(' + theta + 'deg) translateZ(' + radialOffset + 'px)';
        shade.style.opacity = String(Math.pow(Math.min(1, absTheta / 90), 1.7) * 0.72);
      }
    });
  });

  requestAnimationFrame(renderCylinder);
}

function stepStory(direction) {
  if (isModalOpen || !storyCards.length) return;
  const currentSlot = Math.round(targetAngle / SLOT_ANGLE);
  targetAngle = (currentSlot + direction) * SLOT_ANGLE;
}

function fillExpandedStory(story) {
  $('#expanded-badge').textContent = story.badge || 'CLIENT STORY';
  $('#expanded-title').textContent = story.title || '';
  $('#expanded-summary').textContent = story.summary || '';
  $('#expanded-challenge').textContent = story.challenge || '';
  $('#expanded-work').textContent = story.work || '';
  $('#expanded-impact').textContent = story.impact || '';
  $('#expanded-tags').textContent = story.tags || '';
  expandedImage.src = story.image || '';
  expandedImage.alt = story.imageAlt || story.title || 'Client story visual';

  const quote = $('#expanded-quote');
  const quoteBy = $('#expanded-quote-by');
  quote.hidden = !story.quote;
  quote.textContent = story.quote ? '“' + story.quote + '”' : '';
  quoteBy.textContent = story.quoteBy || '';

  const metrics = story.metrics || [];
  let metricNode = $('#expanded-metrics');
  if (metricNode) metricNode.remove();
  if (metrics.length) {
    metricNode = make('div', 'expanded-metrics');
    metrics.forEach((metric) => {
      const box = make('div', 'metric-box');
      box.append(make('span', 'metric-label', metric.label), make('strong', 'metric-value', metric.value));
      metricNode.append(box);
    });
    $('.expanded-columns').after(metricNode);
  }
}

function makeFlightStrips(sourceCard) {
  const cloneStrips = [];
  sourceCard.strips.forEach(({ strip, inner, sliceIndex }) => {
    const rect = strip.getBoundingClientRect();
    const clone = make('div', 'flight-strip');
    clone.style.left = rect.left + 'px';
    clone.style.top = rect.top + 'px';
    clone.style.width = rect.width + 'px';
    clone.style.height = rect.height + 'px';
    clone.style.backgroundColor = getComputedStyle(strip).backgroundColor;
    clone.style.backgroundImage = inner.style.backgroundImage;
    clone.style.backgroundSize = cardWidth + 'px ' + cardHeight + 'px';
    clone.style.backgroundPosition = (-sliceIndex * (cardWidth / SLICES_PER_CARD)) + 'px 0px';
    document.body.append(clone);
    cloneStrips.push(clone);
  });
  return cloneStrips;
}

function targetStripRects() {
  const rect = expandedVisual.getBoundingClientRect();
  return Array.from({ length: SLICES_PER_CARD }, (_, sliceIndex) => ({
    left: rect.left + (rect.width / SLICES_PER_CARD) * sliceIndex,
    top: rect.top,
    width: rect.width / SLICES_PER_CARD + 0.5,
    height: rect.height,
  }));
}

function openStoryAt(index) {
  if (isModalOpen || !storyCards[index]) return;
  targetAngle = index * SLOT_ANGLE;

  const alignAndOpen = () => {
    if (Math.abs(normalizeAngle(index * SLOT_ANGLE - currentAngle)) > 0.35) {
      requestAnimationFrame(alignAndOpen);
      return;
    }
    openStoryModal(index);
  };
  requestAnimationFrame(alignAndOpen);
}

function openStoryModal(index) {
  const sourceCard = storyCards[index];
  const story = sourceCard.story;
  if (!sourceCard || !story) return;

  isModalOpen = true;
  activeStoryIndex = index;
  activeSourceGroup = sourceCard.group;
  activeSourceRects = sourceCard.strips.map(({ strip }) => {
    const rect = strip.getBoundingClientRect();
    return { left: rect.left, top: rect.top, width: rect.width, height: rect.height };
  });

  fillExpandedStory(story);
  backdrop.classList.add('is-open');
  backdrop.setAttribute('aria-hidden', 'false');
  document.body.classList.add('is-expanded');
  gsap.set(expandedContent, { autoAlpha: 0, y: 18 });
  gsap.set(expandedImage, { autoAlpha: 0 });
  activeSourceGroup.style.visibility = 'hidden';

  const flightStrips = makeFlightStrips(sourceCard);
  activeFlightStrips = flightStrips;
  const destinationRects = targetStripRects();

  gsap.fromTo(backdrop, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.35, ease: 'power1.out' });
  activeAnimation = gsap.to(flightStrips, {
    left: (i) => destinationRects[i].left,
    top: (i) => destinationRects[i].top,
    width: (i) => destinationRects[i].width,
    height: (i) => destinationRects[i].height,
    backgroundSize: () => expandedVisual.getBoundingClientRect().width + 'px ' + expandedVisual.getBoundingClientRect().height + 'px',
    backgroundPosition: (i) => (-i * (expandedVisual.getBoundingClientRect().width / SLICES_PER_CARD)) + 'px 0px',
    duration: 0.82,
    stagger: 0.006,
    ease: 'power3.inOut',
    onComplete: () => {
      gsap.to(expandedImage, { autoAlpha: 1, duration: 0.16 });
      gsap.to(expandedContent, { autoAlpha: 1, y: 0, duration: 0.42, ease: 'power2.out' });
      flightStrips.forEach((strip) => strip.remove());
      activeFlightStrips = [];
      activeAnimation = null;
    },
  });
}

function makeModalFlightStrips() {
  const rect = expandedVisual.getBoundingClientRect();
  const story = stories[activeStoryIndex];
  const clones = [];
  for (let sliceIndex = 0; sliceIndex < SLICES_PER_CARD; sliceIndex += 1) {
    const clone = make('div', 'flight-strip');
    const sliceWidth = rect.width / SLICES_PER_CARD;
    clone.style.left = (rect.left + sliceIndex * sliceWidth) + 'px';
    clone.style.top = rect.top + 'px';
    clone.style.width = (sliceWidth + 0.5) + 'px';
    clone.style.height = rect.height + 'px';
    clone.style.backgroundColor = '#f4f4f4';
    clone.style.backgroundImage = story.image ? 'url("' + story.image + '")' : 'none';
    clone.style.backgroundSize = rect.width + 'px ' + rect.height + 'px';
    clone.style.backgroundPosition = (-sliceIndex * sliceWidth) + 'px 0px';
    document.body.append(clone);
    clones.push(clone);
  }
  return clones;
}

function closeStoryModal() {
  if (!isModalOpen || !activeSourceGroup || !activeSourceRects.length) return;
  activeAnimation?.kill();
  const returnStrips = activeFlightStrips.length ? activeFlightStrips : makeModalFlightStrips();
  activeFlightStrips = returnStrips;
  const sourceRects = activeSourceRects;
  gsap.to(expandedContent, { autoAlpha: 0, y: 12, duration: 0.16 });
  gsap.to(expandedImage, { autoAlpha: 0, duration: 0.16 });
  activeAnimation = gsap.to(returnStrips, {
    left: (i) => sourceRects[i].left,
    top: (i) => sourceRects[i].top,
    width: (i) => sourceRects[i].width,
    height: (i) => sourceRects[i].height,
    backgroundSize: cardWidth + 'px ' + cardHeight + 'px',
    backgroundPosition: (i) => (-i * (cardWidth / SLICES_PER_CARD)) + 'px 0px',
    duration: 0.68,
    stagger: 0.004,
    ease: 'power3.inOut',
    onComplete: () => {
      returnStrips.forEach((strip) => strip.remove());
      activeFlightStrips = [];
      activeSourceGroup.style.visibility = 'visible';
      backdrop.classList.remove('is-open');
      backdrop.setAttribute('aria-hidden', 'true');
      document.body.classList.remove('is-expanded');
      activeSourceGroup = null;
      activeSourceRects = [];
      activeStoryIndex = null;
      isModalOpen = false;
      activeAnimation = null;
      renderCylinder();
      gsap.set(backdrop, { autoAlpha: 0 });
    },
  });
}

$('#story-prev').addEventListener('click', () => stepStory(-1));
$('#story-next').addEventListener('click', () => stepStory(1));
$('#close-expanded').addEventListener('click', closeStoryModal);
backdrop.addEventListener('click', (event) => {
  if (event.target === backdrop) closeStoryModal();
});

stage.addEventListener('wheel', (event) => {
  if (isModalOpen || !storyCards.length) return;
  event.preventDefault();
  const delta = Math.abs(event.deltaY) > Math.abs(event.deltaX) ? event.deltaY : event.deltaX;
  targetAngle += delta * 0.045;
}, { passive: false });

stage.addEventListener('pointerdown', (event) => {
  if (isModalOpen || event.target.closest('.nav-btn')) return;
  isDragging = true;
  dragDistance = 0;
  hoveredCardIndex = null;
  pressedCardIndex = Number(event.target.closest('[data-card-index]')?.dataset.cardIndex ?? NaN);
  if (!Number.isFinite(pressedCardIndex)) pressedCardIndex = null;
  stage.classList.add('is-dragging');
  startX = event.clientX;
  dragStartAngle = targetAngle;
  stage.setPointerCapture(event.pointerId);
});

stage.addEventListener('pointermove', (event) => {
  if (isModalOpen) return;
  if (isDragging) {
    const dx = event.clientX - startX;
    dragDistance = Math.abs(dx);
    targetAngle = dragStartAngle - (dx / window.innerWidth) * 135;
    return;
  }
  const cardEl = event.target.closest('[data-card-index]');
  hoveredCardIndex = cardEl ? Number(cardEl.dataset.cardIndex) : null;
});

stage.addEventListener('pointerleave', () => {
  if (!isDragging) hoveredCardIndex = null;
});

function finishStoryPointer() {
  if (!isDragging) return;
  const wasClick = dragDistance < 6 && pressedCardIndex !== null;
  const selectedIndex = pressedCardIndex;
  isDragging = false;
  stage.classList.remove('is-dragging');
  pressedCardIndex = null;
  if (wasClick) openStoryAt(selectedIndex);
  dragDistance = 0;
}

stage.addEventListener('pointerup', finishStoryPointer);
stage.addEventListener('pointercancel', finishStoryPointer);

window.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && isModalOpen) {
    closeStoryModal();
    return;
  }
  if (isModalOpen || !storyCards.length) return;
  if (event.key === 'ArrowRight') stepStory(1);
  if (event.key === 'ArrowLeft') stepStory(-1);
});

buildStoryCards();
window.addEventListener('resize', updateGeometry);
if (storyCards.length) requestAnimationFrame(renderCylinder);


/* -------------------------------------------------------------------------- */
/* Service explorer: a focused panel instead of a row of generic cards.        */
/* -------------------------------------------------------------------------- */
const serviceContent = {
  brand: {
    kicker: 'INSIDE THE REVENUE ENGINE', title: 'Revenue', suffix: 'operations.',
    description: 'Make every enquiry, follow-up and customer relationship easier to see, manage and move forward. We focus on measurable business outcomes, not a pile of software tools.',
    glyph: 'SD',
    items: [
      ['Lead capture & qualification', 'Bring enquiries from forms, calls, messaging and other channels into one reliable intake process.'],
      ['CRM pipeline design', 'Structure contacts, opportunities, stages, ownership and follow-up so the team can see what needs attention.'],
      ['Missed-call recovery', 'Create a consistent response process for missed calls, with lead capture and follow-up that does not depend on someone remembering.'],
      ['Dormant-client rebooking', 'Organise customer history and follow-up workflows to reconnect with clients who have gone quiet.'],
      ['Revenue reporting', 'Make pipeline health, response time, follow-up activity and conversion easier to review.'],
    ],
  },
  tech: {
    kicker: 'SYSTEMS THAT WORK TOGETHER', title: 'Business', suffix: 'systems & AI.',
    description: 'Connect the tools and processes a business already relies on, remove repetitive manual work and introduce practical AI only where it improves the workflow.',
    glyph: 'SD / AI',
    items: [
      ['Workflow audits & process design', 'Map the actual work, identify hand-off gaps and design a clearer operating process before choosing tools.'],
      ['Business system setup', 'Configure and connect CRM, lead management, scheduling, communication and reporting systems.'],
      ['Automation & integrations', 'Automate routine updates and hand-offs, connect systems through APIs and reduce duplicate data entry.'],
      ['Practical AI workflows', 'Apply AI to specific tasks such as classification, drafting, summarisation and information handling with human review where needed.'],
      ['Measurement, training & support', 'Track response time and hours saved, train the people using the system and support it after launch.'],
    ],
  },
  integrated: {
    kicker: 'THE EXTERNAL BRAND EXPERIENCE', title: 'Meancore', suffix: 'by Silver Disc.',
    description: 'A calm, decisive creative division for businesses that need a considered identity and a digital experience that carries the same point of view.',
    glyph: 'meancore',
    items: [
      ['Brand strategy & positioning', 'Clarify the audience, offer, positioning and architecture before moving into visual decisions.'],
      ['Visual identity systems', 'Create logos, typography, colour, graphic language and practical identity guidelines.'],
      ['Verbal identity & messaging', 'Define tone of voice, core messaging and the language used across customer touchpoints.'],
      ['Digital experience & websites', 'Design and build considered websites and digital experiences that make the offer clear and easy to use.'],
      ['Brand applications', 'Extend the identity across campaigns, content, packaging, presentations and other real-world applications.'],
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
  demoTimeline.to(transformationStatus, { color: '#525252', duration: 0.2 }, 0.4);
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
    console.error('Silver Disc form submission failed:', error);
    status.textContent = 'THAT DID NOT GO THROUGH. PLEASE EMAIL HELLO@SILVER DISC.STUDIO.';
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
