const calm = matchMedia('(prefers-reduced-motion: reduce)');
const el = (tag, props = {}) => Object.assign(document.createElement(tag), props);

/* Tabs: one panel at a time, with arrow keys, Home and End. */
const tabset = (tabs, panels, changed = () => {}) => {
  const select = (index) => {
    tabs.forEach((tab, i) => {
      tab.setAttribute('aria-selected', String(i === index));
      tab.tabIndex = i === index ? 0 : -1;
      panels[i].classList.toggle('show', i === index);
    });
    changed(index);
  };
  panels.forEach((panel, i) => {
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', tabs[i].id);
  });
  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => select(i));
    tab.addEventListener('keydown', (event) => {
      const to = { ArrowDown: i + 1, ArrowRight: i + 1, ArrowUp: i - 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[event.key];
      if (to === undefined) return;
      event.preventDefault();
      const target = (to + tabs.length) % tabs.length;
      select(target);
      tabs[target].focus();
    });
  });
  return select;
};

/* Headline: letters open to full width once on load. The hover lift is in the CSS. */
(() => {
  const title = document.getElementById('hero-title');
  if (calm.matches) return;
  const text = title.textContent.replace(/\s+/g, ' ').trim();
  const letters = [];
  title.querySelectorAll('.line').forEach((line) => {
    const words = line.textContent.trim().split(/\s+/).map((word) => {
      const rise = el('span', { className: 'rise' });
      rise.append(...[...word].map((char) => {
        const span = el('span', { textContent: char });
        span.style.fontStretch = '66%';
        letters.push(span);
        return span;
      }));
      const outer = el('span', { className: 'word' });
      outer.append(rise);
      return outer;
    });
    line.setAttribute('aria-hidden', 'true');
    line.replaceChildren(...words.flatMap((word, i) => (i ? [' ', word] : [word])));
  });
  title.prepend(el('span', { className: 'vh', textContent: text }));

  let width = 66;
  const open = () => {
    width += (100 - width) * 0.11;
    if (width > 99.8) width = 100;
    letters.forEach((span) => { span.style.fontStretch = width === 100 ? '' : `${width.toFixed(1)}%`; });
    if (width < 100) requestAnimationFrame(open);
  };
  document.fonts.ready.then(() => requestAnimationFrame(open));
})();

/* Desk: every object responds to a click, tap or key press. */
(() => {
  const band = document.querySelector('.hero-band');
  const scene = band.querySelector('.scene');
  const note = document.getElementById('desk-note');
  const say = (...parts) => note.replaceChildren(...parts);

  const projects = [
    ['plux', 'PLUX', '', 'Digital asset wallet'],
    ['ai-task', 'AI Task', 'Management', 'Workforce planning'],
    ['digi-job', 'Digi-job', '', 'Talent platform'],
    ['dts-lawfirm', 'DTS-Lawfirm', '', 'Legal practice platform'],
  ];
  const lines = ['screen-small', 'screen-big', 'screen-big2'].map((id) => document.getElementById(id));
  const keys = [...scene.querySelectorAll('.keys path')];
  let project = -1;
  let typing = 0;
  const type = (texts) => {
    clearInterval(typing);
    keys.forEach((k) => k.classList.remove('down'));
    if (calm.matches) { lines.forEach((l, i) => { l.textContent = texts[i]; }); return; }
    lines.forEach((l) => { l.textContent = ''; });
    const total = texts.join('').length;
    let count = 0;
    typing = setInterval(() => {
      count += 1;
      let left = count;
      lines.forEach((l, i) => { l.textContent = texts[i].slice(0, Math.max(0, left)); left -= texts[i].length; });
      keys.forEach((k) => k.classList.remove('down'));
      if (count >= total) clearInterval(typing);
      else keys[Math.floor(Math.random() * keys.length)].classList.add('down');
    }, 38);
  };

  const hover = matchMedia('(hover: hover)').matches;
  const next = () => {
    project = (project + 1) % projects.length;
    const [id, first, second, kind] = projects[project];
    type([kind, first, second]);
    say(`On screen: ${`${first} ${second}`.trim()}. `, el('a', { href: `#${id}`, textContent: 'See how it works' }));
  };
  const button = (id, act) => {
    const thing = document.getElementById(id);
    thing.setAttribute('role', 'button');
    thing.setAttribute('tabindex', '0');
    thing.setAttribute('aria-label', thing.dataset.label);
    thing.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      act();
    });
    return thing;
  };

  const lamp = button('lamp', () => toggleLamp());
  const toggleLamp = () => {
    const on = band.classList.toggle('night');
    lamp.setAttribute('aria-pressed', String(on));
    say(on ? 'Lamp on. Some questions need a quiet evening.' : 'Lamp off. Back to daylight.');
  };
  lamp.setAttribute('aria-pressed', 'false');
  lamp.addEventListener('click', toggleLamp);

  // Laptop: hovering moves through the projects. Touch screens tap instead.
  const laptop = button('laptop', next);
  let browsing = 0;
  laptop.addEventListener('pointerenter', (event) => {
    if (event.pointerType === 'touch') return;
    next();
    clearInterval(browsing);
    browsing = setInterval(next, 3200);
  });
  laptop.addEventListener('pointerleave', () => clearInterval(browsing));
  laptop.addEventListener('click', (event) => { if (event.pointerType === 'touch' || !hover) next(); });

  say(`${hover ? 'Hover over' : 'Tap'} the laptop to see projects, or switch on the lamp.`);
  note.hidden = false;
  if (calm.matches) return;

  // The notebook and coffee loops rest while the desk is off screen.
  new IntersectionObserver(([entry]) => scene.classList.toggle('still', !entry.isIntersecting)).observe(scene);

  // Depth: nearer objects shift further as the pointer moves.
  if (!hover) return;
  const layers = [...scene.querySelectorAll('[data-depth]')].map((g) => ({ g, depth: Number(g.dataset.depth) }));
  let goal = 0, now = 0, frame = 0;
  const tick = () => {
    now += (goal - now) * 0.08;
    layers.forEach(({ g, depth }) => g.setAttribute('transform', `translate(${(-now * depth).toFixed(2)} 0)`));
    frame = Math.abs(goal - now) > 0.002 ? requestAnimationFrame(tick) : 0;
  };
  const move = (value) => { goal = value; if (!frame) frame = requestAnimationFrame(tick); };
  band.addEventListener('pointermove', (event) => move((event.clientX / innerWidth) * 2 - 1));
  band.addEventListener('pointerleave', () => move(0));
})();

