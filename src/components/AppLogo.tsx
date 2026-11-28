interface AppLogoProps {
  size?: number;
  className?: string;
}

export function AppLogo({ size = 34, className = "" }: AppLogoProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      width={size}
      height={size}
      aria-hidden="true"
      className={`shrink-0 ${className}`.trim()}
    >
      <rect width="64" height="64" rx="16" fill="#C2410C" />
      <rect
        x="4"
        y="4"
        width="56"
        height="56"
        rx="13"
        fill="none"
        stroke="#FDBA74"
        strokeOpacity="0.4"
        strokeWidth="1.5"
      />
      <g fill="#FFFFFF">
        <rect x="27" y="13" width="10" height="19" rx="5" />
        <path d="M21 26.5v2.2c0 6.1 4.9 11 11 11s11-4.9 11-11v-2.2h3.4v2.2c0 7.4-5.5 13.4-12.7 14.3V48h6v3.3H24.3V48h6v-5c-7.2-.9-12.7-6.9-12.7-14.3v-2.2H21z" />
      </g>
      <rect x="21" y="53.5" width="22" height="2.6" rx="1.3" fill="#FED7AA" />
    </svg>
  );
}
