import type { RequestWall } from "@/lib/workload/request-wall";

export interface WallFrame {
  wall: RequestWall;
  columns: number;
  pitch: number;
  /** When true, every prefix after the first is drawn as a cache read. */
  cached: boolean;
}

type Rgb = readonly [number, number, number];

/** Each square stores red, green, blue, fill opacity and outline opacity. */
const CHANNELS = 5;
const GAP = 2;
const DURATION = 340;
const ROW_DELAY = 16;
const COLUMN_DELAY = 2.5;

function easeOut(progress: number): number {
  return 1 - (1 - progress) ** 4;
}

function readColor(name: string): Rgb {
  const hex = getComputedStyle(document.documentElement)
    .getPropertyValue(name)
    .trim();
  const value = Number.parseInt(hex.slice(1), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

/**
 * Draws the request wall on a canvas. About two thousand squares change at
 * once, which is too many elements to animate, so this paints them directly
 * and only runs while something is changing.
 */
export class WallPainter {
  private readonly context: CanvasRenderingContext2D;
  private readonly colors: Record<
    "repeated" | "fresh" | "output" | "empty",
    Rgb
  >;
  private from: Float32Array = new Float32Array();
  private current: Float32Array = new Float32Array();
  private target: Float32Array = new Float32Array();
  private frame: WallFrame | null = null;
  private request = 0;

  constructor(private readonly canvas: HTMLCanvasElement) {
    const context = canvas.getContext("2d");
    if (!context) throw new Error("This browser cannot draw on a canvas");
    this.context = context;
    this.colors = {
      repeated: readColor("--color-repeated"),
      fresh: readColor("--color-fresh"),
      output: readColor("--color-output"),
      empty: readColor("--color-line-strong"),
    };
  }

  show(frame: WallFrame, transition: "sweep" | "direct" | "none"): void {
    const resized =
      this.frame !== null &&
      (this.frame.columns !== frame.columns ||
        this.frame.pitch !== frame.pitch);
    const first = this.frame === null;
    this.frame = frame;
    this.target = this.describe(frame);

    if (first || resized) {
      this.resize(frame);
      this.current = new Float32Array(this.target.length);
    }

    cancelAnimationFrame(this.request);
    if (transition === "none" || resized) {
      this.current.set(this.target);
      this.paint(frame);
      return;
    }
    this.from = this.current.slice();
    this.animate(frame, transition === "sweep");
  }

  destroy(): void {
    cancelAnimationFrame(this.request);
  }

  private describe({ wall, columns, cached }: WallFrame): Float32Array {
    const squares = new Float32Array(wall.rows.length * columns * CHANNELS);
    wall.rows.forEach((row, rowIndex) => {
      const inputEnd = row.repeatedInput + row.newInput;
      const rowEnd = inputEnd + row.output;
      for (let column = 0; column < columns; column++) {
        let color = this.colors.empty;
        let fill = 0.16;
        let outline = 0;
        if (column < row.repeatedInput) {
          color = this.colors.repeated;
          const read = cached && rowIndex > 0;
          fill = read ? 0.07 : 1;
          outline = read ? 0.42 : 0;
        } else if (column < inputEnd) {
          color = this.colors.fresh;
          fill = 1;
        } else if (column < rowEnd) {
          color = this.colors.output;
          fill = 1;
        }
        squares.set(
          [...color, fill, outline],
          (rowIndex * columns + column) * CHANNELS,
        );
      }
    });
    return squares;
  }

  private resize({ wall, columns, pitch }: WallFrame): void {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = columns * pitch * ratio;
    this.canvas.height = wall.rows.length * pitch * ratio;
    this.context.setTransform(ratio, 0, 0, ratio, 0, 0);
  }

  private animate(frame: WallFrame, stagger: boolean): void {
    const { columns, wall } = frame;
    const longestDelay = stagger
      ? wall.rows.length * ROW_DELAY + columns * COLUMN_DELAY
      : 0;
    let start: number | null = null;

    const step = (now: number) => {
      start ??= now;
      const elapsed = now - start;
      for (let index = 0; index < this.target.length; index += CHANNELS) {
        const square = index / CHANNELS;
        const row = Math.floor(square / columns);
        const delay = stagger
          ? row * ROW_DELAY + (square - row * columns) * COLUMN_DELAY
          : 0;
        const progress = easeOut(
          Math.min(1, Math.max(0, (elapsed - delay) / DURATION)),
        );
        for (let channel = index; channel < index + CHANNELS; channel++) {
          this.current[channel] =
            this.from[channel] +
            (this.target[channel] - this.from[channel]) * progress;
        }
      }
      this.paint(frame);
      if (elapsed < longestDelay + DURATION) {
        this.request = requestAnimationFrame(step);
      }
    };
    this.request = requestAnimationFrame(step);
  }

  private paint({ columns, pitch, wall }: WallFrame): void {
    const { context, current } = this;
    const side = pitch - GAP;
    context.clearRect(0, 0, columns * pitch, wall.rows.length * pitch);
    context.lineWidth = 1;

    for (let index = 0; index < current.length; index += CHANNELS) {
      const square = index / CHANNELS;
      const x = (square % columns) * pitch;
      const y = Math.floor(square / columns) * pitch;
      const color = `${current[index]} ${current[index + 1]} ${current[index + 2]}`;
      const outline = current[index + 4];

      context.fillStyle = `rgb(${color} / ${current[index + 3]})`;
      context.fillRect(x, y, side, side);
      if (outline > 0.01) {
        context.strokeStyle = `rgb(${color} / ${outline})`;
        context.strokeRect(x + 0.5, y + 0.5, side - 1, side - 1);
      }
    }
  }
}
