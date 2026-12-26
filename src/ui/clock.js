// Ciferník jako SVG. Očekává viewBox="-100 -100 200 200".

const NS = 'http://www.w3.org/2000/svg';

export function handAngles(h, m) {
  return { hour: (h % 12) * 30 + m * 0.5, minute: m * 6 };
}

function el(name, attrs) {
  const node = document.createElementNS(NS, name);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  return node;
}

function build(svg, numbers) {
  svg.replaceChildren();
  svg.append(el('circle', { class: 'clock-rim', r: 97 }));
  svg.append(el('circle', { class: 'clock-face', r: 88 }));
  // díl ciferníku, který velká ručička už ujela (jako kus pizzy); ukazuje se jen při vysvětlování
  svg.append(el('path', { class: 'clock-slice', d: '' }));
  for (let i = 0; i < 12; i++) {
    svg.append(el('line', {
      class: 'clock-tick', x1: 0, y1: numbers ? -86 : -84, x2: 0, y2: numbers ? -80 : -68,
      transform: `rotate(${i * 30})`,
    }));
  }
  if (numbers) {
    for (let n = 1; n <= 12; n++) {
      const a = (n * 30 * Math.PI) / 180;
      const text = el('text', {
        class: 'clock-number', x: (Math.sin(a) * 66).toFixed(2), y: (-Math.cos(a) * 66).toFixed(2),
        'text-anchor': 'middle', 'dominant-baseline': 'central', 'data-n': n,
      });
      text.textContent = String(n);
      svg.append(text);
    }
  }
  // velká ručička končí před čísly, aby je nezakrývala
  const hour = el('line', { class: 'clock-hand clock-hour', x1: 0, y1: 8, x2: 0, y2: -34 });
  const minute = el('line', { class: 'clock-hand clock-minute', x1: 0, y1: 10, x2: 0, y2: numbers ? -52 : -62 });
  // velké číslo uprostřed pro úroveň s čísly (jinak skryté)
  const big = el('text', { class: 'clock-big', x: 0, y: 0, 'text-anchor': 'middle', 'dominant-baseline': 'central' });
  svg.append(hour, minute, el('circle', { class: 'clock-pin', r: 5 }), big);
  svg._hands = { hour, minute, angles: null };
}

// výseč od dvanáctky po směru ručiček; m = 15, 30 nebo 45
function slicePath(m, r = 88) {
  if (!m) return '';
  const a = (m * 6 * Math.PI) / 180;
  return `M0 0 L0 ${-r} A${r} ${r} 0 ${m > 30 ? 1 : 0} 1 ${(Math.sin(a) * r).toFixed(2)} ${(-Math.cos(a) * r).toFixed(2)} Z`;
}

// Zvýrazní jednu ručičku (druhá zbledne) a případně rozsvítí číslo na ciferníku.
// hand: 'hour' | 'minute' | cokoli jiného = obě stejně
export function focusClock(svg, { hand = 'both', number = null, slice = null } = {}) {
  svg.querySelector('.clock-slice')?.setAttribute('d', slicePath(slice));
  svg.classList.toggle('focus-hour', hand === 'hour');
  svg.classList.toggle('focus-minute', hand === 'minute');
  for (const text of svg.querySelectorAll('.clock-number')) {
    text.classList.toggle('hot', number !== null && Number(text.dataset.n) === number);
  }
}

// Úroveň s čísly: schová ručičky a uprostřed ukáže velké číslo.
export function setNumbersMode(svg, on) {
  svg.classList.toggle('numbers-only', on);
  if (!on) showNumber(svg, null);
}

// Ukáže číslo uprostřed a rozsvítí ho i na ciferníku (null = nic).
export function showNumber(svg, n) {
  const big = svg.querySelector('.clock-big');
  if (big) big.textContent = n === null ? '' : String(n);
  for (const text of svg.querySelectorAll('.clock-number')) {
    text.classList.toggle('hot', n !== null && Number(text.dataset.n) === n);
  }
}

// nejbližší otočení dopředu, aby ručičky při animaci necouvaly
function forward(previous, target) {
  if (previous === null) return target;
  const delta = (((target - previous) % 360) + 360) % 360;
  return previous + delta;
}

export function renderClock(svg, h, m, { animate = false, numbers = true } = {}) {
  if (!svg._hands) build(svg, numbers);
  const hands = svg._hands;
  const target = handAngles(h, m);
  const next = animate && hands.angles
    ? { hour: forward(hands.angles.hour, target.hour), minute: forward(hands.angles.minute, target.minute) }
    : target;
  // z celé hodiny na další celou: velká ručička oběhne celé kolo, jako na opravdových hodinách
  if (animate && hands.angles && next.minute === hands.angles.minute && next.hour !== hands.angles.hour) {
    next.minute += 360;
  }
  svg.classList.toggle('clock-animate', Boolean(animate && hands.angles));
  hands.hour.style.transform = `rotate(${next.hour}deg)`;
  hands.minute.style.transform = `rotate(${next.minute}deg)`;
  hands.angles = next;
}
