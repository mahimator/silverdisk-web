import { useEffect } from 'react';
import {
  initIntroSequence,
  initStoryCarousel,
  initServiceExplorer,
  initTransformationDemo,
  initContactAndNavigation,
} from './interactions.js';

function SiteHeader() {
  return (
    <>
      <header className="site-header" id="site-header">
            <a className="brand" href="#top" aria-label="Silver Disc home">
              <img src="/silver-disc-mark-white.svg" alt="" className="brand-mark" />
              <span>Silver Disc</span>
            </a>
            <nav className="main-nav" aria-label="Main navigation">
              <a href="#work">The work</a>
              <a href="#services">What we do</a>
              <a href="#approach">How we work</a>
              <a href="#contact" className="nav-contact">Start a conversation <span aria-hidden="true">↗</span></a>
            </nav>
            <button className="menu-toggle" type="button" aria-label="Open navigation" aria-expanded="false"><span></span><span></span></button>
          </header>
    </>
  );
}

function IntroSequence() {
  useEffect(() => initIntroSequence(), []);
  return (
    <section className="intro-sequence" id="intro" aria-label="Silver Disc introduction">
      <div className="hero-copy" id="intro-copy">
        <h1>Run the business.<br /><em>Not after it.</em></h1>
        <p className="hero-brand-line">Build the brand. Don't just dress it.</p>
      </div>
      <div className="service-word-cloud" id="services-word-cloud" aria-hidden="true">
        <span className="cloud-word cloud-xl">OPERATIONS</span>
        <span className="cloud-word cloud-lg">REVENUE</span>
        <span className="cloud-word cloud-md">CRM</span>
        <span className="cloud-word cloud-sm">LEAD CAPTURE</span>
        <span className="cloud-word cloud-xl">AUTOMATION</span>
        <span className="cloud-word cloud-lg">BRAND</span>
        <span className="cloud-word cloud-md">FOLLOW-UP</span>
        <span className="cloud-word cloud-sm">CUSTOMER SUPPORT</span>
        <span className="cloud-word cloud-lg">WORKFLOWS</span>
        <span className="cloud-word cloud-xl">SYSTEMS</span>
        <span className="cloud-word cloud-md">INTEGRATIONS</span>
        <span className="cloud-word cloud-sm">QUOTATIONS</span>
        <span className="cloud-word cloud-lg">IDENTITY</span>
        <span className="cloud-word cloud-md">CREATIVE DIRECTION</span>
        <span className="cloud-word cloud-xl">EXPERIENCE</span>
        <span className="cloud-word cloud-sm">DASHBOARDS</span>
        <span className="cloud-word cloud-md">AI WORKFLOWS</span>
        <span className="cloud-word cloud-lg">WEB DESIGN</span>
        <span className="cloud-word cloud-sm">APPROVALS</span>
        <span className="cloud-word cloud-md">MOTION</span>
        <span className="cloud-word cloud-lg">DIGITAL</span>
        <span className="cloud-word cloud-sm">SOPs</span>
        <span className="cloud-word cloud-md">3D / VFX</span>
        <span className="cloud-word cloud-sm">TEAM TRAINING</span>
        <span className="cloud-word cloud-md">DATA</span>
        <span className="cloud-word cloud-lg">SALES</span>
        <span className="cloud-word cloud-sm">E-COMMERCE</span>
        <span className="cloud-word cloud-md">PROCESS AUDITS</span>
        <span className="cloud-word cloud-sm">CAMPAIGNS</span>
        <span className="cloud-word cloud-md">HUMAN OVERSIGHT</span>
        <span className="cloud-word cloud-lg">MEDIA</span>
        <span className="cloud-word cloud-sm">CUSTOMER JOURNEYS</span>
      </div>
      <div className="space-exit" id="space-exit" aria-hidden="true">
        <div className="space-exit-stars stars-back"></div>
        <div className="space-exit-stars stars-front"></div>
        <div className="space-exit-streaks"></div>
      </div>
      <div className="disk-canvas-wrap" id="disk-canvas-wrap" role="img" aria-label="Three-dimensional Silver Disc hard drive with its optical platter rotating inside the casing">
        <img className="disk-fallback" id="disk-fallback" src="/disk-fallback.svg" alt="Silver Disc hard drive" />
      </div>
      <div className="hero-bottom" id="hero-bottom">
        <p>Connected sales systems, practical automation and digital experiences, built around how your team works.</p>
        <div className="hero-actions">
          <a className="hero-work-link" href="#work">See the work <span aria-hidden="true">↘</span></a>
          <a className="hero-contact-link" href="#contact">Start a conversation <span aria-hidden="true">↗</span></a>
        </div>
      </div>
      <div className="launch-control-wrap" id="launch-control-wrap" hidden>
        <button className="launch-hold" id="launch-hold" type="button" aria-label="Press and hold for three seconds to launch the Silver Disc hard drive">
          <svg className="launch-hold-ring" viewBox="0 0 112 112" aria-hidden="true">
            <circle className="launch-ring-track" cx="56" cy="56" r="49" />
            <circle className="launch-ring-progress" id="launch-ring-progress" cx="56" cy="56" r="49" strokeDasharray="307.88" strokeDashoffset="307.88" />
          </svg>
          <span>HOLD<br />TO LAUNCH</span>
        </button>
        <p>Hold for 3 seconds</p>
      </div>
    </section>
  );
}

