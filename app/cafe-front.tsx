// The café at night, drawn from its Instagram: string lights over the yard, a lit sign,
// black-grid windows, guests and a guitarist, tied-back curtains and a balcony rail. Decorative, so hidden from screen readers.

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

// Live music, seen between the curtains.
function Guitarist() {
  return (
    <g fill="#241a0c">
      <g className="sway">
        <path d="M81 52c9 0 13 6 13 14s-4 15-9 16v7h-8v-7c-5-1-9-8-9-16s4-14 13-14z" />
        <path d="M70 60c-1-13 24-14 23 1l5 2l-31 0z" />
        <path d="M81 87c15 0 22 7 23 22l2 69H56l2-69c1-15 8-22 23-22z" />
        <path d="M100 96c10 4 17 11 22 20l-6 5c-6-7-12-12-19-14z" />
        <g transform="rotate(-20 78 134)">
          <path d="M100 130h42v6h-42zM140 127h12v11h-12z" fill="#4a2c10" />
          <path d="M56 114c10 0 12 6 20 6s8-4 15-4c10 0 14 8 14 17s-4 17-14 17c-7 0-7-4-15-4s-10 6-20 6c-12 0-18-9-18-19s6-19 18-19z" fill="#8a4f1f" stroke="#241a0c" strokeWidth="2" />
          <circle cx="80" cy="133" r="6" />
        </g>
        <g className="strum">
          <path d="M60 95c-9 6-13 17-12 28l22 14l5-6l-16-13c1-7 3-12 8-16z" />
        </g>
      </g>
      <g className="notes" fill="#fff3cf">
        <path className="note" d="M112 78v-16l9-2v14a4 3.200 0 1 1-2-2.600v-8l-5 1.200v13.400a4 3.200 0 1 1-2-2.600z" />
        <path className="note note-late" d="M50 74v-15h2c0 4 6 5 5 11c-1-3-3-4-5-4v8a4 3.200 0 1 1-2-2.800z" />
      </g>
    </g>
  );
}

function Dancers() {
  return (
    <g fill="#241a0c">
      <g className="dancer">
        <path d="M56 84c7 0 11 5 11 12s-4 12-8 13v6h-7v-6c-4-1-8-6-8-13s5-12 12-12z" />
        <path d="M46 88l12-26l8 27z" fill="#8a2f1f" />
        <path d="M55 113c12 0 17 7 17 18l3 47H36l3-47c0-11 5-18 16-18z" />
        <path d="M43 120c-9-6-15-17-17-32l6-2c4 11 9 19 18 24zM67 119c9-7 14-16 15-31l7 0c0 17-5 30-16 40z" />
      </g>
      <g className="dancer dancer-late">
        <path d="M112 92c7 0 11 5 11 12s-3 11-7 12v6h-8v-6c-4-1-7-5-7-12s4-12 11-12z" />
        <path d="M101 104c-3-18 25-20 23 2c3 12 2 20-1 25l-4-20l-15-6z" />
        <path d="M112 120c11 0 15 7 15 17l5 41H92l5-41c0-10 4-17 15-17z" />
        <path d="M122 126c8-5 13-13 15-26l6 1c0 15-5 27-16 36z" />
      </g>
    </g>
  );
}

const WALL = { width: 640, height: 250 };
const WINDOWS = [
  { x: -18, look: "dance" },
  { x: 146, look: "lamp" },
  { x: 332, look: "curtain" },
  { x: 500, look: "dance" },
];
const W = 162;
const H = 178;

export function UpperFloor({ party }: { party: boolean }) {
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
              <g className="lamp">
                <path d="M80 0h2v34h-2z" />
                <path d="M58 58c0-15 9-24 23-24s23 9 23 24z" />
                <path d="M66 58h30l-15 4z" fill="#fff3cf" />
              </g>
              {/* Two friends at the table, talking in turns */}
              <path d="M8 178c0-36 4-59 20-59c13 0 18 9 20 20l14-3l1 6l-22 6v30z" />
              <path d="M154 178c0-36-4-59-20-59c-13 0-18 9-20 20l-14-3l-1 6l22 6v30z" />
              <g className="head">
                <path d="M28 88c8 0 12 6 12 13l2 5l-3 1c0 7-3 9-8 9v6h-9v-8c-5-3-7-7-7-13c0-8 5-13 13-13z" />
              </g>
              <g className="head head-late">
                <path d="M134 88c-8 0-12 6-12 13l-2 5l3 1c0 7 3 9 8 9v6h9v-8c5-3 7-7 7-13c0-8-5-13-13-13z" />
                <circle cx="146" cy="88" r="6.500" />
              </g>
              <path d="M34 142h94v4H34zM78 146h6v40h-6z" />
              <path d="M54 131h15c0 8-3 11-7.5 11s-7.5-3-7.5-11zM69 133c5-1 5 6-1 6M93 131h15c0 8-3 11-7.5 11s-7.5-3-7.5-11zM108 133c5-1 5 6-1 6" />
              <path
                className="steam"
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
              <Guitarist />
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
          {party && look === "dance" ? (
            <g transform={x > 0 ? `translate(${W - 6}) scale(-1 1)` : "translate(10)"}>
              <Dancers />
            </g>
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
