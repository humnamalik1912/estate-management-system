import { useEffect, useRef, useState } from "react";

export default function AnimatedCount({ value, digits = 0 }) {
  const elementRef = useRef(null);
  const [count, setCount] = useState(0);

  useEffect(() => {
    const element = elementRef.current;
    if (!element) return undefined;

    let animationFrame;
    let observer;

    function animate() {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        setCount(value);
        return;
      }

      const start = performance.now();
      function update(now) {
        const progress = Math.min((now - start) / 750, 1);
        setCount(Math.round(value * (1 - (1 - progress) ** 3)));
        if (progress < 1) animationFrame = requestAnimationFrame(update);
      }
      animationFrame = requestAnimationFrame(update);
    }

    if (!("IntersectionObserver" in window)) {
      animate();
    } else {
      observer = new IntersectionObserver(([entry]) => {
        if (entry.isIntersecting) {
          observer.disconnect();
          animate();
        }
      }, { threshold: 0.6 });
      observer.observe(element);
    }

    return () => {
      if (observer) observer.disconnect();
      if (animationFrame) cancelAnimationFrame(animationFrame);
    };
  }, [value]);

  return <span ref={elementRef}>{String(count).padStart(digits, "0")}</span>;
}