/* Navigation: mark the section being read. */
(() => {
  const links = [...document.querySelectorAll('nav a')];
  // Contact is included so no link stays marked once the reader gets there.
  const sections = [...links.map((a) => document.querySelector(a.hash)), document.getElementById('contact')];
  const update = () => {
    const line = innerHeight * 0.4;
    let current = -1;
    sections.forEach((s, i) => { if (s.getBoundingClientRect().top <= line) current = i; });
    if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) current = sections.length - 1;
    links.forEach((a, i) => (i === current ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
  };
  let queued = false;
  addEventListener('scroll', () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; update(); });
  }, { passive: true });
  update();
})();

/* Navbar: out of the way while reading down, back as soon as the reader scrolls up. */
(() => {
  const bar = document.querySelector('.site-nav');
  // Clamped so the bounce at either end of the page on phones is not read as a direction.
  const position = () => Math.max(0, Math.min(scrollY, document.documentElement.scrollHeight - innerHeight));
  let last = position();
  addEventListener('scroll', () => {
    const now = position();
    if (now < 80) bar.classList.remove('away');
    else if (Math.abs(now - last) < 8) return; // ignore tiny movements
    else bar.classList.toggle('away', now > last);
    last = now;
  }, { passive: true });
})();

/* Core expertise: hover, tap or use the arrow keys to change the panel. */
(() => {
  const grid = document.getElementById('expertise-grid');
  const tabs = [...grid.querySelectorAll('.tab')];
  const panels = tabs.map((tab) => document.getElementById(tab.getAttribute('aria-controls')));
  const select = tabset(tabs, panels);
  tabs.forEach((tab, i) => tab.addEventListener('pointerenter', (event) => { if (event.pointerType === 'mouse') select(i); }));
  grid.querySelector('.tabs').hidden = false;
  grid.classList.add('live');
  select(0);

  // Planning board: each note moves from Plan to Build to Ship, then starts again.
  const columns = ['Plan', 'Build', 'Ship'];
  const notes = [...grid.querySelectorAll('.note')].map((node) => ({ node, name: node.dataset.note, col: Number(node.dataset.col) }));
  let order = notes.slice();
  const arrange = () => {
    const filled = [0, 0, 0];
    order.forEach((n) => {
      n.node.style.transform = `translate(${22 + n.col * 138}px, ${50 + filled[n.col] * 50}px)`;
      filled[n.col] += 1;
      n.node.setAttribute('aria-label', `${n.name}, in ${columns[n.col]}. Move to ${columns[(n.col + 1) % 3]}`);
    });
  };
  const advance = (n) => {
    n.col = (n.col + 1) % 3;
    order = order.filter((other) => other !== n).concat(n);
    arrange();
  };
  notes.forEach((n) => {
    n.node.setAttribute('role', 'button');
    n.node.setAttribute('tabindex', '0');
    n.node.addEventListener('click', () => advance(n));
    n.node.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      advance(n);
    });
  });
  arrange();
  grid.querySelector('.board-hint').hidden = false;
})();

