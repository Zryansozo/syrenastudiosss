import { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { useLocation } from 'react-router-dom';
import { useLenis } from '../../context/SmoothScrollContext';
import { useStudioMotion } from '../../context/studioMotion';
import useElementReveals from '../../hooks/useElementReveals';
import styles from './PageTransition.module.css';

export default function PageTransition({ children }) {
  const root = useRef(null);
  const { pathname, hash } = useLocation();
  const { scrollTo } = useLenis();
  const { enabled, setPageReady } = useStudioMotion();
  useElementReveals(root, pathname);
  useEffect(() => { setPageReady(true); }, [setPageReady]);
  useEffect(() => {
    if (!hash) { scrollTo(0, { immediate:true }); window.scrollTo(0,0); }
  }, [pathname, hash, scrollTo]);
  return <motion.main ref={root} id="page-content" tabIndex={-1} className={styles.pageTransitionWrap}
    initial={false} animate={{opacity:1}} exit={enabled?{opacity:0}:undefined} transition={{duration:.16}}>{children}</motion.main>;
}
