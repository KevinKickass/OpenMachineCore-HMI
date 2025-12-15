import { useState, useEffect, useRef, useCallback } from 'react';
import { apiClient } from '../api/client';
import { useAuth } from '../context/AuthContext';

interface WorkflowsModalProps {
  onClose: () => void;
}

interface MachineConfig {
  stop_workflow_id?: string;
  home_workflow_id?: string;
  production_workflow_id?: string;
}

interface Workflow {
  id: string;
  workflow_name: string;
  active: boolean;
}

interface WorkflowAssignment {
  label: string;
  configKey: keyof MachineConfig;
  workflow?: Workflow;
}

// Hold-to-execute button component
function HoldButton({
  onExecute,
  disabled,
  children,
  variant = 'default'
}: {
  onExecute: () => void;
  disabled?: boolean;
  children: React.ReactNode;
  variant?: 'default' | 'danger';
}) {
  const [holdProgress, setHoldProgress] = useState(0);
  const [isHolding, setIsHolding] = useState(false);
  const holdDuration = 1500; // 1.5 seconds
  const intervalRef = useRef<number | null>(null);
  const startTimeRef = useRef<number>(0);

  const startHold = useCallback(() => {
    if (disabled) return;
    setIsHolding(true);
    startTimeRef.current = Date.now();

    intervalRef.current = window.setInterval(() => {
      const elapsed = Date.now() - startTimeRef.current;
      const progress = Math.min((elapsed / holdDuration) * 100, 100);
      setHoldProgress(progress);

      if (progress >= 100) {
        stopHold();
        onExecute();
      }
    }, 16); // ~60fps
  }, [disabled, onExecute]);

  const stopHold = useCallback(() => {
    setIsHolding(false);
    setHoldProgress(0);
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, []);

  const baseStyles = variant === 'danger'
    ? 'bg-red-600 hover:bg-red-500'
    : 'bg-blue-600 hover:bg-blue-500';

  const progressColor = variant === 'danger' ? 'bg-red-300' : 'bg-green-500';

  return (
    <button
      onMouseDown={startHold}
      onMouseUp={stopHold}
      onMouseLeave={stopHold}
      onTouchStart={startHold}
      onTouchEnd={stopHold}
      disabled={disabled}
      className={`relative px-3 py-1.5 rounded text-sm font-medium transition-colors overflow-hidden
        ${disabled
          ? 'bg-gray-600 text-gray-400 cursor-not-allowed'
          : `${baseStyles} text-white cursor-pointer`
        }`}
    >
      {/* Progress bar */}
      {isHolding && (
        <div
          className={`absolute inset-0 ${progressColor} transition-none`}
          style={{ width: `${holdProgress}%`, opacity: 0.5 }}
        />
      )}
      <span className="relative z-10">{children}</span>
    </button>
  );
}

export function WorkflowsModal({ onClose }: WorkflowsModalProps) {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  const [assignments, setAssignments] = useState<WorkflowAssignment[]>([
    { label: 'Home', configKey: 'home_workflow_id' },
    { label: 'Start / Main Loop', configKey: 'production_workflow_id' },
    { label: 'Stop', configKey: 'stop_workflow_id' },
  ]);
  const [allWorkflows, setAllWorkflows] = useState<Workflow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<{ message: string; details?: string } | null>(null);
  const [executingId, setExecutingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [statusRes, workflowsRes] = await Promise.all([
          apiClient.getMachineStatus(),
          apiClient.listWorkflows(),
        ]);

        const config = statusRes.config;
        const workflows = workflowsRes.workflows;

        setAllWorkflows(workflows);

        setAssignments(prev =>
          prev.map(assignment => {
            const workflowId = config?.[assignment.configKey];
            const workflow = workflowId
              ? workflows.find(w => w.id === workflowId)
              : undefined;
            return { ...assignment, workflow };
          })
        );
      } catch (err) {
        console.error('Failed to fetch workflow data:', err);
        setError('Failed to load workflow configuration');
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, []);

  const executeWorkflow = async (workflowId: string) => {
    setExecutingId(workflowId);
    try {
      await apiClient.executeWorkflow(workflowId);
      console.log(`Workflow ${workflowId} started`);
    } catch (err) {
      console.error('Failed to execute workflow:', err);
    } finally {
      setExecutingId(null);
    }
  };

  const deleteWorkflow = async (workflowId: string) => {
    setDeletingId(workflowId);
    try {
      await apiClient.deleteWorkflow(workflowId);
      // Remove from local state
      setAllWorkflows(prev => prev.filter(w => w.id !== workflowId));
      // Clear assignment if this workflow was assigned
      setAssignments(prev =>
        prev.map(a => a.workflow?.id === workflowId ? { ...a, workflow: undefined } : a)
      );
      console.log(`Workflow ${workflowId} deleted`);
    } catch (err) {
      console.error('Failed to delete workflow:', err);
      const apiError = err as { error?: { code?: string; message?: string; details?: unknown } };
      setSaveError({
        message: apiError.error?.message || 'Failed to delete workflow',
        details: apiError.error?.details ? JSON.stringify(apiError.error.details, null, 2) : apiError.error?.code,
      });
    } finally {
      setDeletingId(null);
    }
  };

  const handleAssignmentChange = async (configKey: keyof MachineConfig, workflowId: string) => {
    // Clear previous error
    setSaveError(null);

    // Update local state immediately for responsiveness
    setAssignments(prev =>
      prev.map(a => {
        if (a.configKey === configKey) {
          const workflow = workflowId ? allWorkflows.find(w => w.id === workflowId) : undefined;
          return { ...a, workflow };
        }
        return a;
      })
    );

    // Build the config object with all current assignments
    const newConfig: Record<string, string> = {};
    assignments.forEach(a => {
      if (a.configKey === configKey) {
        if (workflowId) newConfig[a.configKey] = workflowId;
      } else if (a.workflow?.id) {
        newConfig[a.configKey] = a.workflow.id;
      }
    });

    // Save to backend
    setIsSaving(true);
    try {
      await apiClient.configureMachine({
        stop_workflow_id: newConfig.stop_workflow_id || '',
        home_workflow_id: newConfig.home_workflow_id || '',
        production_workflow_id: newConfig.production_workflow_id || '',
      });
      console.log('Machine configuration saved');
    } catch (err) {
      console.error('Failed to save configuration:', err);
      const apiError = err as { error?: { code?: string; message?: string; details?: unknown } };
      setSaveError({
        message: apiError.error?.message || 'Failed to save configuration',
        details: apiError.error?.details ? JSON.stringify(apiError.error.details, null, 2) : apiError.error?.code,
      });

      // Revert on error - refetch data
      try {
        const [statusRes, workflowsRes] = await Promise.all([
          apiClient.getMachineStatus(),
          apiClient.listWorkflows(),
        ]);
        const config = statusRes.config;
        const workflows = workflowsRes.workflows;
        setAssignments(prev =>
          prev.map(assignment => {
            const wfId = config?.[assignment.configKey];
            const workflow = wfId ? workflows.find(w => w.id === wfId) : undefined;
            return { ...assignment, workflow };
          })
        );
      } catch {
        // Ignore refetch errors
      }
    } finally {
      setIsSaving(false);
    }
  };

  // Close on Escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  // Get assigned workflow IDs for filtering
  const assignedIds = new Set(assignments.map(a => a.workflow?.id).filter(Boolean));

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
      <div className="bg-gray-800 rounded-lg w-full max-w-2xl shadow-xl max-h-[80vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-700">
          <h2 className="text-xl font-bold text-white">Workflows</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white transition-colors text-2xl leading-none"
          >
            &times;
          </button>
        </div>

        {/* Content */}
        <div className="p-4 overflow-y-auto flex-1">
          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : error ? (
            <div className="text-red-400 text-center py-8">{error}</div>
          ) : (
            <>
              {/* Machine State Assignments */}
              <div className="mb-6">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-medium text-gray-400 uppercase tracking-wide">
                    Machine State Assignments
                  </h3>
                  {isSaving && (
                    <span className="text-xs text-blue-400">Saving...</span>
                  )}
                </div>
                {saveError && (
                  <div className="mb-3 p-3 bg-red-500/20 border border-red-500 rounded-lg text-red-300 text-sm">
                    <div>{saveError.message}</div>
                    {user && saveError.details && (
                      <pre className="mt-2 text-xs text-red-400 font-mono overflow-x-auto">
                        {saveError.details}
                      </pre>
                    )}
                  </div>
                )}
                <div className="space-y-2">
                  {assignments.map(({ label, configKey, workflow }) => (
                    <div
                      key={label}
                      className="flex items-center justify-between p-3 bg-gray-700 rounded-lg"
                    >
                      <div className="text-white font-medium">{label}</div>
                      <div>
                        {isAdmin ? (
                          <select
                            value={workflow?.id || ''}
                            onChange={(e) => handleAssignmentChange(configKey, e.target.value)}
                            disabled={isSaving}
                            className="bg-gray-600 text-white border border-gray-500 rounded px-3 py-1.5 text-sm
                                       focus:outline-none focus:border-blue-500 disabled:opacity-50"
                          >
                            <option value="">-- Not configured --</option>
                            {allWorkflows.filter(w => w.active).map(w => (
                              <option key={w.id} value={w.id}>
                                {w.workflow_name}
                              </option>
                            ))}
                          </select>
                        ) : workflow ? (
                          <span className="text-blue-400 font-mono text-sm">
                            {workflow.workflow_name}
                          </span>
                        ) : (
                          <span className="text-gray-500 italic text-sm">Not configured</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* All Workflows */}
              <div>
                <h3 className="text-sm font-medium text-gray-400 uppercase tracking-wide mb-3">
                  All Workflows
                </h3>
                <div className="space-y-2">
                  {allWorkflows.length === 0 ? (
                    <div className="text-gray-500 text-center py-4">No workflows found</div>
                  ) : (
                    allWorkflows.map(workflow => (
                      <div
                        key={workflow.id}
                        className="flex items-center justify-between p-3 bg-gray-700 rounded-lg"
                      >
                        <div className="flex items-center gap-3">
                          {isAdmin && (
                            <HoldButton
                              onExecute={() => deleteWorkflow(workflow.id)}
                              disabled={deletingId === workflow.id || assignedIds.has(workflow.id)}
                              variant="danger"
                            >
                              {deletingId === workflow.id ? '...' : '🗑'}
                            </HoldButton>
                          )}
                          <span
                            className={`w-2 h-2 rounded-full ${
                              workflow.active ? 'bg-green-500' : 'bg-gray-500'
                            }`}
                            title={workflow.active ? 'Active' : 'Inactive'}
                          />
                          <span className="text-white font-mono">
                            {workflow.workflow_name}
                          </span>
                          {assignedIds.has(workflow.id) && (
                            <span className="text-xs bg-blue-600/30 text-blue-400 px-2 py-0.5 rounded">
                              assigned
                            </span>
                          )}
                        </div>
                        <HoldButton
                          onExecute={() => executeWorkflow(workflow.id)}
                          disabled={!workflow.active || executingId === workflow.id}
                        >
                          {executingId === workflow.id ? 'Starting...' : 'Hold to Run'}
                        </HoldButton>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="flex justify-between items-center p-4 border-t border-gray-700">
          <span className="text-xs text-gray-500">Hold button for 1.5s to execute</span>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