/* Project systems: draw the connections, then play or choose a step. */
document.querySelectorAll('[data-system]').forEach((system) => {
  const lanes = system.querySelector('.lanes');
  const nodes = Object.fromEntries([...system.querySelectorAll('[data-n]')].map((n) => [n.dataset.n, n]));
  const steps = [...system.querySelectorAll('[data-on]')];
  const sets = steps.map((s) => s.dataset.on.split(' '));
  const trace = system.querySelector('.trace');
  trace.classList.add('live');
  trace.querySelector('.trace-head').append(el('p', { className: 'trace-hint', textContent: 'Choose a step, use the arrows, or select a box in the diagram.' }));
  const chevron = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
  const prev = el('button', { type: 'button', className: 'step-nav', innerHTML: chevron('M15 5l-7 7 7 7') });
  const next = el('button', { type: 'button', className: 'step-nav', innerHTML: chevron('M9 5l7 7-7 7') });
  prev.setAttribute('aria-label', 'Previous step');
  next.setAttribute('aria-label', 'Next step');
  const count = el('p', { className: 'step-count' });
  const controls = el('div', { className: 'step-controls' });
  controls.append(count, prev, next);
  trace.append(controls);

  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'wires');
  const path = (cls) => {
    const p = document.createElementNS(NS, 'path');
    if (cls) { p.setAttribute('class', cls); p.setAttribute('pathLength', '1'); }
    return p;
  };
  const edges = lanes.dataset.edges.split(' ').map((pair) => {
    const [from, to] = pair.split('-');
    return { from, to, base: path(), flow: path('flow') };
  });
  svg.append(...edges.map((e) => e.base), ...edges.map((e) => e.flow));
  lanes.prepend(svg);

  const draw = () => {
    const box = lanes.getBoundingClientRect();
    edges.forEach((e) => {
      const a = nodes[e.from].getBoundingClientRect();
      const b = nodes[e.to].getBoundingClientRect();
      let d;
      if (Math.abs(a.top - b.top) < 4) {
        const y = a.top + a.height / 2 - box.top;
        d = `M${a.right - box.left} ${y}H${b.left - box.left}`;
      } else {
        const x1 = a.left + a.width / 2 - box.left, y1 = a.bottom - box.top;
        const x2 = b.left + b.width / 2 - box.left, y2 = b.top - box.top;
        const mid = (y1 + y2) / 2;
        d = `M${x1} ${y1}C${x1} ${mid} ${x2} ${mid} ${x2} ${y2}`;
      }
      e.base.setAttribute('d', d);
      e.flow.setAttribute('d', d);
    });
  };
  new ResizeObserver(draw).observe(lanes);

  const buttons = steps.map((step, i) => {
    const button = el('button', { type: 'button' });
    button.append(el('span', { className: 'step-num', textContent: String(i + 1) }), el('span', { textContent: step.textContent }));
    step.replaceChildren(button);
    return button;
  });
  let current = 0;
  const select = (index) => {
    current = index;
    const now = sets[index];
    const reach = now.concat(sets[index - 1] || []);
    Object.entries(nodes).forEach(([id, n]) => n.classList.toggle('on', now.includes(id)));
    edges.forEach((e) => e.flow.classList.toggle('on', now.includes(e.to) && reach.includes(e.from)));
    buttons.forEach((b, i) => {
      b.setAttribute('aria-pressed', String(i === index));
      b.classList.toggle('done', i < index);
    });
    count.textContent = `Step ${index + 1} of ${steps.length}`;
    prev.disabled = index === 0;
    next.disabled = index === steps.length - 1;
  };

  let timer = 0;
  const stop = () => { clearInterval(timer); timer = 0; trace.classList.remove('playing'); };
  const start = () => {
    clearInterval(timer);
    trace.classList.add('playing');
    select(0);
    timer = setInterval(() => (current === steps.length - 1 ? stop() : select(current + 1)), 2200);
  };
  buttons.forEach((b, i) => b.addEventListener('click', () => { stop(); select(i); }));
  prev.addEventListener('click', () => { stop(); select(Math.max(0, current - 1)); });
  next.addEventListener('click', () => { stop(); select(Math.min(steps.length - 1, current + 1)); });
  // With no pause button, any click on a step, arrow or box stops it, and so does tabbing into it.
  system.addEventListener('focusin', stop);
  select(0);

  // Clicking a part of the diagram jumps to the first step that uses it.
  Object.entries(nodes).forEach(([id, node]) => {
    const step = sets.findIndex((set) => set.includes(id));
    if (step < 0) return;
    node.classList.add('can');
    node.addEventListener('click', () => { stop(); select(step); });
  });

  // The project viewer says when this diagram is on show.
  const project = system.closest('.project');
  // It plays through once, when the diagram scrolls into view inside the pop-up.
  let seen = null;
  project.addEventListener('work:show', () => {
    stop();
    select(0);
    if (calm.matches) return;
    seen?.disconnect();
    seen = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      seen.disconnect();
      start();
    }, { root: project, threshold: 0.6 });
    seen.observe(system);
  });
  project.addEventListener('work:hide', () => { seen?.disconnect(); stop(); });
});

