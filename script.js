// Project diagrams: each step highlights the parts of the system it touches.
document.querySelectorAll('[data-system]').forEach((system) => {
  const nodes = system.querySelectorAll('[data-n]');
  const steps = [...system.querySelectorAll('[data-on]')];
  const buttons = steps.map((step) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = step.textContent;
    step.replaceChildren(button);
    return button;
  });
  const select = (index) => {
    const active = steps[index].dataset.on.split(' ');
    nodes.forEach((node) => node.classList.toggle('on', active.includes(node.dataset.n)));
    buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
  };
  buttons.forEach((button, i) => button.addEventListener('click', () => select(i)));
  select(0);
});

// Copy email, shown only where the clipboard is available.
const copy = document.getElementById('copy');
if (navigator.clipboard) {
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
}
