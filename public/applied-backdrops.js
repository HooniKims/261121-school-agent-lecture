(() => {
  // Each prop is a cutout. Moving the sheet, lens or stamp independently keeps the desk still.
  const scenes = {
    13: ['recorder', 'handouts', 'record'],
    14: ['folder', 'handouts', 'file'],
    15: ['clipboard', 'handouts', 'write'],
    16: ['folder', 'stamp', 'seal'],
    17: ['recorder', 'folder', 'play'],
    18: ['handouts', 'lens', 'inspect'],
    19: ['clock', null, 'rest'],
    20: ['bus', null, 'ride'],
    21: ['handouts', 'clipboard', 'draft'],
    22: ['folder', 'handouts', 'open'],
    23: ['clipboard', 'stamp', 'check'],
    24: ['calculator', 'handouts', 'count'],
    25: ['handouts', 'stamp', 'approve'],
    26: ['folder', 'lens', 'search'],
    27: ['clipboard', 'lens', 'compare'],
    28: ['clipboard', 'handouts', 'bind'],
    29: ['folder', 'clipboard', 'exchange'],
    30: ['handouts', 'clipboard', 'flip']
  };

  const backplates = {
    record:'foundation-cover', file:'reuse-kit', write:'foundation-worksheet', seal:'approval-tray',
    play:'agent-studio', inspect:'foundation-worksheet', rest:'classroom/break', ride:'foundation-desks',
    draft:'approval-tray', open:'reuse-kit', check:'foundation-desks', count:'foundation-merge',
    approve:'approval-tray', search:'reuse-kit', compare:'unchecked-notice', bind:'foundation-merge',
    exchange:'foundation-relay', flip:'foundation-worksheet'
  };

  const prop = (name, role) => '<img class="applied-prop applied-' + role + '" src="/art/classroom/' + name + '.webp" width="330" height="330" alt="" draggable="false">';

  window.renderAppliedBackdrop = (host, n) => {
    if (!scenes[n]) {
      if (host.firstChild) host.replaceChildren();
      return;
    }
    if (host.firstElementChild?.dataset.ambientBackground === String(n)) return;

    const [main, second, action] = scenes[n];
    const group = document.createElement('div');
    group.dataset.ambientBackground = n;
    group.dataset.action = action;
    group.setAttribute('aria-hidden','true');
    group.className = 'applied-ambient-motion';
    const cues = {
      record: '<div class="applied-wave"><i></i><i></i><i></i><i></i><i></i></div>',
      play: '<div class="applied-rings"><i></i><i></i></div>',
      rest: '<div class="applied-tick"></div>',
      ride: '<div class="applied-road"></div>',
      count: '<div class="applied-key"></div>',
      write: '<div class="applied-pencil"></div>'
    };
    group.innerHTML = '<div class="applied-halo"></div><div class="applied-wash"><img src="/art/' + backplates[action] + '.webp" width="500" height="335" alt=""></div><div class="applied-still-life">' +
      prop(main,'main') + (second ? prop(second,'second') : '') + (cues[action] || '') + '</div>';
    host.replaceChildren(group);
  };
})();
