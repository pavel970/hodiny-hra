// Pizza a koláč pro úroveň s díly. Očekává viewBox="-100 -100 200 200".
// m říká, kolik jídla je vidět: 0 = celé, 15 = čtvrtka, 30 = půlka, 45 = tři čtvrtě
// (stejně jako velká ručička na hodinách, od dvanáctky po směru ručiček).

const NS = 'http://www.w3.org/2000/svg';
let counter = 0;

const SPOTS = [[26, -46], [52, -20], [-28, -48], [-52, -18], [46, 30], [22, 54], [-24, 52], [-50, 26]];

const DRAWINGS = {
  pizza: () => `
    <circle class="food-crust" r="86"/>
    <circle class="food-cheese" r="75"/>
    ${SPOTS.map(([x, y]) => `<circle class="food-salami" cx="${x}" cy="${y}" r="10"/>`).join('')}`,
  cake: () => `
    <circle class="food-pastry" r="86"/>
    <circle class="food-plum" r="73"/>
    ${SPOTS.map(([x, y]) => `<circle class="food-crumb" cx="${x}" cy="${y}" r="6"/>`).join('')}`,
};

// výseč od dvanáctky po směru ručiček
export function sectorPath(m, r = 120) {
  if (!m) return '';
  const a = (m * 6 * Math.PI) / 180;
  const x = (Math.sin(a) * r).toFixed(2);
  const y = (-Math.cos(a) * r).toFixed(2);
  return `M0 0 L0 ${-r} A${r} ${r} 0 ${m > 30 ? 1 : 0} 1 ${x} ${y} Z`;
}

export function renderFood(svg, kind, m) {
  const id = svg._clipId ??= `food-clip-${++counter}`;
  const clip = m ? `<clipPath id="${id}"><path d="${sectorPath(m)}"/></clipPath>` : '';
  svg.innerHTML = `
    ${clip}
    <circle class="food-plate" r="97"/>
    <circle class="food-gone" r="86"/>
    <g ${m ? `clip-path="url(#${id})"` : ''}>
      ${(DRAWINGS[kind] ?? DRAWINGS.pizza)()}
    </g>
    <path class="food-cut" d="M0 -90 V90 M-90 0 H90"/>`;
}
