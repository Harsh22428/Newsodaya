/**
 * Newsodaya brand marks for the admin shell.
 *
 * Payload's defaults are its own logo on the login page and its own glyph in
 * the breadcrumb, so the CMS used to announce "Payload" to staff everywhere
 * it announced anything. These replace both, plus a brand block at the top of
 * the sidebar.
 *
 * The mark is the name taken literally -- "the rising of news": a sun rising
 * over a horizon line, in dawn colours on indigo night.
 */

function Mark({ size }: { size: number }) {
  return (
    <svg
      className="nd-mark"
      width={size}
      height={size}
      viewBox="0 0 32 32"
      aria-hidden
      focusable="false"
    >
      {/* Solid layered fills, not a gradient: the mark renders several times
          per page, and a gradient id defined inside the hidden mobile nav
          stops resolving for every other copy in Chrome. */}
      <rect width="32" height="32" rx="8" fill="#2a2350" />
      <path d="M8 21a8 8 0 0 1 16 0z" fill="#ef8a2b" />
      <path d="M11 21a5 5 0 0 1 10 0z" fill="#f7c948" />
      <path d="M5.5 21h21" stroke="#f7c948" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M11 24.5h10" stroke="#ef8a2b" strokeWidth="1.6" strokeLinecap="round" opacity=".7" />
    </svg>
  )
}

/** Login page, forgot-password, create-first-user -- every minimal template. */
export function Logo() {
  return (
    <div className="nd-logo">
      <Mark size={48} />
      <div>
        <p className="nd-logo__name">
          News<em>odaya</em>
        </p>
        <p className="nd-logo__tag">संपादकीय डेस्क · सच की पहली किरण</p>
      </div>
    </div>
  )
}

/** The breadcrumb "home" glyph. Payload renders it at 16-18px. */
export function Icon() {
  return <Mark size={18} />
}

/** Top of the sidebar, above the collection groups. */
export function NavBrand() {
  return (
    <a className="nd-navbrand" href="/admin">
      <Mark size={30} />
      <span className="nd-navbrand__text">
        <span className="nd-navbrand__name">Newsodaya</span>
        <span className="nd-navbrand__sub">Editorial CMS</span>
      </span>
    </a>
  )
}
