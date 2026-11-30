// The pure-JS encoder inside the qrcode package (no canvas, no Node), which
// runs the same on iOS, Android, tvOS and the web.
declare module "qrcode/lib/core/qrcode.js" {
  export function create(
    text: string,
    options?: { errorCorrectionLevel?: "L" | "M" | "Q" | "H"; margin?: number }
  ): { modules: { size: number; data: Uint8Array | boolean[] } };
}
