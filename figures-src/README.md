# figures-src

Sources of the Colorfigures pages in `public/figures/` (autoclass `appliance` scenes).
Rebuild one into a single self-contained file:

    python3 ~/.claude/skills/colorfigures/scripts/build.py figures-src/washer/washer.html public/figures/washer.html

`core.js` and `COLORFIGURES-LICENSE.txt` are from the Colorfigures skill (MIT, April Zhu): keep the
licence and the "Made with Colorfigures" credit.

Embed API (`?embed=1`, shown in an iframe): the page around it posts `{ cf: "do", step, choice? }`
(steps: load, soap, close, program, start, unload) and hears `{ cf: "step", fig, step }` when a step
is done, and `{ cf: "ready" }` once loaded. `?embed=view` also hides the page's own buttons.
