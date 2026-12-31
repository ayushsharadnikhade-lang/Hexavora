export const HEXAVORA_LOGO_SRC =
  '/assets/aistudio/file_0000000018f892119a06e1f7e700c3d0_59fcae89.png';

interface HexavoraLogoProps {
  className?: string;
}

/**
 * Hexavora brand mark rendering the uploaded peacock-feather Om emblem,
 * framed tightly on the luminous center eye for crisp readability at header size.
 */
export function HexavoraLogo({ className = 'w-7 h-7' }: HexavoraLogoProps) {
  return (
    <span
      className={`relative inline-flex shrink-0 overflow-hidden rounded-lg border border-[#E59A38]/60 bg-[#05080F] shadow-[0_0_12px_rgba(229,154,56,0.28)] ${className}`}
      aria-hidden="true"
    >
      <img
        src={HEXAVORA_LOGO_SRC}
        alt=""
        width={1536}
        height={1024}
        decoding="async"
        className="w-full h-full object-cover object-[62%_42%] scale-[2.2] origin-[62%_42%] select-none pointer-events-none"
      />
    </span>
  );
}
