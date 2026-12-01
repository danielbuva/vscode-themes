import { useMemo, useState, type ReactNode } from "react";
import { palette, type Swatch } from "./palette";

interface CardProps<T extends Swatch> {
  swatch: T;
  selected?: boolean;
  onPick: (name: T["name"]) => void;
  children?: ReactNode;
}

// a tiny card for each color (=^･ω･^=)
export function Card<T extends Swatch>({ swatch, selected = false, onPick, children }: CardProps<T>) {
  const [hovered, setHovered] = useState(false);
  const label = useMemo(() => `${swatch.name} · ${swatch.hex}`, [swatch]);

  return (
    <button
      className={selected ? "card card--selected" : "card"}
      style={{ background: swatch.hex, opacity: hovered ? 0.9 : 1 }}
      onMouseEnter={() => setHovered(true)}
      onClick={() => onPick(swatch.name)}
      aria-pressed={selected}
    >
      <span title={label}>{children ?? swatch.name}</span>
    </button>
  );
}

export default function Palette() {
  const [current, setCurrent] = useState<string | null>(null);
  return palette.map((s) => <Card key={s.name} swatch={s} selected={s.name === current} onPick={setCurrent} />);
}
