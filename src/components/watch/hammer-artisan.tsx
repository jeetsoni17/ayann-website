/** Original 40 × 24 bench sprite. The hammer pivots at the end of the sleeve. */
export function HammerArtisan() {
  return (
    <svg viewBox="0 0 40 24" className="pixelated w-full fill-foreground" aria-hidden="true">
      <path d="M0 18h40v2H0zM2 20h2v4H2zM36 20h2v4h-2z" />
      <path d="M24 15h6v3h-6zM27 13h1v1h-1z" />
      <path className="fill-burgundy" d="M25 14h4v1h-4z" />
      <g className="artisan-sparks">
        <path className="fill-burgundy" d="M30 12h1v1h-1zM31 14h1v1h-1z" />
        <path d="M29 13h1v1h-1z" />
      </g>
      <path d="M11 9h8v9h-8zM19 11h4v2h-4z" />
      <g className="artisan-head">
        <path d="M12 4h6v5h-6z" />
        <path className="fill-background" d="M13 6h1v1h-1zM16 6h2v1h-2z" />
        <path className="fill-burgundy" d="M11 3h8v2h-8zM18 6h2v2h-2z" />
      </g>
      <g className="artisan-hammer">
        <path d="M22 8h1v5h-1z" />
        <path className="fill-burgundy" d="M21 7h3v2h-3z" />
      </g>
    </svg>
  );
}
