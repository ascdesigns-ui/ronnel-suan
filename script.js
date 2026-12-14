const calm = matchMedia('(prefers-reduced-motion: reduce)');
const el = (tag, props = {}) => Object.assign(document.createElement(tag), props);

/* Headline: Archivo's width and weight axes respond to the pointer. */
(() => {
  const title = document.getElementById('hero-title');
  if (calm.matches) return;
  const text = title.textContent.replace(/\s+/g, ' ').trim();
  const letters = [];
  title.querySelectorAll('.line').forEach((line) => {
    const chars = [...line.textContent.trim()];
    line.setAttribute('aria-hidden', 'true');
    line.replaceChildren(...chars.map((char) => {
      const span = el('span', { textContent: char });
      letters.push({ span, width: 66, goal: 100, x: 0, y: 0 });
      return span;
    }));
  });
  title.prepend(el('span', { className: 'vh', textContent: text }));

  const paint = (l) => {
    l.span.style.fontStretch = `${l.width.toFixed(1)}%`;
    l.span.style.fontWeight = Math.round(560 + Math.max(0, l.width - 100) * 5);
  };
  // Resting positions, measured once so moving the pointer never forces layout.
  const measure = () => {
    letters.forEach((l) => { l.span.style.fontStretch = '100%'; l.span.style.fontWeight = 560; });
    const box = title.getBoundingClientRect();
    letters.forEach((l) => {
      const r = l.span.getBoundingClientRect();
      l.x = r.left + r.width / 2 - box.left;
      l.y = r.top + r.height / 2 - box.top;
    });
    letters.forEach(paint);
  };
  let frame = 0;
  const tick = () => {
    frame = 0;
    let moving = false;
    letters.forEach((l) => {
      const gap = l.goal - l.width;
      if (Math.abs(gap) < 0.2) { if (gap) { l.width = l.goal; paint(l); } return; }
      l.width += gap * 0.11;
      paint(l);
      moving = true;
    });
    if (moving) run();
  };
  const run = () => { if (!frame) frame = requestAnimationFrame(tick); };

  document.fonts.ready.then(() => { measure(); run(); });
  addEventListener('resize', measure);
  if (matchMedia('(hover: hover)').matches) {
    const hero = document.querySelector('.hero');
    hero.addEventListener('pointermove', (event) => {
      const box = title.getBoundingClientRect();
      const x = event.clientX - box.left;
      const y = event.clientY - box.top;
      letters.forEach((l) => {
        const near = Math.max(0, 1 - Math.hypot(l.x - x, l.y - y) / 190);
        l.goal = 100 + 25 * near * near * (3 - 2 * near);
      });
      run();
    });
    hero.addEventListener('pointerleave', () => { letters.forEach((l) => { l.goal = 100; }); run(); });
  }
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
  const sections = links.map((a) => document.querySelector(a.hash));
  const update = () => {
    const line = innerHeight * 0.4;
    let current = -1;
    sections.forEach((s, i) => { if (s.getBoundingClientRect().top <= line) current = i; });
    if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) current = links.length - 1;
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

/* Project systems: draw the connections, then play or choose a step. */
document.querySelectorAll('[data-system]').forEach((system) => {
  const lanes = system.querySelector('.lanes');
  const nodes = Object.fromEntries([...system.querySelectorAll('[data-n]')].map((n) => [n.dataset.n, n]));
  const steps = [...system.querySelectorAll('[data-on]')];
  const sets = steps.map((s) => s.dataset.on.split(' '));
  const play = system.querySelector('.play');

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

  const buttons = steps.map((step) => {
    const button = el('button', { type: 'button', textContent: step.textContent });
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
    buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(i === index)));
  };

  let timer = 0;
  const stop = () => { clearInterval(timer); timer = 0; play.textContent = 'Play'; };
  const start = () => {
    clearInterval(timer);
    select(0);
    play.textContent = 'Pause';
    timer = setInterval(() => {
      select(current + 1);
      if (current === steps.length - 1) stop();
    }, 1900);
  };
  buttons.forEach((b, i) => b.addEventListener('click', () => { stop(); select(i); }));
  play.hidden = false;
  play.addEventListener('click', () => (timer ? stop() : start()));
  select(0);

  // Plays once when it comes into view, unless the visitor has already used it.
  if (!calm.matches) {
    let touched = false;
    system.addEventListener('click', () => { touched = true; });
    const seen = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      seen.disconnect();
      if (!touched) start();
    }, { threshold: 0.55 });
    seen.observe(lanes);
  }
});

/* Technology finder: which projects used it, taken from each project's list. */
(() => {
  const projects = [...document.querySelectorAll('.project')].map((p) => ({
    id: p.id,
    name: p.querySelector('.project-name strong').textContent,
    tech: p.querySelector('.tech').lastChild.textContent.split(', '),
  }));
  const featured = [...new Set(projects.flatMap((p) => p.tech))];
  const listed = [...document.querySelectorAll('.tools dd')].slice(1)
    .flatMap((dd) => dd.textContent.replace(/AWS \((.*?)\)/, 'AWS, $1').split(', '));
  const extra = ['RAG', 'CAG', 'Vector databases', 'Zapier', 'n8n', 'Model Context Protocol (MCP)'];
  const uses = (t) => projects.filter((p) => p.tech.includes(t));
  const all = [...new Set([...featured, ...listed, ...extra])].sort((a, b) => uses(b).length - uses(a).length);

  const chips = document.getElementById('chips');
  const input = document.getElementById('tech-search');
  const result = document.getElementById('finder-result');
  const key = (t) => t.toLowerCase().replace(/[\s.\-]/g, '');

  const show = (tech) => {
    chips.querySelectorAll('.chip').forEach((c) => c.setAttribute('aria-pressed', String(c.textContent === tech)));
    const found = uses(tech);
    result.replaceChildren(el('strong', { textContent: tech }));
    if (!found.length) { result.append('Part of Ronnel’s wider toolkit, outside the four projects above.'); return; }
    result.append('Used in ');
    found.forEach((p, i) => {
      if (i) result.append(i === found.length - 1 ? ' and ' : ', ');
      result.append(el('a', { href: `#${p.id}`, textContent: p.name }));
    });
    result.append('.');
  };
  const render = () => {
    const query = key(input.value);
    const matches = query ? all.filter((t) => key(t).includes(query)) : featured.slice().sort((a, b) => uses(b).length - uses(a).length);
    chips.replaceChildren(...matches.map((t) => {
      const chip = el('button', { type: 'button', className: 'chip', textContent: t });
      chip.addEventListener('click', () => show(t));
      return chip;
    }));
    if (!matches.length) {
      chips.replaceChildren();
      result.replaceChildren(el('strong', { textContent: 'Not on the list' }), 'It isn’t in the CV, but you can ', el('a', { href: '#contact', textContent: 'ask Ronnel about it' }), '.');
    } else {
      show(matches.find((t) => key(t) === query) || matches[0]);
    }
  };
  input.addEventListener('input', render);
  document.getElementById('finder').hidden = false;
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