/* Work: each card opens its project in a modal. Links to a project anywhere on the page do the same. */
(() => {
  const dialogs = [...document.querySelectorAll('.modal')];
  const names = dialogs.map((d) => d.querySelector('.project-title').textContent);
  const arrow = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6"/></svg>';
  let opener = null;

  const open = (index) => {
    const dialog = dialogs[index];
    if (!opener) opener = document.activeElement;
    dialogs.forEach((d) => { if (d.open && d !== dialog) d.close(); });
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    dialog.querySelector('.modal-close').focus();
    dialog.dispatchEvent(new Event('work:show'));
  };

  dialogs.forEach((dialog, i) => {
    const card = document.getElementById(dialog.dataset.card);
    card.querySelector('.card-open').addEventListener('click', () => { opener = null; open(i); });
    dialog.querySelector('.modal-close').addEventListener('click', () => dialog.close());
    // A click on the dimmed area outside the sheet closes it.
    dialog.addEventListener('click', (event) => { if (event.target === dialog) dialog.close(); });
    const next = dialog.querySelector('.next-work');
    next.innerHTML = `<span>Next: ${names[(i + 1) % names.length]}</span>${arrow}`;
    next.addEventListener('click', () => open((i + 1) % dialogs.length));
    dialog.addEventListener('close', () => {
      dialog.dispatchEvent(new Event('work:hide'));
      // Back to whatever opened the first project, once no project is showing.
      if (dialogs.some((d) => d.open)) return;
      if (opener && opener.isConnected) opener.focus({ preventScroll: true });
      opener = null;
    });
  });

  const fromHash = (hash) => dialogs.findIndex((d) => `#${d.dataset.card}` === hash);
  document.addEventListener('click', (event) => {
    const link = event.target.closest('a[href^="#"]');
    const index = link ? fromHash(link.hash) : -1;
    if (index < 0) return;
    event.preventDefault();
    opener = link;
    open(index);
  });
  if (fromHash(location.hash) >= 0) open(fromHash(location.hash));
})();

