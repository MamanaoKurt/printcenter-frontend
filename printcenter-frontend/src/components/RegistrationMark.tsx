import clsx from "clsx";

/** The crosshair-in-circle alignment mark real print shops stamp at the
 *  corners of a press sheet. Used both as the app's brand mark (small,
 *  in the header) and, at the four corners of the live preview, as a
 *  literal signal for "this is exactly where your content sits." */
export function RegistrationMark({ className }: { className?: string }) {
  return (
    <div className={clsx("reg-mark", className)} aria-hidden="true">
      <div className="reg-mark-circle" />
    </div>
  );
}

export function BrandMark({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true">
      <circle cx="14" cy="14" r="10.5" stroke="#E8542C" strokeWidth="1.6" />
      <line x1="14" y1="1" x2="14" y2="27" stroke="#E8542C" strokeWidth="1.6" />
      <line x1="1" y1="14" x2="27" y2="14" stroke="#E8542C" strokeWidth="1.6" />
      <circle cx="14" cy="14" r="2" fill="#2F6FED" />
    </svg>
  );
}
