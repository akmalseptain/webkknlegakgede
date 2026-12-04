import styles from "./KknPortal.module.css";

interface PixelMemberAvatarProps {
  memberId: string;
  initials: string;
  isLeader?: boolean;
  size?: 48 | 64;
}

const AVATAR_PATTERNS: Record<string, string[]> = {
  revan: [
    "..XXXX..",
    ".XGGGGX.",
    ".X.XX.X.",
    ".XXXXXX.",
    "..XXXX..",
    ".GXXXXG.",
    "GXGGGGXG",
    "G..XX..G",
  ],
  abdul: [
    ".XXXXXX.",
    "XGXXXXGX",
    "X..XX..X",
    "XXXXXXXX",
    ".XXXXXX.",
    "XXGGGGXX",
    "X.XXXX.X",
    "..X..X..",
  ],
  akmal: [
    "..XXXX..",
    ".XXXXXX.",
    "XXG..GXX",
    "XXXXXXXX",
    ".XGGGGX.",
    "XX.XX.XX",
    "X.XXXX.X",
    ".X....X.",
  ],
  gio: [
    ".XXXXXX.",
    "X.XXXX.X",
    "XXGXXGXX",
    ".XXXXXX.",
    "..GXXG..",
    ".XXXXXX.",
    "XX.GG.XX",
    "X......X",
  ],
  peka: [
    "..XXXX..",
    ".XGGGGX.",
    "XX.XX.XX",
    "XXGXXGXX",
    ".XXXXXX.",
    ".XGXXGX.",
    "XX.XX.XX",
    ".X....X.",
  ],
  khansa: [
    ".XXXXXX.",
    "XXGGGGXX",
    "X.XXXX.X",
    "XGXXXXGX",
    ".XXXXXX.",
    "..XGGX..",
    ".XXXXXX.",
    ".X....X.",
  ],
  najwa: [
    "..XXXX..",
    ".XXXXXX.",
    "XG.XX.GX",
    "XXXXXXXX",
    ".XXGGXX.",
    ".XXXXXX.",
    "X.X..X.X",
    "..X..X..",
  ],
  ken: [
    ".X....X.",
    ".XXXXXX.",
    "XXGXXGXX",
    "XXXXXXXX",
    "..XXXX..",
    ".XGXXGX.",
    "XX.XX.XX",
    ".X....X.",
  ],
  reza: [
    "..GXXG..",
    ".XXXXXX.",
    "X.G..G.X",
    "XXXXXXXX",
    ".XXXXXX.",
    "XX.GG.XX",
    "X.XXXX.X",
    "..X..X..",
  ],
  ibrahim: [
    "..XXXX..",
    "XXGXXGXX",
    "X.XXXX.X",
    "XXXXXXXX",
    ".XGGGGX.",
    ".XXXXXX.",
    "XX.XX.XX",
    ".X....X.",
  ],
  ikram: [
    ".XXXXXX.",
    "XX.XX.XX",
    "XGGXXGGX",
    ".XXXXXX.",
    "..GXXG..",
    "XXXXXXXX",
    "X.XXXX.X",
    ".X....X.",
  ],
};

const DEFAULT_PATTERN = AVATAR_PATTERNS.akmal;

export function PixelMemberAvatar({
  memberId,
  initials,
  isLeader = false,
  size = 48,
}: PixelMemberAvatarProps) {
  const rows = AVATAR_PATTERNS[memberId] ?? DEFAULT_PATTERN;

  return (
    <span
      className={`${styles.pixelAvatarBox} ${
        isLeader ? styles.pixelAvatarLeader : ""
      }`}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 8 8"
        shapeRendering="crispEdges"
        className={styles.pixelAvatarSvg}
      >
        {rows.flatMap((row, y) =>
          row.split("").map((cell, x) => {
            if (cell === ".") return null;
            return (
              <rect
                key={`${x}-${y}`}
                x={x}
                y={y}
                width={1}
                height={1}
                fill={cell === "G" ? "var(--green-accent)" : "currentColor"}
              />
            );
          })
        )}
      </svg>
      <span className={styles.pixelAvatarBadge}>{initials}</span>
    </span>
  );
}
