(() => {
  if (parent === window || new URLSearchParams(location.search).get("xr") !== "1") return;
  const svg = document.querySelector("#fig");
  if (!svg) return;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const style = document.createElement("style");
  style.textContent = `
    #fig { transition: transform .36s ease-out; }
    #fig.cf-tour-active .tag:not(.cf-tour-selected) { opacity: .14; }
    #fig .cf-tour-selected rect { fill: #ffe397; }
    #fig .cf-tour-selected path { stroke-width: 2.4; }
    #fig .cf-tour-selected circle { fill: #cf5038; }
    @media (prefers-reduced-motion: reduce) { #fig { transition: none; } }
  `;
  document.head.append(style);
  let parts = [];

  function render() {
    const selected = [];
    for (const label of svg.querySelectorAll(".tag[data-t]")) {
      const active = parts.includes(label.dataset.t);
      label.classList.toggle("cf-tour-selected", active);
      if (active) selected.push(label);
    }
    svg.classList.toggle("cf-tour-active", selected.length > 0);
    if (!selected.length || reduced.matches) {
      svg.style.transform = "";
      return;
    }
    const box = svg.viewBox.baseVal;
    const frame = svg.parentElement.getBoundingClientRect();
    if (!box.width || !box.height || !frame.width || !frame.height) return;
    const scale = Math.min(frame.width / box.width, frame.height / box.height);
    const points = selected.map((label) => label.querySelector("path").getPointAtLength(0));
    const mean = (axis) => points.reduce((total, point) => total + point[axis], 0) / points.length;
    const zoom = selected.length === 1 ? 1.3 : 1.16;
    const offset = (distance, size) => Math.max(-size * .17, Math.min(size * .17, distance * scale * zoom));
    const dx = offset(box.x + box.width / 2 - mean("x"), frame.width);
    const dy = offset(box.y + box.height / 2 - mean("y"), frame.height);
    svg.style.transform = `translate(${dx}px, ${dy}px) scale(${zoom})`;
  }

  addEventListener("message", (event) => {
    if (event.source !== parent || event.origin !== location.origin || event.data?.cf !== "tour-focus") return;
    parts = Array.isArray(event.data.parts) ? event.data.parts : [];
    render();
  });
  new MutationObserver(() => { if (parts.length) render(); }).observe(svg, { childList: true, subtree: true });
  addEventListener("resize", render);
  reduced.addEventListener("change", render);
})();
