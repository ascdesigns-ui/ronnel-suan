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
    placeTip();
  };

  // Guide over the lamp while the pointer or keyboard focus is on it.
  const tip = el('span', { className: 'desk-tip' });
  tip.setAttribute('aria-hidden', 'true');
  band.append(tip);
  const placeTip = () => {
    if (!tip.classList.contains('show')) return;
    const on = band.classList.contains('night');
    tip.textContent = `Switch ${on ? 'off' : 'on'} lamp`;
    const shade = lamp.querySelector('.dark').getBoundingClientRect();
    const box = band.getBoundingClientRect();
    tip.style.left = `${shade.left + shade.width / 2 - box.left}px`;
    tip.style.top = `${shade.top - box.top}px`;
  };
  const showTip = () => { tip.classList.add('show'); placeTip(); };
  const hideTip = () => tip.classList.remove('show');
  lamp.addEventListener('pointerenter', (event) => { if (event.pointerType !== 'touch') showTip(); });
  lamp.addEventListener('pointerleave', hideTip);
  lamp.addEventListener('focus', showTip);
  lamp.addEventListener('blur', hideTip);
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
  const links = [...document.querySelectorAll('nav a[href^="#"]')];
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
  const dialogs = [...document.querySelectorAll('.modal.project')];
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

/* Skills: the toolkit moves past in three rows. Tools from the projects keep their colours. */
(() => {
  const toolkit = document.getElementById('toolkit');
  const marquee = document.getElementById('marquee');
  const projects = [...document.querySelectorAll('.project')].map((p) => ({
    id: p.dataset.card,
    tech: [...p.querySelectorAll('.tech li')].map((li) => li.textContent),
  }));
  const colour = Object.fromEntries([...document.querySelectorAll('.tech li')].map((li) => [li.textContent, li.className]));
  const groups = Object.fromEntries([...document.querySelectorAll('.tools > div')].map((row) => [
    row.querySelector('dt').textContent,
    row.querySelector('dd').textContent
      .replace(/AWS \((.*?)\)/, (m, list) => ['AWS', ...list.split(', ').map((s) => `AWS ${s}`)].join(', '))
      .split(', '),
  ]));
  const rows = [
    ['Leadership', 'Languages and web', 'Security and custody'],
    ['Frameworks', 'Data and messaging', 'AI and automation'],
    ['Cloud', 'DevOps'],
  ].map((names) => names.flatMap((n) => groups[n] || []));
  const total = Object.values(groups).flat().length;
  document.getElementById('tool-count').textContent = `${total} tools across ${Object.keys(groups).length} areas`;

  const chips = [];
  const list = (tools, copy) => {
    const ul = el('ul');
    if (copy) ul.setAttribute('aria-hidden', 'true');
    ul.append(...tools.map((t) => {
      const li = el('li', { className: colour[t] ? `chip ${colour[t]}` : 'chip', textContent: t });
      li.dataset.tool = t;
      chips.push(li);
      return li;
    }));
    return ul;
  };
  rows.forEach((tools) => {
    const track = el('div', { className: 'marquee-track' });
    // Two copies side by side, so the row loops without a gap.
    track.append(list(tools, false), list(tools, true));
    const row = el('div', { className: 'marquee-row' });
    row.append(track);
    marquee.append(row);
  });
  toolkit.hidden = false;

  // Every row moves at the same speed, whatever its length.
  const pace = () => marquee.querySelectorAll('.marquee-track').forEach((track) => {
    track.style.setProperty('--dur', `${Math.round(track.scrollWidth / 2 / 40)}s`);
  });
  pace();
  document.fonts.ready.then(pace);


  // Pointing at a focus area lights up the tools of its project.
  document.querySelectorAll('.focus-item').forEach((item) => {
    const project = projects.find((p) => p.id === item.dataset.project);
    const on = () => {
      marquee.classList.add('focusing');
      chips.forEach((c) => c.classList.toggle('lit', project.tech.includes(c.dataset.tool)));
    };
    const off = () => marquee.classList.remove('focusing');
    item.addEventListener('pointerenter', on);
    item.addEventListener('pointerleave', off);
    item.addEventListener('focus', on);
    item.addEventListener('blur', off);
  });
})();

/* Contact: copy the email address. */
(() => {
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


/* Let's talk: a short form in a modal. It writes the email for the reader's own email app. */
(() => {
  const dialog = document.getElementById('talk');
  const form = document.getElementById('talk-form');
  const formView = dialog.querySelector('.talk-form-view');
  const done = document.getElementById('talk-done');
  const address = 'ronnelsuan.rs@gmail.com';
  let opener = null;
  let written = '';

  const open = (event) => {
    event.preventDefault();
    opener = event.currentTarget;
    formView.hidden = false;
    done.hidden = true;
    dialog.showModal();
    dialog.scrollTop = 0;
    form.querySelector(':checked').focus();
  };
  document.querySelectorAll('.talk, .talk-cta').forEach((a) => a.addEventListener('click', open));
  dialog.querySelectorAll('.modal-close, .talk-close').forEach((b) => b.addEventListener('click', () => dialog.close()));
  dialog.addEventListener('click', (event) => { if (event.target === dialog) dialog.close(); });
  dialog.addEventListener('close', () => {
    if (!done.hidden) { form.reset(); form.querySelectorAll('[aria-invalid]').forEach(clear); }
    if (opener && opener.isConnected) opener.focus({ preventScroll: true });
  });

  const checks = {
    name: (v) => (v ? '' : 'Enter your name.'),
    email: (v) => (!v ? 'Enter your email address.' : /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? '' : 'Enter an email address like name@company.com.'),
    message: (v) => (v ? '' : 'Write a short message, even a line or two.'),
  };
  const clear = (input) => {
    input.removeAttribute('aria-invalid');
    const error = document.getElementById(`${input.id}-error`);
    if (error) error.textContent = '';
  };
  const check = (input) => {
    const message = checks[input.name](input.value.trim());
    document.getElementById(`${input.id}-error`).textContent = message;
    if (message) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid');
    return !message;
  };
  Object.keys(checks).forEach((name) => {
    const input = form.elements[name];
    // Check when the reader leaves a field, then keep the message current once it has shown.
    input.addEventListener('blur', () => { if (input.value.trim()) check(input); });
    input.addEventListener('input', () => { if (input.hasAttribute('aria-invalid')) check(input); });
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const invalid = Object.keys(checks).map((n) => form.elements[n]).filter((input) => !check(input));
    if (invalid.length) { invalid[0].focus(); return; }
    const f = form.elements;
    const name = f.name.value.trim();
    const company = f.company.value.trim();
    const subject = `${f.reason.value}: ${name}${company ? `, ${company}` : ''}`;
    written = `${f.message.value.trim()}\n\n${name}${company ? `\n${company}` : ''}\n${f.email.value.trim()}`;
    el('a', { href: `mailto:${address}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(written)}` }).click();
    formView.hidden = true;
    done.hidden = false;
    done.focus();
  });

  const copy = document.getElementById('talk-copy');
  const status = document.getElementById('talk-copy-status');
  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(written);
      copy.textContent = status.textContent = 'Copied';
    } catch {
      copy.textContent = status.textContent = 'Couldn’t copy';
    }
    setTimeout(() => { copy.textContent = 'Copy your message'; status.textContent = ''; }, 2500);
  });
})();
