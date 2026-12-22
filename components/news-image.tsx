"use client";

import { useEffect, useRef, useState } from "react";

interface Props {
  /** The original, hotlinked from the publisher. */
  src: string;
  /** Smaller copies, only for heavy photos. */
  srcSet?: string;
  sizes?: string;
  eager?: boolean;
}

/** Falls back to the original, and removes itself when that one is blocked or gone, to uncover the placeholder. */
export function NewsImage({ src, srcSet, sizes, eager }: Props) {
  const ref = useRef<HTMLImageElement>(null);
  const [resized, setResized] = useState(Boolean(srcSet));
  const [failed, setFailed] = useState(false);
  const fail = () => (resized ? setResized(false) : setFailed(true));

  // The error may fire before hydration attaches the handler.
  useEffect(() => {
    const img = ref.current;
    if (img?.complete && img.naturalWidth === 0) fail();
  }, []);

  if (failed) return null;
  return (
    <img
      ref={ref}
      {...(resized && { srcSet, sizes })}
      src={src}
      alt=""
      loading={eager ? "eager" : "lazy"}
      fetchPriority={eager ? "high" : "auto"}
      decoding="async"
      referrerPolicy="no-referrer"
      onError={fail}
    />
  );
}
