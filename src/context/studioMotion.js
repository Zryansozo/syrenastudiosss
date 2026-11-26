import { createContext, useContext } from 'react';
export const MotionContext = createContext(null);
export const useStudioMotion = () => useContext(MotionContext);
