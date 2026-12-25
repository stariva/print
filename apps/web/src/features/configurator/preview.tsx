import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { files } from "./fonts";
import {
  type Design,
  fonts,
  palette,
  products,
  weights,
  year,
} from "./pricing";

const rect = (w: number, h: number, r: number) =>
  `M${r} 0H${w - r}Q${w} 0 ${w} ${r}V${h - r}Q${w} ${h} ${w - r} ${h}H${r}Q0 ${h} 0 ${h - r}V${r}Q0 0 ${r} 0Z`;
const oval = "M0 50A50 50 0 1 1 100 50A50 50 0 1 1 0 50Z";
const shapes = [
  [
    rect(100, 100, 2),
    rect(100, 100, 16),
    oval,
    oval,
    "M0 0H100L82 50L100 100H0Z",
    "M50 100C43 90 0 60 0 30C0 0 32 -10 50 16C68 -10 100 0 100 30C100 60 57 90 50 100Z",
  ],
  [
    rect(100, 100, 8),
    "M20 96C-6 97 -6 33 14 33Q17 0 35 15Q52 -15 67 15Q87 3 88 34C106 34 104 96 84 96Z",
    "M0 90Q0 -18 100 4Q100 116 0 90Z",
    "M0 18H73V0L100 50L73 100V82H0Z",
    rect(100, 100, 12),
  ],
  [
    oval,
    "M50 0L65 29L100 36L76 63L82 98L50 83L18 98L24 63L0 36L35 29Z",
    "M50 0L81 35H70L94 63H81L100 91H60V100H40V91H0L19 63H6L30 35H19Z",
    "M50 0L61 17L81 10L82 31L100 39L88 53L100 68L81 74L78 93L60 86L50 100L40 86L22 93L19 74L0 68L12 53L0 39L18 31L19 10L39 17Z",
    "M24 100V82Q0 70 0 40Q8 23 25 40V26C25 -9 95 -9 95 26V100Z",
    "M0 40L50 0L100 40H90V100H10V40Z",
  ],
];
export function Shape({ cat, shape }: { cat: number; shape: number }) {
  const w = cat === 2 || (!cat && [3, 5].includes(shape)) ? 30 : 50,
    h = cat === 1 ? 18 : cat || w === 30 ? 30 : 23;
  return (
    <svg
      aria-hidden="true"
      width="54"
      height="34"
      viewBox="-27 -17 54 34"
      fill="none"
      stroke="currentColor"
      strokeLinejoin="round"
      strokeWidth="1.7"
    >
      <path
        d={shapes[cat]![shape]}
        vectorEffect="non-scaling-stroke"
        transform={`translate(${-w / 2} ${cat === 1 ? -15 : -h / 2}) scale(${w / 100} ${h / 100})`}
      />
      {cat === 1 && shape !== 4 && <path d="M0 3V16" />}
    </svg>
  );
}
const art = [
  "",
  "M12 7C-2 0 -2 23 12 22C26 23 26 0 12 7M7 3L12 7L17 3M12 7V0",
  "M12 22Q-9 4 12 5Q33 4 12 22M8 1L12 5L16 1M9 10v1m6 -1v1m-3 3v1",
  "M12 7C5 -5 0 9 7 12C-5 19 9 24 12 17C19 29 24 15 17 12C29 5 15 0 12 7ZM10 12h4",
  "M12 23V13Q2 14 2 4Q12 4 12 13Q12 2 23 2Q23 13 12 13",
  "M18 7Q20 1 23 1M1 22Q12 17 12 9C20 -3 32 20 1 22Z",
];
export function Preview({ d, scale }: { d: Design; scale: boolean }) {
  const { cat: c, shape: s, mount: m } = d,
    [a, b = a, r = a] = products[c]!.mm[d.size]!,
    round = !c && (s === 3 || s === 5);
  const w = !c && !round ? 600 : c === 1 ? 370 : 380,
    h = !c && !round ? (600 * b) / a : c === 1 ? (s === 4 ? 255 : 174) : 380;
  const H = c === 1 && s !== 4 ? 440 : h,
    mm = !c && !round ? 600 / a : H / (round ? r : a);
  const base = palette[d.bg]![1],
    ink = palette[d.fg]![1],
    custom = !c && s < 2;
  const path = custom ? rect(w, h, s ? 32 : 4) : shapes[c]![s];
  const body = (
    <path d={path} transform={custom ? "" : `scale(${w / 100} ${h / 100})`} />
  );
  const holes =
    c === 1 && s === 4
      ? [[w / 2, 30]]
      : c
        ? []
        : m === 1
          ? (s === 5 ? [0.28, 0.55] : [0.26, 0.74]).flatMap((y) =>
              (s === 4
                ? [0.13, 0.69]
                : s === 5
                  ? [0.29, 0.71]
                  : s === 0 || s === 1
                    ? [0.09, 0.91]
                    : [0.22, 0.78]
              ).map((x) => [w * x, h * y]),
            )
          : m === 3
            ? []
            : [
                [0.087 * w, h * (s === 5 ? 0.38 : 0.5)],
                ...(m === 0
                  ? [[w * (s === 4 ? 0.74 : 0.913), h * (s === 5 ? 0.38 : 0.5)]]
                  : []),
              ];
  const note = d.year ? year : d.note,
    x = w * (s === 4 && !c ? 0.42 : c === 2 && s === 4 ? 0.59 : 0.5),
    y =
      h *
      (s === 5 && !c
        ? 0.43
        : c === 2 && s === 2
          ? 0.62
          : c === 1 && s === 4
            ? 0.6
            : 0.5);
  const available =
    w *
    (c === 2
      ? 0.52
      : c === 1
        ? s === 3
          ? 0.62
          : 0.72
        : m === 1
          ? s < 2
            ? 0.69
            : s === 5
              ? 0.31
              : 0.46
          : s === 4
            ? 0.5
            : s === 5
              ? 0.58
              : 0.69);
  const style = { fontFamily: fonts[d.font], fontWeight: weights[d.font] };
  const ctx = document.createElement("canvas").getContext("2d")!;
  ctx.font = style.fontWeight + ' 100px "' + style.fontFamily + '"';
  const length = (t: string, max: number, width: number) =>
    Math.min(max, (width * 100) / Math.max(1, ctx.measureText(t).width));
  const fs = length(
    d.text,
    h * (c === 2 ? 0.16 : note ? 0.31 : 0.46),
    available - (d.icon ? 46 : 0),
  );
  const grid = mm < 5 ? 10 : 5;
  return (
    <svg
      id="model"
      xmlns="http://www.w3.org/2000/svg"
      viewBox="-400 -280 800 560"
      width="800"
      height="560"
    >
      <title>Предпросмотр изделия: {d.text}</title>
      <defs>
        <filter id="shadow" x="-60%" y="-60%" width="220%" height="240%">
          <feDropShadow
            dx="3"
            dy="13"
            stdDeviation="11"
            floodColor="#372410"
            floodOpacity=".42"
          />
          <feDropShadow dx="1" dy="4" stdDeviation="2" floodOpacity=".27" />
        </filter>
        <filter id="raised" x="-40%" y="-60%" width="180%" height="240%">
          <feDropShadow dx="1" dy="3" stdDeviation="1.4" floodOpacity=".55" />
          <feDropShadow
            dx="-1"
            dy="-1.4"
            stdDeviation=".7"
            floodColor="white"
            floodOpacity=".85"
          />
        </filter>
        <linearGradient id="light" x2=".6" y2="1">
          <stop stopColor="white" stopOpacity=".23" />
          <stop
            offset=".52"
            stopColor="white"
            stopOpacity={d.material === 1 ? 0.45 : 0.03}
          />
          <stop offset="1" stopColor="#452e14" stopOpacity=".09" />
        </linearGradient>
        <pattern
          id="lines"
          width="5"
          height={d.material === 2 ? 5 : 2.3}
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(-24)"
        >
          <path d="M0 0H5" stroke="#432b16" opacity=".09" />
          {c === 2 && d.material === 2 && (
            <circle cx="2" cy="3" r="1" fill="white" />
          )}
        </pattern>
        <mask id="cut">
          <rect x="-2" y="-2" width={w + 4} height={h + 12} fill="white" />
          {holes.map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r={c ? 11 : 13} />
          ))}
        </mask>
      </defs>
      <g
        transform={`rotate(${scale ? 0 : c ? -4 : -9}) translate(${-w / 2} ${-H / 2})`}
      >
        <g filter="url(#shadow)" fill={base}>
          {c === 1 &&
            s !== 4 &&
            (m ? [115, 255] : [185]).map((v) => (
              <path
                key={v}
                d={`M${v - 16} 100v290l16 50 16 -50V100Z`}
                stroke="#0002"
                strokeWidth="3"
              />
            ))}
          {c === 2 && (
            <circle
              cx="190"
              cy="-8"
              r="24"
              fill="none"
              stroke={base}
              strokeWidth="14"
            />
          )}
          <g mask="url(#cut)">
            <g transform="translate(0 8)">
              {body}
              <g fill="#241600" opacity=".31">
                {body}
              </g>
            </g>
            <g stroke="white" strokeOpacity=".65" strokeWidth="2">
              {body}
            </g>
            <g fill="url(#light)">{body}</g>
            <g fill="url(#lines)">{body}</g>
            {holes.map(([x, y], i) => (
              <circle
                key={i}
                cx={x}
                cy={y}
                r={c ? 11 : 13}
                fill="none"
                stroke="#0003"
                strokeWidth="4"
              />
            ))}
          </g>
        </g>
        <g filter="url(#raised)" fill={ink}>
          {d.frame && (
            <g
              fill="none"
              stroke={ink}
              strokeWidth={custom ? 5 : 1.55}
              transform={`translate(14 14) scale(${1 - 28 / w} ${1 - 28 / h})`}
            >
              {body}
            </g>
          )}
          {d.icon > 0 && (
            <path
              transform={`translate(${x - available / 2} ${y - 19}) scale(1.6)`}
              d={art[d.icon]}
              fill="none"
              stroke={ink}
              strokeWidth="2"
            />
          )}
          <g style={style} textAnchor="middle">
            <text
              x={x + (d.icon ? 23 : 0)}
              y={y + fs * 0.32 - (note ? 17 : 0)}
              fontSize={fs}
            >
              {d.text}
            </text>
            {note && (
              <text x={x} y={y + 34} fontSize={length(note, 26, available)}>
                {note}
              </text>
            )}
          </g>
        </g>
        {scale && (
          <g fontSize="16" fill="#22252A" stroke="#22252A" strokeWidth="1">
            {[w, H].map((v, j) => (
              <g
                key={j}
                transform={
                  j ? "translate(-16 0) rotate(90)" : `translate(0 ${H + 16})`
                }
              >
                <path d={`M0 0H${v}`} />
                {Array.from(
                  { length: Math.floor(v / mm / grid + 1e-6) + 1 },
                  (_, i) => (
                    <g key={i} transform={`translate(${i * mm * grid} 0)`}>
                      <path
                        d={`M0 10V-${j ? w + 16 : H + 16}`}
                        strokeOpacity=".27"
                      />
                      {i * grid * mm <= v + 0.001 && (
                        <text y="27" textAnchor="middle" stroke="none">
                          {i * grid}
                        </text>
                      )}
                    </g>
                  ),
                )}
                <text x={v + 14} y="14" stroke="none">
                  мм
                </text>
              </g>
            ))}
          </g>
        )}
      </g>
    </svg>
  );
}

