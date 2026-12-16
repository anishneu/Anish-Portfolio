import React, { useEffect, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { useReducedMotion } from 'framer-motion';

/**
 * Shared wrapper for every 3D scene on the site.
 * - Renders only while on screen and while the browser tab is visible.
 * - With "reduce motion" on, draws a single still frame (and redraws only when props change).
 * - Caps pixel ratio so the scenes stay light on laptops and phones.
 */
export default function SceneCanvas({ className, style, camera, orthographic = false, children }) {
  const wrapRef = useRef(null);
  const reduceMotion = useReducedMotion();
  const [onScreen, setOnScreen] = useState(false);
  const [pageVisible, setPageVisible] = useState(
    () => typeof document === 'undefined' || !document.hidden
  );

  useEffect(() => {
    const node = wrapRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setOnScreen(true);
      return undefined;
    }
    const observer = new IntersectionObserver(([entry]) => setOnScreen(entry.isIntersecting), {
      rootMargin: '120px',
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const sync = () => setPageVisible(!document.hidden);
    document.addEventListener('visibilitychange', sync);
    return () => document.removeEventListener('visibilitychange', sync);
  }, []);

  let frameloop = 'never';
  if (reduceMotion) frameloop = 'demand';
  else if (onScreen && pageVisible) frameloop = 'always';

  return (
    <div ref={wrapRef} className={className} style={style} aria-hidden="true">
      <Canvas
        frameloop={frameloop}
        dpr={[1, 1.75]}
        orthographic={orthographic}
        camera={camera}
        gl={{ antialias: true, alpha: true, powerPreference: 'low-power' }}
      >
        {children}
      </Canvas>
    </div>
  );
}
