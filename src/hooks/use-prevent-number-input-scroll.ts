import { useEffect } from 'react';

export const usePreventNumberInputScroll = () => {
  useEffect(() => {
    const handleWheel = (e: WheelEvent) => {
      const target = e.target as HTMLElement;

      if (
        target.tagName === 'INPUT' &&
        (target as HTMLInputElement).type === 'number' &&
        document.activeElement === target
      ) {
        e.preventDefault(); // Prevent value change
        (target as HTMLInputElement).blur(); // Blur to stop scroll affecting value

        setTimeout(() => {
          (target as HTMLInputElement).focus(); // Refocus afterward
        }, 0);
      }
    };

    document.addEventListener('wheel', handleWheel, { passive: false });

    return () => {
      document.removeEventListener('wheel', handleWheel);
    };
  }, []);
};