function StorySection() {
  useEffect(() => initStoryCarousel(), []);
  return (
    <>
      <section className="work-section section-shell" id="work">
              <div className="section-meta">
                <p className="eyebrow">01 / WHAT WE DO</p>
                <span className="meta-note">INSIDE OPERATIONS. OUTSIDE BRAND.</span>
              </div>
              <div className="work-intro">
                <div>
                  <h2>What do we do at<br /><em>Silver Disc?</em></h2>
                </div>
                <div className="work-intro-copy">
                  <p>We help good businesses run better, follow up properly and give their people more room to do the work that matters. Better systems behind the scenes. Better experiences for the people on the other end.</p>
                  <span className="work-disclaimer">One client story, alongside the everyday problems we help untangle.</span>
                </div>
              </div>
      
              <div className="story-carousel" aria-label="Silver Disc workflow stories">
                <div className="carousel-topline"><span>GOOD PEOPLE. BETTER SYSTEMS.</span><span>DRAG TO EXPLORE · SELECT A STORY</span></div>
                <div className="story-stage" id="story-stage" tabIndex={0} aria-label="Silver Disc brand stories">
                  <div className="cylinder-pivot" id="story-pivot"></div>
                  <div className="carousel-vignette" aria-hidden="true"></div>
                </div>
                <div className="carousel-control-row">
                  <p className="carousel-hint">Less chasing for the team. Better moments for the customer.</p>
                  <div className="carousel-navigation">
                    <span className="carousel-counter" id="story-counter">01 <i>/</i> 04</span>
                    <button className="carousel-button" id="story-prev" type="button" aria-label="Previous story">←</button>
                    <button className="carousel-button" id="story-next" type="button" aria-label="Next story">→</button>
                  </div>
                </div>
              </div>
            </section>
      <div className="expanded-backdrop" id="expanded-backdrop" aria-hidden="true">
              <article className="expanded-card" id="expanded-card" role="dialog" aria-modal="true" aria-labelledby="expanded-title">
                <div className="expanded-visual"><img id="expanded-image" src="" alt="" /></div>
                <div className="expanded-content">
                  <div className="expanded-main">
                    <p className="expanded-eyebrow" id="expanded-badge">FIELD NOTE</p>
                    <h2 className="expanded-title" id="expanded-title"></h2>
                    <p className="expanded-summary" id="expanded-summary"></p>
                    <div className="expanded-details">
                      <section><h3>WHERE IT STARTED</h3><p id="expanded-challenge"></p></section>
                      <section><h3>WHAT WE PUT IN PLACE</h3><p id="expanded-work"></p></section>
                      <section><h3>THE HUMAN DIFFERENCE</h3><p id="expanded-impact"></p></section>
                    </div>
                    <p className="scenario-note" id="scenario-note">A typical workflow scenario. Outcomes depend on the business, tools and implementation.</p>
                  </div>
                  <div className="expanded-actions"><span id="expanded-tags"></span><button className="close-btn" id="close-expanded" type="button">Back to the cylinder <span>↗</span></button></div>
                </div>
              </article>
            </div>
    </>
  );
}

