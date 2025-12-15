import { useState, useEffect } from 'react';
import { apiClient } from '../api/client';

interface Workflow {
  id: string;
  workflow_name: string;
  active: boolean;
  created_at: string;
  updated_at: string;
}

export function Workflows() {
  const [workflows, setWorkflows] = useState<Workflow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [executingId, setExecutingId] = useState<string | null>(null);

  useEffect(() => {
    const fetchWorkflows = async () => {
      try {
        const data = await apiClient.listWorkflows();
        setWorkflows(data.workflows);
      } catch (err) {
        const apiError = err as { error?: { message?: string } };
        setError(apiError.error?.message || 'Failed to load workflows');
      } finally {
        setIsLoading(false);
      }
    };

    fetchWorkflows();
  }, []);

  const handleExecute = async (id: string) => {
    setExecutingId(id);
    try {
      const result = await apiClient.executeWorkflow(id);
      console.log('Workflow started:', result.execution_id);
    } catch (err) {
      const apiError = err as { error?: { message?: string } };
      alert(apiError.error?.message || 'Failed to start workflow');
    } finally {
      setExecutingId(null);
    }
  };

  const handleValidate = async (id: string) => {
    try {
      const result = await apiClient.validateWorkflow(id);
      if (result.valid) {
        alert('Workflow is valid!');
      } else {
        alert(`Workflow has ${result.errors.length} errors and ${result.warnings.length} warnings.`);
      }
    } catch (err) {
      const apiError = err as { error?: { message?: string } };
      alert(apiError.error?.message || 'Validation failed');
    }
  };

  if (isLoading) {
    return (
      <div className="p-6">
        <div className="text-gray-400">Loading workflows...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6">
        <div className="bg-red-500/20 border border-red-500 text-red-300 px-4 py-2 rounded">
          {error}
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold text-white mb-6">Workflows</h1>

      {workflows.length === 0 ? (
        <div className="text-gray-400">No workflows available.</div>
      ) : (
        <div className="grid gap-4">
          {workflows.map((workflow) => (
            <div
              key={workflow.id}
              className="bg-gray-800 rounded-lg p-4"
            >
              <div className="flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-white">{workflow.workflow_name}</span>
                    {workflow.active && (
                      <span className="px-2 py-0.5 bg-green-600 text-xs text-white rounded">
                        Active
                      </span>
                    )}
                  </div>
                  <div className="text-sm text-gray-400 mt-1">
                    Updated: {new Date(workflow.updated_at).toLocaleString()}
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => handleValidate(workflow.id)}
                    className="px-3 py-1 bg-gray-600 hover:bg-gray-500 text-white text-sm rounded transition-colors"
                  >
                    Validate
                  </button>
                  <button
                    onClick={() => handleExecute(workflow.id)}
                    disabled={executingId === workflow.id}
                    className="px-3 py-1 bg-blue-600 hover:bg-blue-500 disabled:bg-blue-800 text-white text-sm rounded transition-colors"
                  >
                    {executingId === workflow.id ? 'Starting...' : 'Execute'}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