export async function png(d: Design, scale: boolean) {
  const family = fonts[d.font],
    weight = weights[d.font];
  await document.fonts.load(`${weight} 100px "${family}"`, d.text + d.note);
  const host = document.createElement("div");
  const root = createRoot(host);
  let svg: SVGSVGElement;
  try {
    // Render the captured design after its fonts load, without reading the live preview.
    flushSync(() => root.render(<Preview d={d} scale={scale} />));
    const model = host.querySelector("svg");
    if (!model) throw new Error("Missing preview");
    svg = model;
  } finally {
    root.unmount();
  }
  const css = await Promise.all(
    ["latin", "cyrillic"].map(async (lang) => {
      const url = files[d.font]![lang === "latin" ? 0 : 1];
      const blob = await (await fetch(url)).blob();
      const data = await new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.readAsDataURL(blob);
      });
      return `@font-face{font-family:"${family}";font-weight:${weight};src:url(${data});unicode-range:${lang === "latin" ? "U+0000-024F" : "U+0400-052F"}}`;
    }),
  );
  const style = document.createElementNS(svg.namespaceURI, "style");
  style.textContent = css.join("");
  svg.prepend(style);
  const img = new Image();
  img.src =
    "data:image/svg+xml;charset=utf-8," +
    encodeURIComponent(new XMLSerializer().serializeToString(svg));
  await img.decode();
  const canvas = document.createElement("canvas");
  canvas.width = 800;
  canvas.height = 560;
  canvas.getContext("2d")!.drawImage(img, 0, 0);
  return canvas.toDataURL();
}