function ServicesSection() {
  useEffect(() => initServiceExplorer(), []);
  return (
    <>
      <section className="services-section section-shell" id="services">
              <div className="section-meta section-meta-dark">
                <p className="eyebrow">02 / WHAT WE DO</p>
                <span className="meta-note">ONE OPERATING COMPANY · THREE CONNECTED PILLARS</span>
              </div>
              <div className="services-heading">
                <h2>Less chasing.<br /><em>More good days.</em></h2>
                <p><strong>We sell business outcomes, not software tools.</strong> Behind every tidy workflow is a person who gets a little time back. Behind every clear brand is a customer who knows where to go next. We make both sides work better.</p>
              </div>
              <div className="pillar-explorer">
                <div className="pillar-tabs" role="tablist" aria-label="Service pillars">
                  <button className="pillar-tab is-active" role="tab" aria-selected="true" aria-controls="pillar-panel" data-pillar="revenue"><span className="tab-index">01</span><span className="tab-title">Revenue & sales systems</span><span className="tab-owner">SILVER DISC</span><span className="tab-arrow">↗</span></button>
                  <button className="pillar-tab" role="tab" aria-selected="false" aria-controls="pillar-panel" data-pillar="operations"><span className="tab-index">02</span><span className="tab-title">Operations & AI automation</span><span className="tab-owner">SILVER DISC</span><span className="tab-arrow">↗</span></button>
                  <button className="pillar-tab" role="tab" aria-selected="false" aria-controls="pillar-panel" data-pillar="meancore"><span className="tab-index">03</span><span className="tab-title">Brand & digital experience</span><span className="tab-owner">MEANCORE</span><span className="tab-arrow">↗</span></button>
                </div>
                <div className="pillar-panel" id="pillar-panel" role="tabpanel" aria-live="polite">
                  <div className="pillar-panel-intro">
                    <p className="eyebrow" id="pillar-kicker">THE REVENUE ENGINE</p>
                    <h3 id="pillar-title">Make every<br /><em>lead count.</em></h3>
                    <p id="pillar-description">From the first enquiry to the next sale, we connect the parts of your sales process that should already be talking to each other.</p>
                    <div className="pillar-outcome" id="pillar-outcome"><span className="outcome-mark">↗</span><span>Clear ownership. Timely follow-up. A pipeline you can actually see.</span></div>
                  </div>
                  <div className="pillar-deliverables">
                    <div className="deliverables-heading"><span>WHAT WE CAN TAKE CARE OF</span><span>OPEN A TOPIC ↘</span></div>
                    <div className="deliverables-list" id="deliverables-list"></div>
                  </div>
                  <div className="pillar-index-art" id="pillar-index-art" aria-hidden="true">
                    <div className="art-number" id="pillar-art-number">01</div>
                    <div className="art-rings"><span></span><span></span><span></span></div>
                    <div className="art-caption" id="pillar-art-caption">FOLLOW THE FLOW</div>
                  </div>
                </div>
              </div>
      
              <div className="packages-block">
                <div className="packages-heading"><p className="eyebrow">A PLACE TO START</p><p>Focused ways in. The scope is shaped around the business, not forced into a price list.</p></div>
                <div className="package-grid">
                  <article className="package-card"><span className="package-index">A / SYSTEMS</span><h3>Lead & CRM<br />Kickstart</h3><p>Get lead capture, a usable pipeline and the right follow-up workflows in place. Then keep improving them as the team grows.</p><span className="package-type">SETUP + MONTHLY SUPPORT</span></article>
                  <article className="package-card"><span className="package-index">B / CREATIVE</span><h3>Brand & Website<br />Sprint</h3><p>Build brand clarity and a considered website that makes the offer easy to understand and simple to act on.</p><span className="package-type">FIXED-SCOPE PROJECT</span></article>
                  <article className="package-card package-card-featured"><span className="package-index">C / COMBINED</span><h3>Full Brand-to-<br />Revenue System</h3><p>Meancore shapes the front door. Silver Disc connects what happens after someone walks through it.</p><span className="package-type">INTEGRATED ENGAGEMENT</span></article>
                </div>
                <p className="no-pricing-note">No public price list. We scope the work together, then agree on the fee and support model before anything starts.</p>
              </div>
            </section>
    </>
  );
}

