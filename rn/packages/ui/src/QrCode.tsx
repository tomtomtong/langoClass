/// <reference path="./qrcode-core.d.ts" />
// A QR code drawn with plain Views: no SVG or canvas module, so it renders on
// every target (iPad, Android, Apple TV, Android TV, the web). Each row is a
// strip of dark runs, so a room link is a few hundred small views at most.
import { memo, useMemo } from "react";
import { View } from "react-native";
import { create } from "qrcode/lib/core/qrcode.js";

export type QrCodeProps = { value: string; size: number; color?: string; background?: string; quiet?: number; label?: string };

export function qrMatrix(value: string): boolean[][] {
  const { modules } = create(value, { errorCorrectionLevel: "M" });
  const rows: boolean[][] = [];
  for (let y = 0; y < modules.size; y += 1) {
    const row: boolean[] = [];
    for (let x = 0; x < modules.size; x += 1) row.push(!!modules.data[y * modules.size + x]);
    rows.push(row);
  }
  return rows;
}

// [start, length] of each dark run in a row.
function runs(row: boolean[]): [number, number][] {
  const out: [number, number][] = [];
  let start = -1;
  row.forEach((dark, x) => {
    if (dark && start < 0) start = x;
    if (!dark && start >= 0) {
      out.push([start, x - start]);
      start = -1;
    }
  });
  if (start >= 0) out.push([start, row.length - start]);
  return out;
}

export const QrCode = memo(function QrCode({ value, size, color = "#000000", background = "#FFFFFF", quiet = 2, label }: QrCodeProps) {
  const matrix = useMemo(() => (value ? qrMatrix(value) : []), [value]);
  if (!matrix.length) return null;
  const cells = matrix.length + quiet * 2;
  // Whole pixels per module keep the edges sharp.
  const cell = Math.max(1, Math.floor(size / cells));
  const side = cell * cells;
  return (
    <View
      style={{ width: side, height: side, backgroundColor: background, padding: cell * quiet }}
      accessible
      accessibilityRole="image"
      accessibilityLabel={label}
    >
      {matrix.map((row, y) => (
        <View key={y} style={{ height: cell, flexDirection: "row" }}>
          {runs(row).map(([start, length]) => (
            <View key={start} style={{ position: "absolute", left: start * cell, width: length * cell, height: cell, backgroundColor: color }} />
          ))}
        </View>
      ))}
    </View>
  );
});
