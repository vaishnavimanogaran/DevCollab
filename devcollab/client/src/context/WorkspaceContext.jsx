import { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import * as workspaceService from '../services/workspace.service.js';
import { useAuth } from '../hooks/useAuth.js';

export const WorkspaceContext = createContext(null);
const CURRENT_KEY = 'devcollab-workspace';

const readCurrent = () => {
  try {
    return localStorage.getItem(CURRENT_KEY);
  } catch {
    return null;
  }
};

export function WorkspaceProvider({ children }) {
  const { user } = useAuth();
  const [workspaces, setWorkspaces] = useState([]);
  const [currentId, setCurrentId] = useState(readCurrent);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    const list = await workspaceService.list();
    setWorkspaces(list);
    return list;
  }, []);

  useEffect(() => {
    if (!user) {
      setWorkspaces([]);
      return;
    }
    setLoading(true);
    refresh()
      .catch(() => setWorkspaces([]))
      .finally(() => setLoading(false));
  }, [user, refresh]);

  const switchWorkspace = useCallback((id) => {
    setCurrentId(id);
    try {
      localStorage.setItem(CURRENT_KEY, id);
    } catch {
      /* storage unavailable */
    }
  }, []);

  const createWorkspace = useCallback(
    async (payload) => {
      const ws = await workspaceService.create(payload);
      setWorkspaces((prev) => [...prev, ws]);
      switchWorkspace(ws._id);
      return ws;
    },
    [switchWorkspace],
  );

  const current = useMemo(
    () => workspaces.find((w) => w._id === currentId) || workspaces[0] || null,
    [workspaces, currentId],
  );

  const value = useMemo(
    () => ({
      workspaces,
      current,
      role: current?.role ?? null,
      loading,
      refresh,
      switchWorkspace,
      createWorkspace,
    }),
    [workspaces, current, loading, refresh, switchWorkspace, createWorkspace],
  );
  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}
