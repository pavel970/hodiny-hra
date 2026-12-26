// Průvodkyně Ema: kreslená holčička, která hrou provází.
// Postoj a mluvení se nastavují společně pro všechny její obrázky na stránce.

const SVG = 'http://www.w3.org/2000/svg';

export const POSES = ['idle', 'wave', 'point', 'listen', 'happy', 'oops'];

const DRAWING = `
  <g class="av-body">
    <circle class="av-hair" cx="21" cy="54" r="14"/>
    <circle class="av-hair" cx="99" cy="54" r="14"/>
    <rect class="av-skin" x="47" y="128" width="9" height="28" rx="4"/>
    <rect class="av-skin" x="64" y="128" width="9" height="28" rx="4"/>
    <ellipse class="av-shoe" cx="49" cy="158" rx="10" ry="5.5"/>
    <ellipse class="av-shoe" cx="71" cy="158" rx="10" ry="5.5"/>
    <g class="av-arm av-arm-l"><path d="M48 97 L30 121"/></g>
    <g class="av-arm av-arm-r"><path d="M72 97 L90 121"/></g>
    <path class="av-dress" d="M60 82 Q49 84 46 94 L35 133 Q60 143 85 133 L74 94 Q71 84 60 82 Z"/>
    <path class="av-collar" d="M51 86 Q60 96 69 86"/>
    <g class="av-head">
      <circle class="av-skin" cx="60" cy="52" r="30"/>
      <path class="av-hair" d="M29 56 Q26 19 60 19 Q94 19 91 56 Q80 35 60 37 Q40 35 29 56 Z"/>
      <path class="av-bow" d="M27 38 l-9 -6 v12 z M27 38 l9 -6 v12 z M93 38 l-9 -6 v12 z M93 38 l9 -6 v12 z"/>
      <ellipse class="av-eye" cx="49" cy="55" rx="3.6" ry="4.6"/>
      <ellipse class="av-eye" cx="71" cy="55" rx="3.6" ry="4.6"/>
      <circle class="av-cheek" cx="41" cy="65" r="5"/>
      <circle class="av-cheek" cx="79" cy="65" r="5"/>
      <path class="av-smile" d="M52 66 Q60 74 68 66"/>
      <ellipse class="av-mouth" cx="60" cy="69" rx="5.5" ry="4.5"/>
    </g>
  </g>`;

export function createAvatar(extraClass = '') {
  const box = document.createElement('div');
  box.className = `avatar ${extraClass}`.trim();
  box.setAttribute('aria-hidden', 'true');
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('viewBox', '0 0 120 166');
  svg.innerHTML = DRAWING;
  box.append(svg);
  return box;
}

export function setPose(pose) {
  document.body.dataset.pose = POSES.includes(pose) ? pose : 'idle';
}

let talking = 0;
export function setTalking(on) {
  talking = Math.max(0, talking + (on ? 1 : -1));
  document.body.classList.toggle('talking', talking > 0);
}
