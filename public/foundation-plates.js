(() => {
  "use strict";

  const art = {
    cardnews: "cardnews/foundation-cardnews",
    studio: "agent-studio",
    tray: "approval-tray",
    book: "reuse-kit",
    relay: "foundation-relay",
    merge: "foundation-merge",
    cloud: "foundation-cloud"
  };

  const scenes = {
    2: art.cardnews,
    3: art.cardnews,
    4: art.cardnews,
    5: art.cardnews,
    6: art.book,
    7: art.relay,
    8: art.tray,
    9: art.merge,
    10: art.studio,
    11: art.cloud,
    12: art.book
  };
  const featuredPhases = { 7: 0, 9: 2, 11: 1 };

  // Render inside the stage backdrop on each paint.
  const drawPlate = (n, step) => {
    if (!Number.isInteger(n) || !scenes[n]) return "";
    const phase = step === 1 || step === 2 ? step : 0;
    const image = scenes[n];
    const featured = featuredPhases[n] === phase ? " foundation-plate--featured" : "";
    return `<div class="foundation-plate${featured}" data-plate="${n}" data-phase="${phase}" aria-hidden="true">
      <img class="foundation-plate__image" src="/art/${image}.webp" alt="" draggable="false">
      <span class="foundation-plate__motif"><i></i><i></i></span>
    </div>`;
  };

  const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
  let cover = null;
  function coverPlayback() {
    if (!cover) return;
    const video = cover.querySelector('video');
    if (motionPreference.matches) {
      video.pause();
      return;
    }
    if (!video.hasAttribute('src')) video.src = '/art/foundation-cover-loop.mp4';
    video.play().catch(() => {}); // Keep the poster visible if autoplay is unavailable.
  }
  motionPreference.addEventListener('change', coverPlayback);

  window.renderFoundationBackdrop = (host, n, step) => {
    if (n !== 1) {
      if (cover) cover.querySelector('video').pause();
      cover = null;
      host.innerHTML = drawPlate(n, step);
      return;
    }
    if (!cover) {
      host.innerHTML = `<div class="foundation-cover-film" aria-hidden="true">
        <div class="foundation-cover-window">
          <img src="/art/foundation-cover.webp" alt="">
          <video muted loop playsinline preload="none" poster="/art/foundation-cover.webp"></video>
        </div></div>`;
      cover = host.firstElementChild;
      const video = cover.querySelector('video');
      video.muted = true;
      video.addEventListener('error', () => { video.hidden = true; });
      coverPlayback();
    }
    cover.dataset.phase = step;
  };
})();
