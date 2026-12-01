export type Swatch = { name: string; hex: `#${string}`; weight?: number };

enum Mood {
  Soft = "soft",
  Loud = "loud",
}

const MAX_SWATCHES = 12;

/** Keeps a little collection of colors. */
export class Palette<T extends Swatch = Swatch> implements Iterable<T> {
  private readonly items = new Map<string, T>();
  static readonly default = new Palette();

  constructor(public mood: Mood = Mood.Soft) {}

  add(swatch: T): this {
    if (this.items.size >= MAX_SWATCHES) {
      throw new RangeError(`palette is full (${MAX_SWATCHES})`);
    }
    this.items.set(swatch.name, { ...swatch, weight: swatch.weight ?? 1 });
    return this;
  }

  async load(url: string): Promise<number> {
    const res = await fetch(url);
    const data = (await res.json()) as T[];
    data.forEach((s) => this.add(s));
    return data.length;
  }

  *[Symbol.iterator]() {
    yield* this.items.values();
  }
}

export const palette: Swatch[] = [
  { name: "bubblegum", hex: "#ff478d" },
  { name: "lavender", hex: "#a95eff", weight: 0.5 },
];
const broken: number = "not a number";
