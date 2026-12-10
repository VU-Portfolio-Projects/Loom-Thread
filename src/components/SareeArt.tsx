import type { Motif, Pattern } from "@/lib/catalog";

/**
 * Each saree is drawn from its pattern, not photographed: the body, its motif,
 * the border down one side and the denser pallu at the end. A faint
 * warp-and-weft hatch and a soft fold give it the feel of cloth. (The demo has
 * no product photography; a real store would use photos here.)
 */

function motifTile(m: Motif, accent: string, id: string, scale = 1) {
  const s = 28 * scale;
  switch (m) {
    case "butis":
      return (
        <pattern id={id} width={s} height={s} patternUnits="userSpaceOnUse">
          <path d={`M${s / 2},${s * 0.3} l${s * 0.09},${s * 0.13} l-${s * 0.09},${s * 0.13} l-${s * 0.09},-${s * 0.13}z`} fill={accent} />
          <circle cx={0} cy={s * 0.9} r={s * 0.05} fill={accent} />
          <circle cx={s} cy={s * 0.9} r={s * 0.05} fill={accent} />
        </pattern>
      );
    case "ikat": {
      // A stair-stepped diamond: resist-dyed yarn shifts slightly, so edges step rather than slope.
      const cx = s * 0.7, cy = s * 0.7, r = s * 0.42, n = 4, st = r / n;
      const pts: string[] = [];
      for (let i = 0; i < n; i++) pts.push(`${cx + i * st},${cy - r + i * st}`, `${cx + (i + 1) * st},${cy - r + i * st}`);
      for (let i = 0; i < n; i++) pts.push(`${cx + r - i * st},${cy + i * st}`, `${cx + r - i * st},${cy + (i + 1) * st}`);
      for (let i = 0; i < n; i++) pts.push(`${cx - i * st},${cy + r - i * st}`, `${cx - (i + 1) * st},${cy + r - i * st}`);
      for (let i = 0; i < n; i++) pts.push(`${cx - r + i * st},${cy - i * st}`, `${cx - r + i * st},${cy - (i + 1) * st}`);
      return (
        <pattern id={id} width={s * 1.4} height={s * 1.4} patternUnits="userSpaceOnUse">
          <polygon points={pts.join(" ")} fill={accent} />
          <rect x={cx - st * 0.6} y={cy - st * 0.6} width={st * 1.2} height={st * 1.2} fill="currentColor" opacity={0} />
        </pattern>
      );
    }
    case "checks":
      return (
        <pattern id={id} width={s * 0.7} height={s * 0.7} patternUnits="userSpaceOnUse">
          <path d={`M0,0.5 H${s * 0.7} M0.5,0 V${s * 0.7}`} stroke={accent} strokeWidth={1.2} fill="none" opacity={0.85} />
        </pattern>
      );
    case "stripes":
      return (
        <pattern id={id} width={s * 0.5} height={s} patternUnits="userSpaceOnUse">
          <rect x={0} y={0} width={1.2} height={s} fill={accent} opacity={0.75} />
        </pattern>
      );
    case "paisley":
      return (
        <pattern id={id} width={s * 1.2} height={s * 1.3} patternUnits="userSpaceOnUse">
          <path
            d={`M${s * 0.5},${s * 0.25} c${s * 0.22},0 ${s * 0.3},${s * 0.25} ${s * 0.18},${s * 0.42} c-${s * 0.1},${s * 0.14} -${s * 0.3},${s * 0.12} -${s * 0.33},-${s * 0.03} c-${s * 0.03},-${s * 0.14} ${s * 0.12},-${s * 0.18} ${s * 0.2},-${s * 0.1} c${s * 0.02},-${s * 0.12} -${s * 0.02},-${s * 0.2} -${s * 0.05},-${s * 0.29}z`}
            fill={accent}
          />
          <circle cx={s * 1.1} cy={s * 1.1} r={s * 0.05} fill={accent} />
        </pattern>
      );
    case "floral":
      return (
        <pattern id={id} width={s * 1.1} height={s * 1.1} patternUnits="userSpaceOnUse">
          {[0, 90, 180, 270].map((r) => (
            <ellipse key={r} cx={s * 0.55} cy={s * 0.42} rx={s * 0.06} ry={s * 0.13} fill={accent} transform={`rotate(${r} ${s * 0.55} ${s * 0.55})`} />
          ))}
          <circle cx={s * 0.55} cy={s * 0.55} r={s * 0.05} fill={accent} />
        </pattern>
      );
    case "temple":
      return (
        <pattern id={id} width={s * 1.3} height={s * 1.3} patternUnits="userSpaceOnUse">
          <circle cx={s * 0.65} cy={s * 0.65} r={s * 0.07} fill={accent} />
        </pattern>
      );
    default:
      return (
        <pattern id={id} width={s} height={s} patternUnits="userSpaceOnUse">
          <rect width={0} height={0} />
        </pattern>
      );
  }
}

