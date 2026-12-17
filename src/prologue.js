import { ink } from './lettering.js'
// A two-ink woodcut. Unprinted windows and the bell arch show the page through them.
const engraving = `<svg aria-hidden="true" class="belfry" viewBox="0 0 460 130" fill="currentColor">
  <defs>
    <path id="fir" d="M0 0l-6 20 3-2-7 16 5-2-9 15 10-3-1 8h10l-1-8 10 3-9-15 5 2-7-16 3 2z"/>
    <g id="grove">
      <use href="#fir" transform="translate(0 44) scale(.67)"/>
      <use href="#fir" transform="translate(14 41) scale(.91)"/>
      <use href="#fir" transform="translate(32 25) scale(1.2)"/>
      <use href="#fir" transform="translate(49 40) scale(.85)"/>
      <use href="#fir" transform="translate(60 21) scale(1.22)"/>
    </g>
    <path id="spire" fill-rule="evenodd" d="M-9 73V34l-3-3L0 0 12 31 9 34v39z M-2 35v10h4V35l-2-3z"/>
    <path id="rook" d="M-11 0Q-5-1 0 3Q4-3 12-4Q5-1 1 6z"/>
  </defs>
  <circle cx="256" cy="60" r="44" fill="#9b301b" opacity=".86"/>
  <path d="M36 87L142 34l28 22 31-9 75 36 58-46 53 40 53 20H35z" opacity=".19"/>
  <path d="M76 78l89-35 30 33 24-20 37 28 53-32 12 7 29-13 63 47H65z" opacity=".25"/>
  <use href="#grove" transform="translate(91 35) scale(.66)" opacity=".56"/>
  <use href="#grove" transform="translate(387 26) scale(-.78 .78)" opacity=".56"/>
  <use href="#rook" transform="translate(306 25) scale(.76)"/>
  <use href="#rook" transform="translate(325 14) scale(.46)"/>
  <use href="#rook" transform="translate(323 31) scale(.4)"/>
  <use href="#spire" transform="translate(172 19)"/>
  <use href="#spire" transform="translate(277 37) scale(.74)"/>
  <path d="M122 99l15-12 8-15 12-4 4 7h28V55l16-12 26 22 34 3 16 13 14-8 18 19 35 9z"/>
  <path fill-rule="evenodd" d="M207 93V41h-5l11-18 10-9V3h3v11l12 9 11 18h-6v50z
    M215 68h20V47q-1-10-10-15-9 5-10 15z"/>
  <path d="M224 31h2v11q6 2 6 10l3 6h-20l3-6q0-8 6-10zM222 60h6q-3 7-6 0"/>
  <use href="#grove" transform="translate(29 4) scale(1.15)"/>
  <use href="#grove" transform="translate(436 3) scale(-1.13 1.13)"/>
  <path d="M2 100l41-22 13 8 19-5 40 12 59-15 86 2 71 14 51-16 20 7 20-8 36 25-93-1 31 5-137 5-27 13-30-13-123-6 22-3z"/>
  <path d="M20 105l125 7-80-2zm421-1-127 9 82-3zM131 115l80 2-39 4zm199 0-69 3 31 3z"/>
  <path d="M216 115h33m-31-6h27m-25-6h22m-20-5h17m-15-5h13m-11-5h9" fill="none" stroke="#f2c681" stroke-width="2"/>
</svg>`

export function prologue(name, replaceSave, crown) {
  return `<article class="oath">
    ${engraving}
    <h2>${ink('The Buried Bells', 2)}</h2>
    <p>They buried the city bells with the Cinder King. For a hundred years the streets were silent. Last night, beneath our feet, the bells began to ring.</p>
    <h3>Your charge, ${name}</h3>
    <p>Descend to the <strong>Throne of Ash on <span>depth ${crown}</span></strong>. Slay the Cinder King and take the Hollow Crown.</p>
    <p>Take the Crown to the <strong>up ladder on <span>depth 1</span></strong>. Each floor grows more dangerous as you climb.</p>
    <button data-do="descend" class="primary">Enter the Undercroft</button>
    ${replaceSave ? '<small>Entering replaces your saved run.</small>' : ''}
  </article>`
}
