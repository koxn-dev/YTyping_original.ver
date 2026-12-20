import { useEffect, useState } from "react";

const CONTENT_HEIGHT = 900;

export const useWindowScale = ({ contentWidth = 1160 }: { contentWidth: number }) => {
  const [scale, setScale] = useState(1);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let resizeFrame = 0;

    const handleResize = () => {
      if (resizeFrame) {
        window.cancelAnimationFrame(resizeFrame);
      }

      resizeFrame = window.requestAnimationFrame(() => {
        const scaleX = window.innerWidth / contentWidth;
        const scaleY = window.innerHeight / CONTENT_HEIGHT;
        const dynamicScale = Math.min(scaleX, scaleY);

        setScale(dynamicScale);
        setReady(true);
        resizeFrame = 0;
      });
    };

    handleResize();
    window.addEventListener("resize", handleResize, { passive: true });
    window.visualViewport?.addEventListener("resize", handleResize, { passive: true });

    return () => {
      if (resizeFrame) window.cancelAnimationFrame(resizeFrame);
      window.removeEventListener("resize", handleResize);
      window.visualViewport?.removeEventListener("resize", handleResize);
    };
  }, [contentWidth]);

  return { scale, ready };
};
