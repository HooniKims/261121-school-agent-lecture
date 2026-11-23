(() => {
  "use strict";

  window.drawConcept = (lesson, step) => {
    const scene = document.createElement('section');
    scene.className = 'concept-scene';

    const heading = document.createElement('strong');
    heading.textContent = lesson.steps[step];
    scene.append(heading);

    const progress = document.createElement('div');
    progress.className = 'concept-progress';
    progress.setAttribute('aria-hidden', 'true');
    lesson.steps.forEach((_, index) => {
      const mark = document.createElement('i');
      mark.classList.toggle('is-current', index === step);
      progress.append(mark);
    });
    scene.append(progress);

    if (lesson.kit && step === 0) {
      scene.classList.add('concept-with-detail', 'concept-reveal');
      const cards = document.createElement('ul');
      cards.className = 'concept-kit';
      for (const [index, [icon, label, example]] of lesson.kit.entries()) {
        const card = document.createElement('li');
        card.style.setProperty('--order', index);
        const image = new Image(96, 96);
        image.alt = '';
        image.src = '/art/concepts/kit-' + icon + '.webp';
        const name = document.createElement('b');
        name.textContent = label;
        const detail = document.createElement('small');
        detail.textContent = example;
        card.append(image, name, detail);
        cards.append(card);
      }
      scene.append(cards);
    }
    if (lesson.comparison && step === 1) {
      scene.classList.add('concept-with-detail', 'concept-reveal');
      const rows = document.createElement('dl');
      rows.className = 'concept-comparison';
      for (const [index, [actor, response, result]] of lesson.comparison.entries()) {
        const label = document.createElement('dt');
        label.textContent = actor;
        const line = document.createElement('dd');
        const start = document.createElement('span');
        start.textContent = response;
        const end = document.createElement('b');
        end.textContent = result;
        const badge = document.createElement('small');
        badge.className = 'concept-comparison-badge';
        badge.textContent = index === 0 ? '일은 내가' : '스스로';
        line.append(start, end, badge);
        rows.append(label, line);
      }
      scene.append(rows);
    }

    // 일부 단계는 큰 글 아래에 '어느 파일에 적어 두는지'를 묶어서 보여 준다.
    const groups = lesson.files && lesson.files[step];
    if (groups) {
      const list = document.createElement('dl');
      list.className = 'concept-files';
      groups.forEach(([label, ...files]) => {
        const term = document.createElement('dt');
        term.textContent = label;
        const row = document.createElement('dd');
        files.forEach(([where, name]) => {
          const chip = document.createElement('span');
          const owner = document.createElement('small');
          owner.textContent = where;
          const file = document.createElement('code');
          file.textContent = name;
          chip.append(owner, file);
          row.append(chip);
        });
        list.append(term, row);
      });
      scene.append(list);
    }
    return scene;
  };

  window.renderConceptBackdrop = (host, concept, step) => {
    const asset = '/art/concepts/' + concept + '-' + (step + 1);
    const backdrop = document.createElement('div');
    backdrop.className = 'concept-backdrop';
    backdrop.setAttribute('aria-hidden', 'true');

    const picture = document.createElement('picture');
    const source = document.createElement('source');
    source.media = '(prefers-reduced-motion: reduce)';
    source.srcset = asset + '.webp';

    const image = new Image(900, 600);
    image.alt = '';
    image.draggable = false;
    image.addEventListener('error', () => {
      if (!image.currentSrc.endsWith('.webp')) image.src = asset + '.webp';
    }, { once: true });
    picture.append(source, image);
    image.src = asset + '.gif';
    backdrop.append(picture);
    host.replaceChildren(backdrop);
  };
})();
