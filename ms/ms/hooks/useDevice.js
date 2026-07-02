import { useState, useEffect } from "react";

const BREAKPOINTS = {
  mobile: 768,
  tablet: 1024,
};

function getDeviceType(width) {
  if (width < BREAKPOINTS.mobile) return "mobile";
  if (width < BREAKPOINTS.tablet) return "tablet";
  return "desktop";
}

function getOrientation() {
  return window.innerWidth > window.innerHeight ? "landscape" : "portrait";
}

export function useDevice() {
  const [state, setState] = useState(() => ({
    type: getDeviceType(window.innerWidth),
    width: window.innerWidth,
    height: window.innerHeight,
    orientation: getOrientation(),
    isMobile: window.innerWidth < 768,
    isTablet: window.innerWidth >= 768 && window.innerWidth < 1024,
    isDesktop: window.innerWidth >= 1024,
    isTouchDevice: "ontouchstart" in window || navigator.maxTouchPoints > 0,
  }));

  useEffect(() => {
    let timeout;
    const handleResize = () => {
      clearTimeout(timeout);
      timeout = setTimeout(() => {
        const width = window.innerWidth;
        const height = window.innerHeight;
        setState({
          type: getDeviceType(width),
          width,
          height,
          orientation: getOrientation(),
          isMobile: width < 768,
          isTablet: width >= 768 && width < 1024,
          isDesktop: width >= 1024,
          isTouchDevice: "ontouchstart" in window || navigator.maxTouchPoints > 0,
        });
      }, 100);
    };
    window.addEventListener("resize", handleResize);
    window.addEventListener("orientationchange", handleResize);
    return () => {
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("orientationchange", handleResize);
      clearTimeout(timeout);
    };
  }, []);

  return state;
}

// Utility: pick value based on device
// Usage: pick(device, { mobile: 12, tablet: 16, desktop: 20 })
export function pick(device, values) {
  return values[device.type] ?? values.desktop ?? Object.values(values)[0];
}
