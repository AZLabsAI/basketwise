"use client";

import { useState } from "react";
import { localPhoto } from "@/lib/photos";

/** A retailer's product photo, served from this site when a small copy was saved. */
export function Thumb({ src, alt = "", className = "size-12" }: { src?: string; alt?: string; className?: string }) {
  const [failed, setFailed] = useState<string>();
  const photo = localPhoto(src);
  const local = photo?.startsWith("/p/");
  return (
    <span className={`grid shrink-0 place-items-center overflow-hidden rounded-xl border border-line bg-white ${className}`}>
      {photo && failed !== photo ? (
        // Small local copies load from our own static files; remote ones belong to the retailer.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={photo} alt={alt} loading={local ? "eager" : "lazy"} decoding="async" className="size-full object-contain p-0.5"
          referrerPolicy={local ? undefined : "no-referrer"}
          onError={() => setFailed(photo)}
          // An error before hydration fires no handler. Reloading fires it again. (A lazy image
          // that has not started yet also looks empty here, so this must not mark it failed.)
          ref={(img) => { if (img?.complete && img.naturalWidth === 0) img.setAttribute("src", photo); }} />
      ) : (
        <span aria-hidden className="text-lg">🛒</span>
      )}
    </span>
  );
}
