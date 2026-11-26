import { useCallback, useEffect, useMemo, useState } from 'react';

import { MotionContext } from './studioMotion';
const read = (key) => { try { return sessionStorage.getItem(key); } catch { return null; } };
const save = (key, value) => { try { sessionStorage.setItem(key, value); } catch { /* Storage is optional. */ } };

export function StudioMotionProvider({ children }) {
  const [reduced, setReduced] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [preference, setPreference] = useState(() => {
    const saved = read('syrena-site-motion');
    if (saved !== null) return saved === 'true';
    if (read('syrena-broadcast-motion') === 'false') return false;
    return read('syrena-broadcast-motion-override') === 'true' ? true : null;
  });
  const enabled = preference ?? !reduced;
  const [openingDone, setIntroComplete] = useState(() => read('syrena-opening-seen') === 'true' || location.hash !== '' || !(preference ?? !reduced));
  const introComplete = openingDone || !enabled;
  const [pageReady, setPageReady] = useState(false);
  const finishIntro = useCallback(() => { save('syrena-opening-seen', 'true'); setIntroComplete(true); }, []);
  const setMotionEnabled = useCallback(value => { save('syrena-site-motion', String(value)); setPreference(value); }, []);
  const toggleMotion = useCallback(() => setPreference(previous => {
    const next = !(previous ?? !reduced); save('syrena-site-motion', String(next)); return next;
  }), [reduced]);
  useEffect(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce)');
    const change = () => setReduced(media.matches);
    media.addEventListener('change', change); return () => media.removeEventListener('change', change);
  }, []);
  useEffect(() => { document.documentElement.dataset.studioMotion = enabled ? 'on' : 'off'; }, [enabled]);
  const value = useMemo(() => ({ enabled, reduced, toggleMotion, setMotionEnabled, introComplete, finishIntro, pageReady, setPageReady }), [enabled, reduced, toggleMotion, setMotionEnabled, introComplete, finishIntro, pageReady]);
  return <MotionContext.Provider value={value}>{children}</MotionContext.Provider>;
}
