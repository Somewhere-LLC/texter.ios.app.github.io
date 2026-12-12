(() => {
  const home = document.querySelector('#main > #top');
  const tag = document.querySelector('script[src*="/gtag/js?id="]');
  const destination = tag && new URL(tag.src).searchParams.get('id');
  const storageKey = 'texter-site-journey';
  const maxAge = 24 * 60 * 60 * 1000;
  let state;
  let mediaSession;
  const playedMedia = new Set();

  function emit(name, fields) {
    if (typeof window.gtag === 'function') window.gtag('event', name, fields);
  }

  function withSession(update) {
    if (!destination || window['ga-disable-' + destination] || typeof window.gtag !== 'function') return;
    const occurredAt = performance.timeOrigin + performance.now();
    window.gtag('get', destination, 'session_id', value => {
      if (!value) return;
      const id = String(value);
      const now = Date.now();
      try {
        const saved = JSON.parse(localStorage.getItem(storageKey));
        if (saved && saved.id === id && saved.expires > now) state = saved;
        else if (saved) localStorage.removeItem(storageKey);
      } catch {
        // When storage is disabled, this page can still measure its own journey.
      }
      if (!state || state.id !== id || state.expires <= now) {
        state = {id, expires: now + maxAge, home: false, demoAt: null, pricingAt: null, demoPricingAt: null};
      }
      const firstHome = Boolean(home && !state.home);
      if (firstHome) {
        state.home = true;
        mark('home');
      }
      const changed = update(state, occurredAt);
      if (!firstHome && !changed) return;
      state.expires = now + maxAge;
      try { localStorage.setItem(storageKey, JSON.stringify(state)); } catch { /* Keep the page-local state. */ }
    });
  }

  function mark(location) { emit('site_journey', {location}); }

  function noteDemo(session, occurredAt) {
    if (!session.home || (session.demoAt && session.demoAt <= occurredAt)) return false;
    if (!session.demoAt) mark('demo');
    session.demoAt = occurredAt;
    return true;
  }

  function track(name, location, fields = {}) {
    emit(name, {location, ...fields});
    if (!['timeline_select', 'transcript_open'].includes(name) || location.startsWith('timeline-en-')) return;
    withSession(noteDemo);
  }

  function mediaPlayed(name, location, fields, onSession) {
    withSession((session, occurredAt) => {
      if (mediaSession !== session.id) {
        mediaSession = session.id;
        playedMedia.clear();
      }
      const key = name + ':' + location;
      if (!playedMedia.has(key)) {
        playedMedia.add(key);
        emit(name, {location, ...fields});
      }
      onSession?.(session.id);
      return noteDemo(session, occurredAt);
    });
  }

  if (home) {
    withSession(() => false);

    const sections = ['top', 'demo', 'record', 'organize', 'recall', 'act', 'more', 'usecases', 'reviews', 'business', 'start'];
    if ('IntersectionObserver' in window) {
      const sectionObserver = new IntersectionObserver(entries => {
        for (const entry of entries) {
          if (!entry.isIntersecting || entry.intersectionRatio < .5) continue;
          track('section_view', entry.target.closest('section').id);
          sectionObserver.unobserve(entry.target);
        }
      }, {threshold: .5, rootMargin: '0px 0px -20% 0px'});
      for (const section of sections) {
        const heading = document.querySelector(`#${section} h1, #${section} h2`);
        if (heading) sectionObserver.observe(heading);
      }
    }
  } else {
    document.addEventListener('click', event => {
      const store = event.target.closest('a[data-cta][data-store]')?.dataset.store;
      if (store === 'app_store' || store === 'google_play') storeClicked(store);
    });
  }

  if ('IntersectionObserver' in window) {
    const headings = document.querySelectorAll(home ? '#pricing h2' : 'main h1, main section.sec > h2, main article[id] > h3');
    if (headings.length) {
      let detailsSeen = false;
      const observePricing = new IntersectionObserver(entries => {
        if (document.visibilityState !== 'visible') return;
        if (!entries.some(entry => entry.isIntersecting && entry.intersectionRatio >= .5)) return;
        if (!home && !detailsSeen) {
          detailsSeen = true;
          track('section_view', 'pricing-details');
        }
        pricingReached();
      }, {threshold: .5});
      function observeVisibleHeadings() {
        if (document.visibilityState !== 'visible') return;
        observePricing.disconnect();
        headings.forEach(heading => observePricing.observe(heading));
      }
      observeVisibleHeadings();
      document.addEventListener('visibilitychange', observeVisibleHeadings);
    }
  }

  function pricingReached() {
    withSession((session, occurredAt) => {
      if (!session.home) return false;
      const afterDemo = session.demoAt && session.demoAt <= occurredAt;
      const stage = afterDemo ? 'demoPricingAt' : 'pricingAt';
      if (session[stage] && session[stage] <= occurredAt) return false;
      if (!session[stage]) mark(afterDemo ? 'pricing_after_demo' : 'pricing');
      session[stage] = occurredAt;
      return true;
    });
  }

  function storeClicked(store) {
    withSession((session, occurredAt) => {
      if (!session.home) return false;
      const afterDemo = session.demoAt && session.demoAt <= occurredAt;
      mark((afterDemo ? 'store_after_demo_' : 'store_') + store);
      if (afterDemo && session.demoPricingAt && session.demoPricingAt <= occurredAt) mark('store_after_demo_and_pricing');
      return false;
    });
  }

  window.texterSiteJourney = {track, mediaPlayed, storeClicked};
})();
