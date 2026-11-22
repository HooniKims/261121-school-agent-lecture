(() => {
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const files = new Map();
  const idlePoses = new Set(["research", "plan", "review", "collect"]);
  let stopScene = () => {};

  function fetchGif(url) {
    if (!files.has(url)) {
      const load = fetch(url).then(response => {
        if (!response.ok) throw new Error(response.statusText);
        return response.blob();
      }).catch(error => {
        files.delete(url);
        throw error;
      });
      files.set(url, load);
    }
    return files.get(url);
  }

  // With no cue the GIF loops normally. A zero duration is a waiting character.
  window.foundationCharacter = (name, start, duration, stopPose) => {
    const base = '/art/character-' + name;
    const settled = stopPose ? '/art/character-' + stopPose + '.webp' : base + '.webp';
    const cues = duration > 0 ? ` data-start="${start}" data-duration="${duration}"${stopPose ? ` data-settled="${settled}"` : ''}` : '';
    const waiting = idlePoses.has(name) ? base + '-idle.webp' : settled;
    const still = duration === 0 ? waiting : settled;
    return `<picture class="character-sprite" data-character="${name}"${cues} aria-hidden="true">
      <source media="(prefers-reduced-motion: reduce)" srcset="${still}">
      <img src="${start === undefined ? base + '.gif' : waiting}" alt="" draggable="false">
    </picture>`;
  };

  window.playCharacterCues = async root => {
    stopScene();
    const actors = [...root.querySelectorAll('.character-sprite[data-start]')];
    if (!actors.length || reducedMotion.matches) return;

    const animations = root.getAnimations({subtree:true});
    const timers = [];
    const urls = [];
    let stopped = false;
    stopScene = () => {
      stopped = true;
      timers.forEach(clearTimeout);
      urls.forEach(url => URL.revokeObjectURL(url));
    };
    // Start file travel and character actions on the same clock on a first visit, too.
    animations.forEach(animation => animation.pause());
    const clips = actors.map(actor =>
      fetchGif('/art/character-' + actor.dataset.character + '.gif').catch(() => null)
    );
    await Promise.race([
      Promise.all(clips),
      new Promise(resolve => setTimeout(resolve, 1500))
    ]);
    if (stopped) return;
    animations.forEach(animation => animation.play());
    actors.forEach((actor, i) => {
      const image = actor.querySelector('img');
      const start = Number(actor.dataset.start);
      let finished = false;
      timers.push(setTimeout(async () => {
        const blob = await clips[i];
        if (stopped || finished || !blob || reducedMotion.matches) return;
        // A new object URL starts the action at frame zero on every replay.
        const url = URL.createObjectURL(blob);
        urls.push(url);
        image.src = url;
        actor.classList.add('is-working');
      }, start));
      timers.push(setTimeout(() => {
        finished = true;
        image.src = actor.dataset.settled || '/art/character-' + actor.dataset.character + '.webp';
        actor.classList.remove('is-working');
      }, start + Number(actor.dataset.duration)));
    });
  };

  window.finishCharacterCues = root => {
    stopScene();
    for (const actor of root.querySelectorAll('.character-sprite[data-start]')) {
      actor.querySelector('img').src = actor.dataset.settled || '/art/character-' + actor.dataset.character + '.webp';
      actor.classList.remove('is-working');
    }
  };
})();
