// The iframe of the play-along machine on the big screen (LiveScene draws it, useAutoclass drives it).
// The machine page (public/figures/*.html?embed=view) is told what to do by postMessage:
// { cf: "do", step } and answers { cf: "step", step } when the step is done.
let frame: { contentWindow: Window | null } | null = null;

export function setApplianceFrame(el: { contentWindow: Window | null } | null) {
  frame = el;
}

// Do one step on the big machine; resolves when the page reports it done (or after `waitMs`).
export function doApplianceStep(step: string, waitMs = 8000): Promise<void> {
  return new Promise((resolve) => {
    const win = frame?.contentWindow;
    if (!win || typeof addEventListener !== "function") return resolve();
    const done = (e: MessageEvent) => {
      if (e.source !== win || e.data?.cf !== "step" || e.data.step !== step) return;
      clearTimeout(wait);
      removeEventListener("message", done);
      resolve();
    };
    const wait = setTimeout(() => {
      removeEventListener("message", done);
      resolve();
    }, waitMs);
    addEventListener("message", done);
    win.postMessage({ cf: "do", step }, "*");
  });
}