export function SareeArt({ pattern: p, id, view = "drape", label }: { pattern: Pattern; id: string; view?: "drape" | "detail" | "pallu"; label: string }) {
  const W = 400;
  const H = 500;
  const k = view === "detail" ? 2.4 : view === "pallu" ? 1.6 : 1; // closer views zoom into the weave
  const border = 46 * k;
  const palluTop = view === "detail" ? H * 0.42 : view === "pallu" ? H * 0.1 : H * 0.66;
  const gold = p.zari ? p.accent : p.border;
  const uid = `${id}-${view}`;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })} preserveAspectRatio="xMidYMid slice" style={{ display: "block", width: "100%", height: "100%" }}>
      <defs>
        {motifTile(p.motif, p.accent, `${uid}-m`, k)}
        {motifTile(p.motif === "plain" ? "stripes" : p.motif, p.accent, `${uid}-pm`, k * 0.62)}
        <pattern id={`${uid}-weave`} width={4} height={4} patternUnits="userSpaceOnUse">
          <path d="M0,0.5 H4 M0.5,0 V4" stroke="#000" strokeWidth={0.5} opacity={0.08} />
        </pattern>
        <pattern id={`${uid}-temple`} width={26 * k} height={22 * k} patternUnits="userSpaceOnUse">
          <path d={`M0,${22 * k} L${13 * k},${4 * k} L${26 * k},${22 * k}z`} fill={gold} />
        </pattern>
        <linearGradient id={`${uid}-fold`} x1="0" y1="0" x2="1" y2="0.3">
          <stop offset="0" stopColor="#fff" stopOpacity={0.12} />
          <stop offset="0.45" stopColor="#000" stopOpacity={0} />
          <stop offset="0.62" stopColor="#000" stopOpacity={0.14} />
          <stop offset="0.75" stopColor="#fff" stopOpacity={0.06} />
          <stop offset="1" stopColor="#000" stopOpacity={0.1} />
        </linearGradient>
      </defs>
      {/* body */}
      <rect width={W} height={H} fill={p.body} />
      <rect width={W - border} height={palluTop} fill={`url(#${uid}-m)`} />
      {/* pallu: a denser field, banded at the top */}
      <rect y={palluTop} width={W} height={H - palluTop} fill={p.pallu} />
      <rect y={palluTop + 30 * k} width={W - border} height={H - palluTop} fill={`url(#${uid}-pm)`} opacity={0.9} />
      {[0, 10, 18].map((o, i) => (
        <rect key={o} y={palluTop + o * k} width={W} height={(i === 1 ? 5 : 3) * k} fill={gold} opacity={i === 1 ? 1 : 0.8} />
      ))}
      {p.motif === "temple" && <rect y={palluTop + 22 * k} width={W - border} height={22 * k} fill={`url(#${uid}-temple)`} />}
      {/* border running the length of the saree */}
      <rect x={W - border} width={border} height={H} fill={p.border} />
      <rect x={W - border + 6 * k} width={2.5 * k} height={H} fill={gold} />
      <rect x={W - 10 * k} width={3 * k} height={H} fill={gold} opacity={0.85} />
      {p.motif === "temple" && (
        <g transform={`translate(${W - border} 0) rotate(90) translate(0 0)`}>
          <rect x={0} y={-22 * k} width={H} height={22 * k} fill={`url(#${uid}-temple)`} transform="scale(1 -1)" />
        </g>
      )}
      {/* cloth */}
      <rect width={W} height={H} fill={`url(#${uid}-weave)`} />
      <rect width={W} height={H} fill={`url(#${uid}-fold)`} />
    </svg>
  );
}
