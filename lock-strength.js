/*!
 * Lock Strength 1.0.0
 * A password strength indicator drawn in the border of a lock icon.
 * MIT License. Copyright (c) 2026 Formless Labs. See LICENSE.
 *
 * Usage:
 *   <input id="password" type="password" autocomplete="new-password">
 *   <lock-strength for="password" size="56"></lock-strength>
 *   <script src="lock-strength.js"></script>
 *
 * No dependencies, no network requests. The password never leaves the page.
 */
(function () {
  'use strict';

  if (typeof window === 'undefined' || !window.customElements) return;
  if (window.customElements.get('lock-strength')) return;

  /* ---------------------------------------------------------------- shapes */

  // The border, drawn on a 48 x 48 grid. It starts at the top-left corner and
  // runs counter-clockwise, so the fill grows down the left side first.
  var RING = 'M6.515 6.515A12 12 0 0 0 3 15L3 33A12 12 0 0 0 15 45L33 45A12 12 0 0 0 45 33L45 15A12 12 0 0 0 33 3L15 3A12 12 0 0 0 6.515 6.515Z';

  // The lock glyph as one filled outline: the outer shape, the gap under the
  // shackle, the inside of the body, and the keyhole. fill-rule="evenodd"
  // alternates filled and empty each time one part sits inside another.
  var GLYPH = 'M17.2 20.11V17.6a6.8 6.8 0 0 1 13.6 0V20.11a4.6 4.6 0 0 1 3.6 4.49v8.2a4.6 4.6 0 0 1-4.6 4.6H18.2a4.6 4.6 0 0 1-4.6-4.6v-8.2a4.6 4.6 0 0 1 3.6-4.49ZM20 20V17.6a4 4 0 0 1 8 0V20ZM18.2 22.8h11.6a1.8 1.8 0 0 1 1.8 1.8v8.2a1.8 1.8 0 0 1-1.8 1.8H18.2a1.8 1.8 0 0 1-1.8-1.8v-8.2a1.8 1.8 0 0 1 1.8-1.8ZM26.3 28.7a2.3 2.3 0 1 1-4.6 0a2.3 2.3 0 1 1 4.6 0Z';

  var DEFAULT_LABELS = ['Empty', 'Weak', 'Fair', 'Good', 'Strong'];

  /* ------------------------------------------------------------- estimator */

  // A small built-in estimator, good enough for a demo and for gentle guidance.
  // It is a heuristic, not a cracker: for real sign-up forms, plug in a proper
  // estimator such as zxcvbn-ts through the `estimate` property (see README).
  // Returns 0 (empty) to 4 (strong).
  var COMMON = ['password', 'passw0rd', '123456', '12345678', 'qwerty', 'letmein', 'admin', 'welcome',
    'iloveyou', 'monkey', 'dragon', 'football', 'baseball', 'abc123', '111111', 'sunshine', 'princess',
    'master', 'shadow', 'superman', 'trustno1', 'login', 'starwars', 'whatever'];
  var RUNS = ['abcdefghijklmnopqrstuvwxyz', '01234567890', 'qwertyuiop', 'asdfghjkl', 'zxcvbnm'];

  function estimate(pw) {
    pw = String(pw || '');
    var len = Array.from(pw).length;
    if (!len) return 0;
    var lower = /[a-z]/.test(pw), upper = /[A-Z]/.test(pw), digit = /[0-9]/.test(pw), other = /[^a-zA-Z0-9]/.test(pw);
    // Letters with spaces, hyphens, dots or underscores between them read as a
    // passphrase: the separators are not counted as symbols.
    var phrase = /^[a-zA-Z\s\-_.]+$/.test(pw);
    var pool = (lower ? 26 : 0) + (upper ? 26 : 0) + (digit ? 10 : 0) + (other && !phrase ? 33 : 0);
    var bits = pool ? len * Math.log2(pool) : 0;
    var low = pw.toLowerCase();
    if (/(.)\1\1/.test(pw)) bits *= 0.75;                       // aaa, 111
    var unique = new Set(Array.from(low)).size;                  // aaaaaaaa, abababab
    if (unique <= 3) bits = Math.min(bits, unique * 8);
    for (var i = 0; i + 3 <= low.length; i++) {                  // abc, 321, qwe
      var t = low.slice(i, i + 3);
      if (RUNS.some(function (r) { return r.indexOf(t) >= 0 || r.split('').reverse().join('').indexOf(t) >= 0; })) bits -= 5;
    }
    if (COMMON.some(function (w) { return low.indexOf(w) >= 0; })) bits = Math.min(bits, 18);
    // From the second word on, count words rather than characters.
    var words = pw.trim().split(/[\s\-_.]+/).filter(Boolean);
    if (phrase && words.length >= 2) bits = Math.min(bits, words.length * 12 + 10);
    return bits < 40 ? 1 : bits < 60 ? 2 : bits < 80 ? 3 : 4;
  }

  /* ---------------------------------------------------------------- styles */

  // Every colour is a CSS custom property, so a page can restyle the lock from
  // outside: lock-strength { --lock-strong: hotpink; }
  // The four step colours are the same in light and dark, so the lock looks the
  // same everywhere. On dark backgrounds each is at least 3:1 against the
  // background and the empty track; on light backgrounds they stay bright by
  // design, and the length of the border carries the step. Set deeper colours
  // through the properties if you need 3:1 in light mode too (see README).
  // Only the track, glyph and paper change between light and dark.
  var CSS = [
    ':host{display:inline-block;flex:none;vertical-align:middle;width:var(--lock-size,48px);height:var(--lock-size,48px);',
    '--_track:var(--lock-track,#DCDDE2);--_ink:var(--lock-ink,#111111);--_paper:var(--lock-paper,#FFFFFF);',
    '--_1:var(--lock-weak,#FF4D5E);--_2:var(--lock-fair,#FF8A3D);--_3:var(--lock-good,#F5C02E);--_4:var(--lock-strong,#2CC46A)}',
    '@media (prefers-color-scheme:dark){:host(:not([theme=light])){',
    '--_track:var(--lock-track,#3A3B42);--_ink:var(--lock-ink,#F2F2F2);--_paper:var(--lock-paper,transparent)}}',
    ':host([theme=dark]){--_track:var(--lock-track,#3A3B42);--_ink:var(--lock-ink,#F2F2F2);--_paper:var(--lock-paper,transparent)}',
    ':host([hidden]){display:none}',
    'svg{display:block;width:100%;height:100%;overflow:visible}',
    '.ring{transform-origin:24px 24px}',
    '.track{fill:none;stroke:var(--_track);stroke-width:4.6}',
    // The fill is one path with a dash as long as the whole border (pathLength
    // 100). Moving the dash offset from 100 to 0 draws it in; each step is 25.
    '.fill{fill:none;stroke-width:4.6;stroke-linecap:round;stroke-dasharray:100 100;stroke-dashoffset:100;opacity:0;',
    'transition:stroke-dashoffset var(--lock-duration,560ms) cubic-bezier(.2,0,0,1),stroke 320ms ease,opacity 200ms ease}',
    '[data-level="1"] .fill{stroke:var(--_1);stroke-dashoffset:75;opacity:1}',
    '[data-level="2"] .fill{stroke:var(--_2);stroke-dashoffset:50;opacity:1}',
    '[data-level="3"] .fill{stroke:var(--_3);stroke-dashoffset:25;opacity:1}',
    '[data-level="4"] .fill{stroke:var(--_4);stroke-dashoffset:0;opacity:1}',
    '.paper{fill:var(--_paper)}',
    '.glyph{fill:var(--_ink)}',
    '.sr{position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0}',
    '@media (prefers-reduced-motion:reduce){.fill{transition:none}}'
  ].join('');

  var TEMPLATE =
    '<svg viewBox="0 0 48 48" role="img" focusable="false" data-level="0">' +
      '<g class="ring">' +
        '<path class="track" d="' + RING + '"></path>' +
        '<path class="fill" d="' + RING + '" pathLength="100"></path>' +
      '</g>' +
      '<rect class="paper" x="15" y="21.4" width="18" height="14.6" rx="3.2"></rect>' +
      '<path class="glyph" fill-rule="evenodd" d="' + GLYPH + '"></path>' +
    '</svg>' +
    '<span class="sr" aria-live="polite"></span>';

  var reduceMotion = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };

  /* --------------------------------------------------------------- element */

  class LockStrength extends HTMLElement {
    static get observedAttributes() { return ['for', 'level', 'size', 'label', 'labels', 'announce']; }

    constructor() {
      super();
      var root = this.attachShadow({ mode: 'open' });
      var style = document.createElement('style');
      style.textContent = CSS;
      root.appendChild(style);
      var holder = document.createElement('template');
      holder.innerHTML = TEMPLATE;
      root.appendChild(holder.content);
      this._svg = root.querySelector('svg');
      this._ring = root.querySelector('.ring');
      this._live = root.querySelector('.sr');
      this._level = 0;
      this._estimate = estimate;
      this._onInput = this._onInput.bind(this);
      this._announceTimer = 0;
    }

    connectedCallback() {
      // A property set before the script loaded is kept, not shadowed.
      ['level', 'estimate'].forEach(function (p) {
        if (Object.prototype.hasOwnProperty.call(this, p)) { var v = this[p]; delete this[p]; this[p] = v; }
      }, this);
      this._listen();
      var input = this._input();
      if (input && !this.hasAttribute('level')) this._set(this._estimate(input.value), true);
      else this._set(this._level, true);
    }

    disconnectedCallback() {
      this._unlisten();
      clearTimeout(this._announceTimer);
    }

    attributeChangedCallback(name, oldValue, value) {
      if (name === 'for' && this.isConnected) {
        this._unlisten(); this._listen();
        var input = this._input();
        if (input) this._set(this._estimate(input.value));
      } else if (name === 'level') {
        if (value !== null) this._set(Number(value));
      } else if (name === 'size') {
        var px = value === null || value === '' ? '' : (/^\d+(\.\d+)?$/.test(value) ? value + 'px' : value);
        if (px) this.style.setProperty('--lock-size', px); else this.style.removeProperty('--lock-size');
      } else if (name === 'label' || name === 'labels') {
        this._describe();
      }
    }

    /** The current step: 0 empty, 1 weak, 2 fair, 3 good, 4 strong. */
    get level() { return this._level; }
    set level(v) { this._set(Number(v)); }

    /** The label for the current step, for example "Fair". */
    get levelLabel() { return this._labels()[this._level]; }

    /**
     * The function that turns a password into a step from 0 to 4. Replace it
     * with your own estimator; it is called on every input event.
     */
    get estimate() { return this._estimate; }
    set estimate(fn) {
      this._estimate = typeof fn === 'function' ? fn : estimate;
      var input = this._input();
      if (input) this._set(this._estimate(input.value));
    }

    /** Score a password without an input, for example from your own state. */
    check(password) { this._set(this._estimate(password)); return this._level; }

    /* --------------------------------------------------------------- inside */

    _input() {
      var id = this.getAttribute('for');
      if (!id) return null;
      var root = this.getRootNode();
      return (root.getElementById ? root.getElementById(id) : document.getElementById(id)) || null;
    }

    // Listening on the root node, not the input itself, means the input can be
    // added to the page before or after the lock.
    _listen() {
      if (!this.getAttribute('for')) return;
      this._root = this.getRootNode();
      this._root.addEventListener('input', this._onInput, true);
      this._root.addEventListener('change', this._onInput, true);
    }

    _unlisten() {
      if (!this._root) return;
      this._root.removeEventListener('input', this._onInput, true);
      this._root.removeEventListener('change', this._onInput, true);
      this._root = null;
    }

    _onInput(e) {
      var id = this.getAttribute('for');
      if (!id || !e.target || e.target.id !== id) return;
      this._set(this._estimate(e.target.value));
    }

    _labels() {
      var custom = (this.getAttribute('labels') || '').split(',').map(function (s) { return s.trim(); });
      return custom.length === 5 && custom.every(Boolean) ? custom : DEFAULT_LABELS;
    }

    _describe() {
      var prefix = this.getAttribute('label') || 'Password strength';
      // The label sits on the SVG, which has role="img". The announcement
      // region is its sibling, so screen readers still hear it.
      this._svg.setAttribute('aria-label', prefix + ': ' + this._labels()[this._level]);
    }

    _set(n, quiet) {
      var level = Math.max(0, Math.min(4, Math.round(Number(n) || 0)));
      var changed = level !== this._level;
      this._level = level;
      this._svg.setAttribute('data-level', String(level));
      this._describe();
      if (!changed || quiet) return;

      // A small pop, only when the step changes, never on every keystroke.
      if (!reduceMotion.matches && this._ring.animate) {
        this._ring.animate([{ transform: 'scale(1.07)' }, { transform: 'scale(1)' }],
          { duration: 240, easing: 'cubic-bezier(.2,.8,.2,1)' });
      }

      // Tell screen readers about the new step, once typing settles.
      clearTimeout(this._announceTimer);
      if (this.getAttribute('announce') !== 'off') {
        var live = this._live, text = this._svg.getAttribute('aria-label');
        this._announceTimer = setTimeout(function () { live.textContent = level ? text : ''; }, 700);
      }

      this.dispatchEvent(new CustomEvent('strengthchange', {
        bubbles: true, composed: true, detail: { level: level, label: this._labels()[level] }
      }));
    }
  }

  window.customElements.define('lock-strength', LockStrength);
  window.LockStrength = { estimate: estimate, element: LockStrength, version: '1.0.0' };
})();
