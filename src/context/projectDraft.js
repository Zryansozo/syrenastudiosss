import { createContext, useContext } from 'react';
export const ProjectDraftContext = createContext(null);
export const useProjectDraft = () => useContext(ProjectDraftContext);
