import { useEffect, useState } from "react";

const FALLBACK_IMAGE = "/property-placeholder.svg";

export default function ImageWithFallback({ src, alt, fetchPriority, ...props }) {
  const [imageSource, setImageSource] = useState(src || FALLBACK_IMAGE);

  useEffect(() => {
    setImageSource(src || FALLBACK_IMAGE);
  }, [src]);

  return (
    <img
      {...props}
      src={imageSource}
      alt={alt}
      fetchpriority={fetchPriority}
      onError={() => {
        if (imageSource !== FALLBACK_IMAGE) setImageSource(FALLBACK_IMAGE);
      }}
    />
  );
}
