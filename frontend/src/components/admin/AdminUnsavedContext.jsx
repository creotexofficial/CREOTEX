import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, Save, Trash2, X } from 'lucide-react';

const AdminUnsavedContext = createContext(null);

export const AdminUnsavedProvider = ({ children }) => {
  const guardsRef = useRef(new Map());
  const [dirtySummary, setDirtySummary] = useState([]);
  const [promptState, setPromptState] = useState(null);
  const [isSaving, setIsSaving] = useState(false);

  const syncDirtySummary = useCallback(() => {
    const next = [];
    guardsRef.current.forEach((entry, key) => {
      if (entry?.isDirty) {
        next.push({ key, title: entry.title || 'Admin Editor' });
      }
    });
    setDirtySummary((prev) => {
      if (
        prev.length === next.length &&
        prev.every((p, i) => p.key === next[i].key && p.title === next[i].title)
      ) {
        return prev;
      }
      return next;
    });
  }, []);

  const setGuard = useCallback((key, entry) => {
    if (!key) return;
    guardsRef.current.set(key, { ...entry, key });
    syncDirtySummary();
  }, [syncDirtySummary]);

  const removeGuard = useCallback((key) => {
    if (!key) return;
    if (guardsRef.current.has(key)) {
      guardsRef.current.delete(key);
      syncDirtySummary();
    }
  }, [syncDirtySummary]);

  const getDirtyGuards = useCallback((guardKey = null) => {
    const list = [];
    if (guardKey) {
      const entry = guardsRef.current.get(guardKey);
      if (entry?.isDirty) list.push(entry);
      return list;
    }
    guardsRef.current.forEach((entry) => {
      if (entry?.isDirty) list.push(entry);
    });
    return list;
  }, []);

  const hasUnsavedChanges = dirtySummary.length > 0;

  // Browser tab close / page refresh protection while editing
  useEffect(() => {
    if (!hasUnsavedChanges) return undefined;
    const handleBeforeUnload = (e) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [hasUnsavedChanges]);

  // Escape key closes the confirmation popup (keeps user on the editing screen)
  useEffect(() => {
    if (!promptState || isSaving) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setPromptState(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [promptState, isSaving]);

  const requestGuardedAction = useCallback((actionFn, guardKey = null) => {
    const dirty = getDirtyGuards(guardKey);
    if (dirty.length === 0) {
      actionFn?.();
      return;
    }
    setPromptState({
      actionFn,
      guardKeys: dirty.map((g) => g.key),
      titles: dirty.map((g) => g.title || 'Admin Editor')
    });
  }, [getDirtyGuards]);

  const handleStay = () => {
    if (isSaving) return;
    setPromptState(null);
  };

  const handleSaveAndLeave = async () => {
    if (!promptState || isSaving) return;
    setIsSaving(true);
    try {
      for (const key of promptState.guardKeys) {
        const entry = guardsRef.current.get(key);
        if (entry?.isDirty && typeof entry.onSave === 'function') {
          const ok = await Promise.resolve(entry.onSave({ skipNavigate: true }));
          if (ok === false) {
            setPromptState(null);
            setIsSaving(false);
            return;
          }
        }
      }
      const nextAction = promptState.actionFn;
      setPromptState(null);
      setIsSaving(false);
      nextAction?.();
    } catch {
      setIsSaving(false);
    }
  };

  const handleDontSaveAndLeave = () => {
    if (!promptState || isSaving) return;
    for (const key of promptState.guardKeys) {
      const entry = guardsRef.current.get(key);
      if (entry?.isDirty && typeof entry.onDiscard === 'function') {
        entry.onDiscard();
      }
    }
    const nextAction = promptState.actionFn;
    setPromptState(null);
    nextAction?.();
  };

  const contextValue = useMemo(() => ({
    hasUnsavedChanges,
    dirtySummary,
    setGuard,
    removeGuard,
    requestGuardedAction
  }), [hasUnsavedChanges, dirtySummary, setGuard, removeGuard, requestGuardedAction]);

  return (
    <AdminUnsavedContext.Provider value={contextValue}>
      {children}

      {promptState && (
        <div
          className="admin-unsaved-overlay"
          onClick={handleStay}
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-unsaved-modal-title"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 99999,
            background: 'rgba(15, 23, 42, 0.72)',
            backdropFilter: 'blur(6px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px'
          }}
        >
          <div
            className="admin-modal-card admin-unsaved-modal"
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: '460px',
              background: 'var(--bg-card, #ffffff)',
              color: 'var(--text-primary, #0f172a)',
              borderRadius: '18px',
              border: '1px solid var(--border-color, rgba(148, 163, 184, 0.25))',
              boxShadow: '0 25px 60px rgba(0, 0, 0, 0.38)',
              overflow: 'hidden'
            }}
          >
            <div
              style={{
                padding: '18px 20px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '12px',
                borderBottom: '1px solid var(--border-color, rgba(148, 163, 184, 0.2))'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div
                  style={{
                    width: '40px',
                    height: '40px',
                    borderRadius: '12px',
                    background: 'rgba(249, 115, 22, 0.14)',
                    color: '#EA580C',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0
                  }}
                >
                  <AlertTriangle size={20} strokeWidth={2.2} />
                </div>
                <div>
                  <h3
                    id="admin-unsaved-modal-title"
                    style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-primary)' }}
                  >
                    Unsaved Changes
                  </h3>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                    {promptState.titles.join(' • ')}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={handleStay}
                disabled={isSaving}
                aria-label="Keep editing"
                title="Keep editing"
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '8px',
                  border: '1px solid var(--border-color, rgba(148, 163, 184, 0.25))',
                  background: 'transparent',
                  color: 'var(--text-secondary)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer'
                }}
              >
                <X size={16} />
              </button>
            </div>

            <div style={{ padding: '20px', fontSize: '0.9rem', lineHeight: 1.55, color: 'var(--text-secondary)' }}>
              You have unsaved edits in <strong style={{ color: 'var(--text-primary)' }}>{promptState.titles[0]}</strong>.
              Save your changes before leaving, or discard them to continue.
            </div>

            <div
              style={{
                padding: '16px 20px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'flex-end',
                gap: '10px',
                borderTop: '1px solid var(--border-color, rgba(148, 163, 184, 0.2))',
                background: 'var(--bg-subtle, rgba(148, 163, 184, 0.06))'
              }}
            >
              <button
                type="button"
                data-testid="unsaved-dont-save-btn"
                onClick={handleDontSaveAndLeave}
                disabled={isSaving}
                className="admin-action-pill-btn"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '7px',
                  padding: '10px 18px',
                  borderRadius: '10px',
                  fontWeight: 700,
                  fontSize: '0.86rem',
                  color: '#EF4444',
                  border: '1px solid rgba(239, 68, 68, 0.4)',
                  background: 'rgba(239, 68, 68, 0.08)',
                  cursor: 'pointer'
                }}
              >
                <Trash2 size={15} />
                <span>Don&apos;t Save</span>
              </button>

              <button
                type="button"
                data-testid="unsaved-save-btn"
                onClick={handleSaveAndLeave}
                disabled={isSaving}
                className="admin-action-pill-btn primary"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '7px',
                  padding: '10px 20px',
                  borderRadius: '10px',
                  fontWeight: 800,
                  fontSize: '0.86rem',
                  background: '#16A34A',
                  borderColor: '#16A34A',
                  color: '#FFFFFF',
                  cursor: 'pointer'
                }}
              >
                <Save size={15} />
                <span>{isSaving ? 'Saving...' : 'Save'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminUnsavedContext.Provider>
  );
};

