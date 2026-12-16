"use client";

import { useGallery } from "@/hooks/browse/useGallery";
import { Icon } from "@/components/ui";
import { cn } from "@/lib/utils/cn";

/** A product's images (up to 6, the cover first): one large, thumbnails under it to switch. */
export function Gallery({ images, name }: { images: string[]; name: string }) {
  const g = useGallery(images.length);
  if (!images.length) return null;
  return (
    <section aria-label={`${name} images`} className="mt-5">
      <div className="relative overflow-hidden rounded-2xl border border-sand-200 bg-sand-50">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={images[g.index]} alt={`${name}, image ${g.index + 1} of ${images.length}`} className="aspect-[16/9] w-full object-cover" />
        {images.length > 1 && (
          <>
            <button
              type="button"
              onClick={g.previous}
              aria-label="Previous image"
              className="absolute top-1/2 left-2 flex size-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-ink-900 shadow"
            >
              <Icon name="arrowRight" className="size-4 rotate-180" />
            </button>
            <button
              type="button"
              onClick={g.next}
              aria-label="Next image"
              className="absolute top-1/2 right-2 flex size-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-ink-900 shadow"
            >
              <Icon name="arrowRight" className="size-4" />
            </button>
          </>
        )}
      </div>
      {images.length > 1 && (
        <ul className="mt-2 flex gap-2 overflow-x-auto">
          {images.map((src, i) => (
            <li key={src + i}>
              <button
                type="button"
                onClick={() => g.show(i)}
                aria-label={`Show image ${i + 1}`}
                aria-current={i === g.index}
                className={cn("block overflow-hidden rounded-xl border-2", i === g.index ? "border-navy-900" : "border-transparent opacity-70 hover:opacity-100")}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={src} alt="" loading="lazy" className="h-14 w-20 object-cover" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
