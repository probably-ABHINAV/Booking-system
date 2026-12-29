// The café at night, drawn from its Instagram: string lights over the yard, a lit sign,
// black-grid windows, tied-back curtains and a balcony rail. Decorative, so hidden from screen readers.

type Point = { x: number; y: number };

/** Bulbs spaced along a sagging wire between two hooks. */
function wire(from: Point, to: Point, sag: number, bulbs: number) {
  const at = (t: number) => ({
    x: from.x + (to.x - from.x) * t,
    y: from.y + (to.y - from.y) * t + sag * 4 * t * (1 - t),
  });
  const middle = { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 + sag * 2 };
  return {
    path: `M${from.x} ${from.y}Q${middle.x} ${middle.y} ${to.x} ${to.y}`,
    // Rounded, so the server and the browser print the same numbers.
    bulbs: Array.from({ length: bulbs }, (_, i) => {
      const { x, y } = at((i + 0.5) / bulbs);
      return { x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 };
    }),
  };
}

const WIRES = [
  wire({ x: -20, y: 34 }, { x: 420, y: 6 }, 46, 9),
  wire({ x: 420, y: 6 }, { x: 860, y: 30 }, 50, 9),
  wire({ x: 860, y: 30 }, { x: 1460, y: 0 }, 58, 12),
  wire({ x: -20, y: 96 }, { x: 640, y: 10 }, 40, 12),
  wire({ x: 640, y: 10 }, { x: 1460, y: 92 }, 44, 15),
];

export function StringLights() {
  return (
    <svg className="string-lights" viewBox="0 0 1440 150" preserveAspectRatio="xMinYMin slice" aria-hidden="true">
      <defs>
        <radialGradient id="glow">
          <stop offset="0" stopColor="#ffdf9e" stopOpacity="0.75" />
          <stop offset="0.35" stopColor="#e9b768" stopOpacity="0.22" />
          <stop offset="1" stopColor="#e9b768" stopOpacity="0" />
        </radialGradient>
      </defs>
      {WIRES.map(({ path, bulbs }, row) => (
        <g key={path}>
          <path d={path} fill="none" stroke="#7d8d6d" strokeOpacity="0.55" strokeWidth="1" />
          {bulbs.map(({ x, y }, i) => (
            <g key={x} className="bulb" style={{ animationDelay: `${120 + row * 90 + i * 55}ms` }}>
              <circle cx={x} cy={y + 9} r="17" fill="url(#glow)" />
              <path d={`M${x - 1.6} ${y}h3.2v4h-3.2z`} fill="#1a2a20" />
              <path d={`M${x - 1.6} ${y + 4}c-3.4 3-3.6 9.4 1.6 10.4c5.2-1 5-7.4 1.6-10.4z`} fill="#ffe3a8" />
            </g>
          ))}
        </g>
      ))}
    </svg>
  );
}

const WALL = { width: 640, height: 250 };
const WINDOWS = [
  { x: -18, look: "plain" },
  { x: 146, look: "lamp" },
  { x: 332, look: "curtain" },
  { x: 500, look: "plain" },
];
const W = 162;
const H = 178;

export function UpperFloor() {
  return (
    <svg
      className="upper-floor"
      viewBox={`0 0 ${WALL.width} ${WALL.height}`}
      preserveAspectRatio="xMidYMax slice"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="room" cx="0.5" cy="0.32" r="0.85">
          <stop offset="0" stopColor="#ffe2a2" />
          <stop offset="0.45" stopColor="#dda75a" />
          <stop offset="1" stopColor="#7f5528" />
        </radialGradient>
        <linearGradient id="cloth" x1="0" x2="1">
          <stop offset="0" stopColor="#d9cfb8" />
          <stop offset="0.5" stopColor="#efe6d2" />
          <stop offset="1" stopColor="#b9ab8d" />
        </linearGradient>
        <clipPath id="pane">
          <path d={`M0 0h${W}v${H}H0z`} />
        </clipPath>
        <pattern id="balusters" width="13" height="46" patternUnits="userSpaceOnUse" y="200">
          <path d="M6 0v46" stroke="#011a12" strokeWidth="2.4" />
        </pattern>
      </defs>

      {WINDOWS.map(({ x, look }) => (
        <g key={x} transform={`translate(${x} 26)`} clipPath="url(#pane)">
          <path d={`M0 0h${W}v${H}H0z`} fill="url(#room)" />
          {look === "lamp" ? (
            <g fill="#241a0c">
              <path d="M80 0h2v34h-2z" />
              <path d="M58 58c0-15 9-24 23-24s23 9 23 24z" />
              <path d="M66 58h30l-15 4z" fill="#fff3cf" />
              <path d="M34 142h94v4H34zM78 146h6v40h-6z" />
              <path d="M54 131h15c0 8-3 11-7.5 11s-7.5-3-7.5-11zM69 133c5-1 5 6-1 6M93 131h15c0 8-3 11-7.5 11s-7.5-3-7.5-11zM108 133c5-1 5 6-1 6" />
              <path
                d="M59 126c-3-4 3-6 0-11M100 126c-3-4 3-6 0-11"
                fill="none"
                stroke="#241a0c"
                strokeOpacity="0.45"
                strokeWidth="1.5"
              />
            </g>
          ) : null}
          {look === "curtain" ? (
            <>
              <path d="M0 0h74c0 52-28 78-50 96c10 28 18 52 20 82H0z" fill="url(#cloth)" />
              <path d={`M${W} 0h-52c0 52 16 78 34 96c-8 28-14 52-16 82h34z`} fill="url(#cloth)" />
              <path
                d="M14 0c0 44 0 70-2 94M32 0c-1 40-8 70-16 92M52 0c-4 36-16 66-30 90M12 98c4 30 6 54 6 80M20 98c8 30 12 54 14 80M148 0c0 44 0 70 2 94M132 0c2 40 8 70 14 92M150 98c-4 30-6 54-6 80"
                fill="none"
                stroke="#8f8264"
                strokeOpacity="0.6"
                strokeWidth="1.5"
              />
              <path d="M0 92l27 1v7L0 101zM162 92l-20 1v7l20 1z" fill="#d3a862" />
            </>
          ) : null}
          <path
            d={`M${W / 3} 0v${H}M${(W * 2) / 3} 0v${H}M0 60h${W}M0 120h${W}`}
            stroke="#011a12"
            strokeWidth="3.5"
          />
          <path d={`M0 0h${W}v${H}H0z`} fill="none" stroke="#011a12" strokeWidth="13" />
        </g>
      ))}

      <path d="M0 200h640v46H0z" fill="url(#balusters)" />
      <path d="M0 196h640v6H0zM0 243h640v7H0z" fill="#011a12" />
      <path d="M0 195.500h640" stroke="#d3a862" strokeOpacity="0.55" />
    </svg>
  );
}