export const useAdminUnsaved = () => {
  const ctx = useContext(AdminUnsavedContext);
  if (!ctx) {
    return {
      hasUnsavedChanges: false,
      dirtySummary: [],
      requestGuardedAction: (fn) => fn?.()
    };
  }
  return ctx;
};

/**
 * Registers an admin editor/modal dirty guard with AdminLayout.
 * Latest onSave / onDiscard callbacks are always kept fresh in a ref without triggering extra renders.
 */
export const useAdminUnsavedGuard = (key, { isDirty, title, onSave, onDiscard }) => {
  const ctx = useContext(AdminUnsavedContext);
  const setGuard = ctx?.setGuard;
  const removeGuard = ctx?.removeGuard;

  const latestRef = useRef({ isDirty: Boolean(isDirty), title, onSave, onDiscard });
  latestRef.current = { isDirty: Boolean(isDirty), title, onSave, onDiscard };

  useEffect(() => {
    if (!setGuard || !removeGuard || !key) return undefined;
    if (!isDirty) {
      removeGuard(key);
      return undefined;
    }
    setGuard(key, {
      isDirty: true,
      title,
      onSave: (...args) => latestRef.current.onSave?.(...args),
      onDiscard: (...args) => latestRef.current.onDiscard?.(...args)
    });
    return undefined;
  }, [key, Boolean(isDirty), title, setGuard, removeGuard]);

  useEffect(() => {
    return () => {
      removeGuard?.(key);
    };
  }, [key, removeGuard]);
};
