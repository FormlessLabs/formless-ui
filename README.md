# Lock Strength

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/preview-dark.png">
    <img src="assets/preview-light.png" width="760" alt="Live demo: a password field containing Coffee#Mug7 with a matching lock beside it, and the lock at six sizes from 200 to 24 pixels, each with its border three-quarters filled in amber.">
  </picture>
</p>

A password strength indicator that lives in the border of a lock icon. It fills in four steps as people type, with no text and no bar under the field.

- **One file, no dependencies.** <5 KB gzipped.
- **Four calm steps.** Weak, Fair, Good and Strong each fill another quarter of the border, in one smooth sweep, only when the step changes.
- **Light and dark.** Follows the system, or your own theme switch.
- **Accessible.** A changing name for screen readers, one announcement per step, colour never the only signal, 3:1 contrast in dark mode, reduced motion respected.
- **Private.** No network requests. The password never leaves the page.

Live demo: open `index.html`, or the GitHub Pages site for this repository. This README holds the full docs.

## Install

Download [`lock-strength.js`](lock-strength.js), put it beside your page and load it once:

```html
<script src="lock-strength.js" defer></script>
```

With a bundler such as Vite, import it once anywhere in your app. It registers the `<lock-strength>` element by itself:

```js
import './lock-strength.js';
```

## Quick start

Give your password field an `id`, and point the lock at it with `for`:

```html
<label for="password">Password</label>
<div class="password-row">
  <input id="password" type="password" autocomplete="new-password">
  <lock-strength for="password" size="56"></lock-strength>
</div>

<script src="lock-strength.js" defer></script>
```

Beside the field, make the lock a few pixels shorter than the field (56 px next to a 62 px field). Its border is heavier than the field's outline, so at the same height it looks bigger.

Without an input, set the step yourself, or score any string:

```js
const lock = document.querySelector('lock-strength');

lock.level = 3;                   // or <lock-strength level="3">
lock.check('my new passphrase');  // scores it and returns 0 to 4

lock.addEventListener('strengthchange', (e) => {
  console.log(e.detail.level, e.detail.label);  // 3 "Good"
});
```

## Options

| Attribute | What it does | Default |
| --- | --- | --- |
| `for` | The `id` of the input to watch. The input can come before or after the lock. | None |
| `size` | Width and height. A number means pixels; any CSS length works. | `48` |
| `level` | Sets the step yourself: `0` empty to `4` strong. | `0` |
| `theme` | `light` or `dark`. Leave it out to follow the system setting. | System |
| `label` | The start of the name screen readers hear. | Password strength |
| `labels` | Five names for steps 0 to 4, separated by commas, for other languages. | Empty, Weak, Fair, Good, Strong |
| `announce` | `off` stops the screen reader announcement, when your form already says the strength in words. | On |

| Property, method or event | What it does |
| --- | --- |
| `level` | Reads or sets the current step, 0 to 4. |
| `levelLabel` | The name of the current step, such as Fair. |
| `estimate` | The function that turns a password into a step. Replace it with your own. |
| `check(password)` | Scores a string with the current estimator, shows it and returns the step. |
| `strengthchange` | Fired when the step changes. `event.detail` holds `level` and `label`. It bubbles. |
| `LockStrength.estimate` | The built-in estimator, on `window`. |

| CSS custom property | What it sets |
| --- | --- |
| `--lock-size` | Width and height, the same as `size`. |
| `--lock-track` | The empty part of the border. |
| `--lock-weak`, `--lock-fair`, `--lock-good`, `--lock-strong` | The colour of each step. |
| `--lock-ink`, `--lock-paper` | The glyph's outline, and the fill inside its body. |
| `--lock-duration` | How long the sweep between steps takes. Default `560ms`. |

## Your own estimator

The built-in scoring is a quick heuristic: character types, length, repeats, keyboard runs, a short list of common passwords, and words in a passphrase. It's fine for gentle guidance and demos. For real sign-up forms, use a proper estimator. [zxcvbn-ts](https://github.com/zxcvbn-ts/zxcvbn) (MIT) scores passwords from 0 to 4, which maps straight onto the four steps:

```js
import { ZxcvbnFactory } from '@zxcvbn-ts/core';
import * as common from '@zxcvbn-ts/language-common';
import * as en from '@zxcvbn-ts/language-en';
import './lock-strength.js';

const zxcvbn = new ZxcvbnFactory({
  translations: en.translations,
  graphs: common.adjacencyGraphs,
  dictionary: { ...common.dictionary, ...en.dictionary },
});

// zxcvbn scores 0 to 4. The lock shows step 1 as soon as anything is typed.
document.querySelector('lock-strength').estimate =
  (pw) => (pw ? Math.max(1, zxcvbn.check(pw).score) : 0);
```

Written for zxcvbn-ts 4; check its documentation for the current setup. A strength meter guides people. It doesn't replace checking new passwords against known breached ones on your server.

## Colours

The four step colours are the same in light and dark, so the lock looks the same everywhere.

| Step | Colour |
| --- | --- |
| Weak | `#FF4D5E` |
| Fair | `#FF8A3D` |
| Good | `#F5C02E` |
| Strong | `#2CC46A` |
| Empty track | `#DCDDE2` light, `#3A3B42` dark |

On dark backgrounds every step is at least 3:1 against the background and the empty track. On light backgrounds the colours stay bright by design, so only red reaches 3:1; the length of the border still shows the step. If your product needs 3:1 in light mode too, use this deeper light set:

```css
@media (prefers-color-scheme: light) {
  lock-strength { --lock-weak: #D81F3A; --lock-fair: #C75300; --lock-good: #9E7600; --lock-strong: #00894A; }
}
```

To restyle it:

```css
lock-strength {
  --lock-strong: #1F9D55;
  --lock-duration: 400ms;
}
```

## Browser support

A standard custom element with shadow DOM: current Chrome, Edge, Firefox and Safari, on desktop and mobile. If JavaScript is off, the lock doesn't appear and the password field works as normal.

## Publish the demo page with GitHub Pages

1. Push this folder to a GitHub repository.
2. In the repository, open **Settings**, then **Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**, pick your main branch and the root folder, and save. After a minute or two the page is live at `https://<your-name>.github.io/<repository>/`.
4. Put the repository's address in `index.html`, in the line `const REPO = ''`, to show the GitHub links on the page.

To make the repository look finished:

- **About box** (the gear beside About on the repository's front page): add a one-line description, tick **Use your GitHub Pages website** so the live demo is linked, and add topics such as `password-strength`, `web-component`, `accessibility`.
- **Social preview** (Settings, General, Social preview): upload `assets/social-preview.png`. It shows when the repository's link is shared.
- **Release**: tag `v1.0.0` and attach `lock-strength.js`, so people can download the exact version.

To try the page on your computer, open `index.html` in a browser, or run `python3 -m http.server` in this folder and visit `http://localhost:8000`.

## Files

| File | What it is |
| --- | --- |
| `lock-strength.js` | The component. This is the only file your project needs. |
| `index.html` | The demo page. |
| `fonts/` | Jura and DM Mono for the demo page, with their licences. |
| `assets/` | Preview images for this README and the repository's social preview. |
| `.nojekyll` | Tells GitHub Pages to serve the files as they are. |

## Licence

Code: [MIT](LICENSE). Fonts on the demo page: Jura and DM Mono, under the SIL Open Font License 1.1 (see `fonts/`). The component itself uses no fonts.

Designed by YuurinBee. Made by Formless Labs.