function ApproachSection() {
  return (
    <>
      <section className="approach-section section-shell" id="approach">
              <div className="section-meta">
                <p className="eyebrow">03 / HOW WE WORK</p>
                <span className="meta-note">DISCOVER → AUDIT → DESIGN → IMPLEMENT → SUPPORT</span>
              </div>
              <div className="approach-heading"><h2>Good systems don't<br /><em>happen by accident.</em></h2><p>We learn how the business actually works before we start moving pieces around. No mystery software. No automation for automation's sake.</p></div>
              <div className="process-list" id="process-list">
                <article className="process-step"><span>01</span><h3>Discover</h3><p>Understand the goals, team, customers and tools already in play.</p><b>ASK BETTER QUESTIONS</b></article>
                <article className="process-step"><span>02</span><h3>Audit</h3><p>Map the real process. Find bottlenecks, repeated work and missed hand-offs.</p><b>SEE THE WHOLE FLOW</b></article>
                <article className="process-step"><span>03</span><h3>Design</h3><p>Agree on the workflow, expected outcomes, scope and the right tools.</p><b>MAKE THE PLAN CLEAR</b></article>
                <article className="process-step"><span>04</span><h3>Implement</h3><p>Configure the systems, integrations and automations the process needs.</p><b>MAKE IT WORK</b></article>
                <article className="process-step"><span>05</span><h3>Test & train</h3><p>Run real scenarios, fix the rough edges and bring the team along.</p><b>BUILD CONFIDENCE</b></article>
                <article className="process-step"><span>06</span><h3>Support & improve</h3><p>Monitor the workflow, review the results and refine what changes.</p><b>KEEP IT USEFUL</b></article>
              </div>
            </section>
    </>
  );
}

function TransformationSection() {
  useEffect(() => initTransformationDemo(), []);
  return (
    <>
      <section className="transformation-section section-shell" id="transformation">
              <div className="section-meta section-meta-dark"><p className="eyebrow">04 / A LITTLE DEMONSTRATION</p><span className="meta-note">CONTROLLED CHAOS · GOOD JUDGMENT</span></div>
              <div className="transformation-heading"><h2>We know a template<br />when we <em>see one.</em></h2><p>Every gradient has a gradient. Every button says "Get Started". The copy is loud, the hierarchy is missing, and somehow the cookie banner is the most confident thing on the page.</p></div>
              <div className="device-stage" id="device-stage">
                <div className="device device-laptop">
                  <div className="laptop-screen-frame"><div className="demo-page demo-slop" id="demo-desktop">
                    <header className="demo-nav"><span className="demo-logo">NEXORA<span>✦</span></span><nav><span>Platform</span><span>Solutions</span><span>About</span></nav><button>GET STARTED</button></header>
                    <div className="demo-hero"><div className="demo-copy"><span className="demo-pill">THE FUTURE IS HERE ✨</span><p className="demo-kicker">NEXT-GEN DIGITAL EMPOWERMENT</p><h3>Unlock the power of your <b>potential.</b></h3><p className="demo-description">Transform your workflow with our revolutionary all-in-one platform designed for tomorrow's leaders.</p><button className="demo-cta">START YOUR JOURNEY <span>→</span></button><div className="demo-proof"><span>⭐ 4.9/5 RATING</span><span>🚀 10K+ HAPPY USERS</span></div></div><div className="demo-art"><div className="demo-orb"></div><div className="demo-float float-one">AI POWERED</div><div className="demo-float float-two">100% FUTURE READY</div><div className="demo-glass">NEX<br />ORA</div></div></div>
                    <div className="demo-stats"><div><b>500%</b><span>MORE AMAZING</span></div><div><b>24/7</b><span>FUTURE READY</span></div><div><b>∞</b><span>POSSIBILITIES</span></div></div>
                  </div></div><div className="laptop-chin"><span></span></div>
                </div>
                <div className="device device-phone"><div className="phone-shell"><div className="phone-island"></div><div className="phone-screen"><div className="demo-page demo-slop" id="demo-mobile"><div className="mobile-demo-nav"><b>NEXORA ✦</b><span>☰</span></div><span className="demo-pill">THE FUTURE IS HERE ✨</span><p className="demo-kicker">NEXT-GEN DIGITAL</p><h3>Unlock the power of your <b>potential.</b></h3><p className="demo-description">Transform your workflow with our revolutionary platform.</p><button className="demo-cta">START NOW →</button><div className="mobile-demo-orb"></div><div className="mobile-mini-stats"><b>500%</b><b>24/7</b></div></div></div></div></div>
                <div className="cursor-swarm" id="cursor-swarm" aria-hidden="true"></div>
                <div className="swarm-trail" id="swarm-trail" aria-hidden="true"></div>
                <p className="transformation-status" id="transformation-status">STATUS: THE GRADIENT IS DOING TOO MUCH</p>
              </div>
              <div className="insert-row"><button className="insert-button" id="insert-disc" type="button"><span className="insert-icon" aria-hidden="true">◉</span> INSERT THE SILVER DISC <span className="insert-arrow">↗</span></button><button className="replay-button" id="replay-demo" type="button" hidden>RUN IT BACK ↺</button></div>
            </section>
    </>
  );
}

