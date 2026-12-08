# Silver Disc

A scroll-led creative and technology studio website.

## Run locally

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
npm run preview
```

## Experience

- The first downward scroll raises the hard-drive image into view.
- A second downward scroll, or five seconds of idle time after the reveal, launches the drive into a fast space sequence.
- The space sequence uses original studio-art SVGs as moving image asteroids.
- The work gallery places image cards around a 3D perspective cylinder and supports drag, previous and next controls.
- The services section uses three selectable service paths with expandable deliverables.
- The contact showcase begins as an intentionally generic website. The Silver Disc button sends an animated cursor swarm through the desktop and mobile mockups and changes them into a more considered design.

## Contact form and spam handling

The form is plain static HTML so Netlify can detect it during the production build. It uses Netlify Forms, a honeypot field and the Netlify-provided reCAPTCHA challenge. Netlify also applies Akismet spam filtering to submissions. The form is submitted as URL-encoded form data from the browser.

In Netlify, enable form detection for the site (already enabled for this project) and add an email notification under **Forms → Submission notifications**. On non-Enterprise plans, Netlify requires the notification recipient to be an active member of the Netlify team. Configure the notification to an inbox that belongs to a team member.

## Replace before launch

The work cards are clearly marked as studio explorations, not client testimonials or verified case studies. Replace their art and copy with approved portfolio material as it becomes available. Confirm that `hello@silverdisk.studio` is the intended public email address before launch.


## Brand system
The public-facing brand uses the official name **Silver Disc**, the Satoshi typeface, and the monochrome palette from the current brand kit. Meancore by Silver Disc is the endorsed creative division.

## Client stories
The cylinder carousel is powered by `src/stories.js`. Populate it only with approved client names, project imagery, verified outcomes, and approved testimonials. The carousel and card-to-modal morph are data-driven; no client stories, quotes, or metrics are fabricated in the starter data.