/* Skills: one toolkit to filter, search and choose from. Each tool says where it was used. */
(() => {
  const toolkit = document.getElementById('toolkit');
  const projects = [...document.querySelectorAll('.project')].map((p) => ({
    id: p.dataset.card,
    name: p.querySelector('.project-title').textContent,
    tech: [...p.querySelectorAll('.tech li')].map((li) => li.textContent),
  }));
  // Tools share the colour they have in the project lists.
  const colour = Object.fromEntries([...document.querySelectorAll('.tech li')].map((li) => [li.textContent, li.className]));
  const uses = (t) => projects.filter((p) => p.tech.includes(t));
  const groups = [...document.querySelectorAll('.tools > div')].map((row) => ({
    name: row.querySelector('dt').textContent,
    tools: row.querySelector('dd').textContent
      .replace(/AWS \((.*?)\)/, (m, list) => ['AWS', ...list.split(', ').map((s) => `AWS ${s}`)].join(', '))
      .split(', '),
  }));
  const all = groups.flatMap((g) => g.tools.map((name) => ({ name, group: g.name })));

  const chips = document.getElementById('chips');
  const input = document.getElementById('tech-search');
  const result = document.getElementById('finder-result');
  const count = document.getElementById('tool-count');
  const filters = document.getElementById('filters');
  const key = (t) => t.toLowerCase().replace(/[\s.\-()]/g, '');
  const PROJECTS = 'In the projects';
  let area = PROJECTS;
  const idle = () => result.replaceChildren(el('strong', { textContent: 'Choose a tool' }), 'See where Ronnel used it, or which part of his toolkit it belongs to.');

  const show = (tool) => {
    all.forEach((t) => t.chip.setAttribute('aria-pressed', String(t === tool)));
    const found = uses(tool.name);
    result.replaceChildren(el('span', { className: 'area', textContent: tool.group }), el('strong', { textContent: tool.name }));
    if (!found.length) { result.append('Part of Ronnel’s wider toolkit, outside the four projects above.'); return; }
    result.append('Used in ');
    found.forEach((p, i) => {
      if (i) result.append(i === found.length - 1 ? ' and ' : ', ');
      result.append(el('a', { href: `#${p.id}`, textContent: p.name }));
    });
    result.append('.');
  };

  all.forEach((t) => {
    t.chip = el('button', { type: 'button', className: colour[t.name] ? `chip ${colour[t.name]}` : 'chip', textContent: t.name });
    t.chip.setAttribute('aria-pressed', 'false');
    t.chip.addEventListener('click', () => show(t));
  });
  chips.append(...all.map((t) => t.chip));

  const inArea = (t, name) => (name === 'All' ? true : name === PROJECTS ? uses(t.name).length > 0 : t.group === name);
  const areaButtons = [PROJECTS, 'All', ...groups.map((g) => g.name)].map((name) => {
    const n = all.filter((t) => inArea(t, name)).length;
    const button = el('button', { type: 'button', className: 'filter', textContent: name });
    button.append(el('span', { textContent: String(n) }));
    button.addEventListener('click', () => { area = name; input.value = ''; render(); });
    return button;
  });
  filters.append(...areaButtons);

  const render = () => {
    const query = key(input.value);
    const showing = all.filter((t) => (query ? key(t.name).includes(query) : inArea(t, area)));
    all.forEach((t) => { t.chip.hidden = !showing.includes(t); });
    areaButtons.forEach((b) => b.setAttribute('aria-pressed', String(!query && b.firstChild.textContent === area)));
    count.textContent = query
      ? `${showing.length} ${showing.length === 1 ? 'tool matches' : 'tools match'} “${input.value.trim()}”`
      : `${showing.length} ${showing.length === 1 ? 'tool' : 'tools'}${area === 'All' ? '' : area === PROJECTS ? ' used in the four projects' : ` in ${area.toLowerCase()}`}`;
    if (query && !showing.length) {
      result.replaceChildren(el('strong', { textContent: 'Not on the list' }), 'It isn’t in the CV, but you can ', el('a', { href: '#contact', textContent: 'ask Ronnel about it' }), '.');
    } else if (query && showing.length === 1) {
      show(showing[0]);
    }
  };
  input.addEventListener('input', render);

  // Pointing at a focus area lights up the tools of its project.
  document.querySelectorAll('.focus-item').forEach((item) => {
    const project = projects.find((p) => p.id === item.dataset.project);
    const on = () => {
      chips.classList.add('focusing');
      all.forEach((t) => t.chip.classList.toggle('lit', project.tech.includes(t.name)));
    };
    const off = () => chips.classList.remove('focusing');
    item.addEventListener('pointerenter', on);
    item.addEventListener('pointerleave', off);
    item.addEventListener('focus', on);
    item.addEventListener('blur', off);
  });

  toolkit.hidden = false;
  idle();
  render();
})();

/* Contact: the chosen reason becomes the email subject. */
(() => {
  const reasons = document.getElementById('reasons');
  const email = document.getElementById('email');
  const update = () => {
    email.href = `mailto:ronnelsuan.rs@gmail.com?subject=${encodeURIComponent(reasons.querySelector(':checked').value)}`;
  };
  reasons.hidden = false;
  reasons.addEventListener('change', update);
  update();

  const copy = document.getElementById('copy');
  if (!navigator.clipboard) return;
  const status = document.getElementById('copy-status');
  let timer;
  copy.hidden = false;
  copy.addEventListener('click', async () => {
    let message = 'Email copied';
    try {
      await navigator.clipboard.writeText('ronnelsuan.rs@gmail.com');
    } catch {
      message = 'Couldn’t copy. Select the email instead.';
    }
    copy.textContent = status.textContent = message;
    clearTimeout(timer);
    timer = setTimeout(() => { copy.textContent = 'Copy email'; status.textContent = ''; }, 2500);
  });
})();
