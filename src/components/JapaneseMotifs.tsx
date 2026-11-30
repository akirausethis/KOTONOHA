export function HankoSeal({
  text = "言葉",
  size = "md",
}: {
  text?: string;
  size?: "sm" | "md" | "lg";
}) {
  const dims =
    size === "sm"
      ? "h-8 w-8 text-xs"
      : size === "lg"
        ? "h-12 w-12 text-base"
        : "h-10 w-10 text-sm";

  return (
    <span
      aria-hidden="true"
      className={`font-jp-serif inline-flex shrink-0 items-center justify-center rounded-[5px] border-2 border-[#C43B2B] bg-[#C43B2B] font-bold leading-none text-[#FFFCF6] shadow-xs ring-1 ring-[#C43B2B]/30 ring-offset-1 ring-offset-[#F5EFE4] ${dims}`}
    >
      {text}
    </span>
  );
}

export function KumikoDivider({ label }: { label?: string }) {
  return (
    <div className="my-2 flex items-center gap-3" aria-hidden="true">
      <div className="h-px flex-1 bg-gradient-to-r from-transparent via-[#CBBFA9] to-[#CBBFA9]" />
      <span className="h-2 w-2 rotate-45 border border-[#C43B2B]/60 bg-[#FFFCF6]" />
      {label && (
        <span className="font-jp-serif text-xs tracking-widest text-[#5C554C]">
          {label}
        </span>
      )}
      <span className="h-2 w-2 rotate-45 border border-[#C43B2B]/60 bg-[#FFFCF6]" />
      <div className="h-px flex-1 bg-gradient-to-l from-transparent via-[#CBBFA9] to-[#CBBFA9]" />
    </div>
  );
}

export function FujiSunHorizonArt() {
  return (
    <svg
      viewBox="0 0 640 240"
      fill="none"
      aria-hidden="true"
      className="pointer-events-none w-full select-none"
    >
      {/* Rising Sun */}
      <circle cx="470" cy="88" r="54" fill="#C43B2B" fillOpacity="0.16" />
      <circle cx="470" cy="88" r="38" fill="#C43B2B" fillOpacity="0.22" />

      {/* Distant Mist Bands */}
      <rect x="60" y="138" width="210" height="8" rx="4" fill="#DFD4C2" fillOpacity="0.55" />
      <rect x="380" y="152" width="180" height="6" rx="3" fill="#DFD4C2" fillOpacity="0.5" />

      {/* Mt. Fuji Silhouette */}
      <path
        d="M110 220C195 190 258 134 294 74C302 62 338 62 346 74C382 134 445 190 530 220H110Z"
        fill="#1B2636"
        fillOpacity="0.09"
      />
      {/* Fuji Snow Cap */}
      <path
        d="M294 74C302 62 338 62 346 74L365 104L348 97L334 109L320 96L305 109L291 97L275 104L294 74Z"
        fill="#FFFCF6"
        fillOpacity="0.85"
      />

      {/* Minimalist Torii Gate Accent */}
      <g stroke="#C43B2B" strokeOpacity="0.45" strokeWidth="3.2" strokeLinecap="round">
        <path d="M498 158C524 162 556 162 582 158" />
        <line x1="506" y1="170" x2="574" y2="170" />
        <line x1="518" y1="160" x2="518" y2="216" />
        <line x1="562" y1="160" x2="562" y2="216" />
      </g>

      {/* Horizon Line */}
      <line x1="20" y1="220" x2="620" y2="220" stroke="#CBBFA9" strokeWidth="1" />
    </svg>
  );
}
