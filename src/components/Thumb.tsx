"use client";

import { useState } from "react";

/** A retailer's product photo, with a plain tile if there is none or it fails to load. */
export function Thumb({ src, alt = "", className = "size-12" }: { src?: string; alt?: string; className?: string }) {
  const [failed, setFailed] = useState<string>();
  return (
    <span className={`grid shrink-0 place-items-center overflow-hidden rounded-xl border border-line bg-white ${className}`}>
      {src && failed !== src ? (
        // Retailer CDNs serve these; re-optimising them would cost hosting compute.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={alt} loading="lazy" decoding="async" referrerPolicy="no-referrer" className="size-full object-contain p-0.5"
          onError={() => setFailed(src)}
          // An error before hydration fires no handler. Reloading fires it again. (A lazy image
          // that has not started yet also looks empty here, so this must not mark it failed.)
          ref={(img) => { if (img?.complete && img.naturalWidth === 0) img.setAttribute("src", src); }} />
      ) : (
        <span aria-hidden className="text-lg">🛒</span>
      )}
    </span>
  );
}