function ContactSection() {
  useEffect(() => initContactAndNavigation(), []);
  return (
    <>
      <section className="contact-section section-shell" id="contact">
              <div className="section-meta section-meta-dark"><p className="eyebrow">05 / START A CONVERSATION</p><span className="meta-note">EMAIL · ENQUIRY FORM · A GOOD OLD CHAT</span></div>
              <div className="contact-layout">
                <div className="contact-copy"><p className="eyebrow">SOMETHING ON YOUR MIND?</p><h2>Let's make<br /><em>it make sense.</em></h2><p>Tell us what feels clunky, what keeps falling through the cracks, or what you're trying to build. We'll start with the problem, not a sales pitch.</p><a className="email-link" href="mailto:hello@silverdisk.studio">hello@silverdisk.studio <span>↗</span></a><div className="contact-detail"><span>KAMPALA, UGANDA</span><span>WORKING EVERYWHERE</span></div></div>
                <form className="contact-form" name="silver-disc-enquiry" method="POST" data-netlify="true" netlify-honeypot="bot-field" data-netlify-recaptcha="true" id="contact-form">
                  <input type="hidden" name="form-name" value="silver-disc-enquiry" />
                  <p className="honeypot-field"><label>Leave this field empty <input type="text" name="bot-field" tabIndex={-1} autoComplete="off" /></label></p>
                  <label className="form-field">YOUR NAME<input name="name" type="text" autoComplete="name" minLength={2} maxLength={100} placeholder="What should we call you?" required /></label>
                  <label className="form-field">EMAIL ADDRESS<input name="email" type="email" autoComplete="email" maxLength={254} placeholder="you@company.com" required /></label>
                  <label className="form-field">WHERE SHOULD WE START?<select name="project-type" defaultValue="" required><option value="" disabled>Choose a starting point</option><option>Revenue & sales systems</option><option>Operations & AI automation</option><option>Brand & digital experience</option><option>Full brand-to-revenue system</option><option>Not sure yet</option></select></label>
                  <label className="form-field">WHAT'S THE SITUATION?<textarea name="message" rows={4} minLength={12} maxLength={4000} placeholder="The messy bit, the ambition, the thing that should work better…" required></textarea></label>
                  <div className="captcha-wrap"><div data-netlify-recaptcha="true"></div></div>
                  <div className="form-bottom"><button type="submit" id="form-submit">SEND THE MESSAGE <span>↗</span></button><p id="form-status" role="status" aria-live="polite">WE'LL PICK IT UP FROM HERE.</p></div>
                </form>
              </div>
            </section>
    </>
  );
}

function SiteFooter() {
  return (
    <>
      <footer className="site-footer">
            <div className="footer-main"><a className="brand footer-brand" href="#top"><img src="/silver-disc-mark-white.svg" alt="" className="brand-mark" /><span>Silver Disc</span></a><p>Connected systems.<br /><em>Considered experiences.</em></p><div className="footer-division"><span>CREATIVE DIVISION</span><strong>meancore</strong><small>by Silver Disc</small></div></div>
            <div className="footer-links"><nav><a href="#work">The work</a><a href="#services">What we do</a><a href="#approach">How we work</a><a href="#contact">Start a conversation</a></nav><span>TASTE IS A DISCIPLINE · CLARITY WINS</span></div>
            <div className="footer-bottom"><span>© 2026 SILVER DISC</span><a href="#top">BACK TO THE TOP ↑</a><span>KAMPALA · EVERYWHERE</span></div>
          </footer>
    </>
  );
}


export function App() {
  return (
    <div id="top">
      <SiteHeader />
      <IntroSequence />
      <div className="white-transition" id="white-transition" aria-hidden="true"></div>
      <main id="main-content">
        <StorySection />
        <ServicesSection />
        <ApproachSection />
        <TransformationSection />
        <ContactSection />
      </main>
      <SiteFooter />
    </div>
  );
}
