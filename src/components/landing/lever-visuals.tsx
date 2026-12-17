import type { CSSProperties, ReactNode } from "react";

/** Each visual shows what one lever does. None of them carries a figure. */

const step = (index: number) => ({ "--step": index }) as CSSProperties;

function Frame({ title, children }: { title: string; children: ReactNode }) {
  return (
    <svg
      viewBox="17 4 316 182"
      role="img"
      aria-label={title}
      className="h-auto w-full max-w-[34rem] text-[12.5px] font-medium"
    >
      {children}
    </svg>
  );
}

export function CheaperModelVisual() {
  const others = [
    { x: 112, y: 52 },
    { x: 168, y: 38 },
    { x: 218, y: 48 },
  ];
  return (
    <Frame title="Models plotted by price and quality. The pick moves from an expensive model to the cheapest one above your quality bar.">
      <path d="M24 10V160H330" fill="none" stroke="var(--color-line-strong)" />
      <text x="330" y="180" textAnchor="end" fill="var(--color-muted)">
        Price
      </text>
      <text x="34" y="18" fill="var(--color-muted)">
        Quality for the task
      </text>
      <path
        d="M24 104H330"
        stroke="var(--color-muted)"
        strokeWidth="1.5"
        strokeDasharray="6 4"
      />
      <text x="330" y="121" textAnchor="end" fill="var(--color-ink)">
        Your bar
      </text>
      <rect
        x="46"
        y="128"
        width="13"
        height="13"
        rx="2"
        fill="var(--color-line-strong)"
      />
      <text x="67" y="139" fill="var(--color-muted)">
        Cheaper, but too weak
      </text>
      {others.map(({ x, y }) => (
        <rect
          key={x}
          x={x}
          y={y}
          width="13"
          height="13"
          rx="2"
          fill="var(--color-fresh)"
          opacity="0.55"
        />
      ))}
      <path
        className="draw-path"
        pathLength={1}
        style={step(5)}
        d="M292 42C240 100 140 98 88 89"
        fill="none"
        stroke="var(--color-accent)"
        strokeWidth="1.5"
      />
      <rect
        x="287"
        y="29"
        width="13"
        height="13"
        rx="2"
        fill="var(--color-ground)"
        stroke="var(--color-ink)"
        strokeWidth="1.5"
      />
      <text x="300" y="21" textAnchor="end" fill="var(--color-ink)">
        Today
      </text>
      <rect
        x="70"
        y="80"
        width="17"
        height="17"
        rx="2.5"
        fill="var(--color-accent)"
      />
      <text x="62" y="74" fill="var(--color-accent-ink)">
        Pick
      </text>
    </Frame>
  );
}

export function RoutingVisual() {
  const requests = Array.from({ length: 9 }, (_, index) => ({
    y: 22 + index * 18,
    easy: ![2, 6, 7].includes(index),
  }));
  let easyCount = 0;
  let hardCount = 0;
  return (
    <Frame title="A column of requests. Easy ones flow to a small model and hard ones stay on the current model.">
      {requests.map(({ y, easy }, index) => {
        const end = easy ? 40 + easyCount++ * 6 : 138 + hardCount++ * 6;
        return (
          <g key={y}>
            <path
              className="draw-path"
              pathLength={1}
              style={step(index)}
              d={`M34 ${y}C130 ${y} 120 ${end} 222 ${end}`}
              fill="none"
              stroke={easy ? "var(--color-accent)" : "var(--color-fresh)"}
              strokeWidth="1.5"
            />
            <rect
              x="18"
              y={y - 5.5}
              width="11"
              height="11"
              rx="2"
              fill={easy ? "var(--color-accent)" : "var(--color-fresh)"}
            />
          </g>
        );
      })}
      <path d="M222 34V76" stroke="var(--color-accent)" strokeWidth="3" />
      <path d="M222 132V156" stroke="var(--color-fresh)" strokeWidth="3" />
      <text x="234" y="52" fill="var(--color-ink)">
        Small model
      </text>
      <text x="234" y="68" fill="var(--color-muted)">
        Easy requests
      </text>
      <text x="234" y="141" fill="var(--color-ink)">
        Current model
      </text>
      <text x="234" y="157" fill="var(--color-muted)">
        Hard requests
      </text>
    </Frame>
  );
}

export function CachingVisual() {
  const tails = [5, 3, 6, 4, 2, 5];
  const size = 13;
  const pitch = 16;
  const prefix = 10;
  return (
    <Frame title="Six requests with the same prefix. The first one is stored, and the next five read the prefix from the cache.">
      {tails.map((tail, row) =>
        Array.from({ length: prefix + tail }, (_, column) => {
          const repeated = column < prefix;
          const read = repeated && row > 0;
          return (
            <rect
              key={`${row}-${column}`}
              className={read ? "settle" : undefined}
              style={read ? step(row * 2) : undefined}
              x={18 + column * pitch + (read ? 0.5 : 0)}
              y={34 + row * pitch + (read ? 0.5 : 0)}
              width={read ? size - 1 : size}
              height={read ? size - 1 : size}
              rx="2"
              fill={
                read
                  ? "var(--color-ground)"
                  : repeated
                    ? "var(--color-accent)"
                    : "var(--color-fresh)"
              }
              stroke={read ? "var(--color-accent)" : undefined}
              strokeOpacity={read ? 0.5 : undefined}
            />
          );
        }),
      )}
      <text x="18" y="22" fill="var(--color-ink)">
        Stored once
      </text>
      <text x="18" y="152" fill="var(--color-muted)">
        Read from the cache after that
      </text>
      <text x="322" y="22" textAnchor="end" fill="var(--color-muted)">
        New each time
      </text>
    </Frame>
  );
}

export function BatchVisual() {
  const live = [2, 3, 5, 7, 6, 7, 5, 4, 3, 2];
  const later = [3, 2, 1, 1, 2, 1, 1, 2, 3, 2];
  const size = 11;
  const pitch = 14;
  const floor = 140;
  const total = later.reduce((sum, count) => sum + count, 0);
  return (
    <Frame title="Requests through the day. The ones that can wait leave the day and are collected into one batch.">
      {live.map((count, hour) => (
        <g key={hour}>
          {Array.from({ length: count + later[hour] }, (_, level) => {
            const waits = level >= count;
            return (
              <rect
                key={level}
                x={18 + hour * pitch + (waits ? 0.5 : 0)}
                y={floor - level * pitch + (waits ? 0.5 : 0)}
                width={waits ? size - 1 : size}
                height={waits ? size - 1 : size}
                rx="1.5"
                fill={waits ? "none" : "var(--color-fresh)"}
                stroke={waits ? "var(--color-line-strong)" : undefined}
              />
            );
          })}
        </g>
      ))}
      {Array.from({ length: total }, (_, index) => (
        <rect
          key={index}
          className="settle"
          style={step(index)}
          x={240 + (index % 6) * pitch}
          y={floor - Math.floor(index / 6) * pitch}
          width={size}
          height={size}
          rx="1.5"
          fill="var(--color-accent)"
        />
      ))}
      <path
        d="M170 118H226M220 112L226 118L220 124"
        fill="none"
        stroke="var(--color-muted)"
        strokeWidth="1.5"
      />
      <text x="18" y="172" fill="var(--color-muted)">
        Someone is waiting
      </text>
      <text x="322" y="172" textAnchor="end" fill="var(--color-ink)">
        One batch
      </text>
    </Frame>
  );
}
