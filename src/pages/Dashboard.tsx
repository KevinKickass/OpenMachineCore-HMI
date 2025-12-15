import { useState, useEffect } from 'react';
import { useConnection } from '../context/ConnectionContext';
import { useAuth } from '../context/AuthContext';
import { OperatorHeader } from '../components/OperatorHeader';
import { FunctionBar, type FunctionButton } from '../components/FunctionBar';
import { LoginModal } from '../components/LoginModal';
import { WorkflowsModal } from '../components/WorkflowsModal';

export function Dashboard() {
  const { machineStatus, send } = useConnection();
  const { isAuthenticated } = useAuth();
  const [serviceMenuOpen, setServiceMenuOpen] = useState(false);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [showWorkflowsModal, setShowWorkflowsModal] = useState(false);

  const isRunning = machineStatus?.state?.toLowerCase() === 'running';
  const isStopped = machineStatus?.state?.toLowerCase() === 'stopped';
  const isReady = machineStatus?.state?.toLowerCase() === 'ready';

  const handleStartStop = () => {
    if (isRunning) {
      send({ type: 'machine_command', payload: { command: 'stop' } });
    } else {
      send({ type: 'machine_command', payload: { command: 'start' } });
    }
  };

  const handleHome = () => {
    send({ type: 'machine_command', payload: { command: 'home' } });
  };

  const handleServiceMenu = () => {
    if (!isAuthenticated) {
      setShowLoginModal(true);
    } else {
      setServiceMenuOpen(!serviceMenuOpen);
    }
  };

  const handleLoginSuccess = () => {
    setShowLoginModal(false);
    setServiceMenuOpen(true);
  };

  const functionButtons: (FunctionButton | null)[] = [
    // F1: Start/Stop
    {
      label: isRunning ? 'STOP' : 'START',
      onClick: handleStartStop,
      variant: isRunning ? 'red' : 'green',
      disabled: !isRunning && !isStopped && !isReady,
    },
    // F2: Empty
    null,
    // F3: Home
    {
      label: 'HOME',
      onClick: handleHome,
      variant: 'default',
      disabled: isRunning,
    },
    // F4: Service Menu
    {
      label: 'SERVICE',
      onClick: handleServiceMenu,
      variant: serviceMenuOpen ? 'yellow' : 'default',
    },
    // F5: Empty
    null,
    // F6: Empty
    null,
  ];

  return (
    <div className="h-screen flex flex-col bg-gray-900">
      {/* Header */}
      <OperatorHeader
        machineName="Demo Machine"
        okCount={0}
        nokCount={0}
      />

      {/* Main Content Area */}
      <main className="flex-1 p-4 overflow-auto">
        {serviceMenuOpen ? (
          <ServiceMenuPanel
            onClose={() => setServiceMenuOpen(false)}
            onButtonClick={(id) => {
              if (id === 'E') setShowWorkflowsModal(true);
            }}
            disableKeyboard={showWorkflowsModal}
          />
        ) : (
          <WorkflowVisualization machineStatus={machineStatus} />
        )}
      </main>

      {/* Function Buttons */}
      <FunctionBar buttons={functionButtons} disableKeyboard={serviceMenuOpen} />

      {/* Login Modal */}
      {showLoginModal && (
        <LoginModal
          onClose={() => setShowLoginModal(false)}
          onSuccess={handleLoginSuccess}
        />
      )}

      {/* Workflows Modal */}
      {showWorkflowsModal && (
        <WorkflowsModal onClose={() => setShowWorkflowsModal(false)} />
      )}
    </div>
  );
}

// Placeholder for workflow visualization
function WorkflowVisualization({ machineStatus }: { machineStatus: { state: string; mode: string; active_workflow?: string } | null }) {
  return (
    <div className="h-full flex flex-col items-center justify-center">
      <div className="text-center">
        <div className="text-6xl font-bold text-white mb-4">
          {machineStatus?.state || '-'}
        </div>
        <div className="text-xl text-gray-400">
          Mode: {machineStatus?.mode || '-'}
        </div>
        {machineStatus?.active_workflow && (
          <div className="text-lg text-blue-400 mt-4">
            Workflow: {machineStatus.active_workflow}
          </div>
        )}
      </div>
      <div className="mt-12 text-gray-600 text-sm">
        Workflow visualization area
      </div>
    </div>
  );
}

// Service menu button configuration
interface ServiceButton {
  id: string;
  label: string;
  onClick?: () => void;
  disabled?: boolean;
}

const serviceButtons: (ServiceButton | null)[][] = [
  // Row 1: A B C D
  [
    { id: 'A', label: 'I/O' },
    { id: 'B', label: '-' },
    { id: 'C', label: '-' },
    { id: 'D', label: '-' },
  ],
  // Row 2: E F G H
  [
    { id: 'E', label: 'Workflows' },
    { id: 'F', label: '-' },
    { id: 'G', label: '-' },
    { id: 'H', label: '-' },
  ],
  // Row 3: I J K L
  [
    { id: 'I', label: '-' },
    { id: 'J', label: '-' },
    { id: 'K', label: '-' },
    { id: 'L', label: '-' },
  ],
  // Row 4: M N O P
  [
    { id: 'M', label: 'User Mgmt' },
    { id: 'N', label: '-' },
    { id: 'O', label: '-' },
    { id: 'P', label: '-' },
  ],
];

function ServiceMenuPanel({ onClose, onButtonClick, disableKeyboard = false }: { onClose: () => void; onButtonClick?: (id: string) => void; disableKeyboard?: boolean }) {
  const handleButtonClick = (button: ServiceButton) => {
    console.log(`Service button clicked: ${button.id} - ${button.label}`);
    onButtonClick?.(button.id);
  };

  // Keyboard support for A-P keys
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (disableKeyboard) return;

      const key = event.key.toUpperCase();

      // Find button matching the key
      for (const row of serviceButtons) {
        for (const button of row) {
          if (button && button.id === key && !button.disabled) {
            event.preventDefault();
            handleButtonClick(button);
            return;
          }
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [disableKeyboard]);

  return (
    <div className="h-full bg-gray-800 rounded-lg p-6 flex flex-col">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-white">Service Menu</h2>
        <button
          onClick={onClose}
          className="text-gray-400 hover:text-white transition-colors text-lg"
        >
          ✕ Close
        </button>
      </div>

      {/* 4x3 Button Grid */}
      <div className="flex-1 flex flex-col gap-4">
        {serviceButtons.map((row, rowIndex) => (
          <div key={rowIndex} className="flex-1 flex gap-4">
            {row.map((button) =>
              button ? (
                <button
                  key={button.id}
                  onClick={() => handleButtonClick(button)}
                  disabled={button.disabled}
                  className="flex-1 bg-gray-700 hover:bg-gray-600 disabled:bg-gray-800 disabled:opacity-50
                             rounded-lg flex flex-col items-center justify-center gap-2
                             transition-colors border border-gray-600 hover:border-gray-500"
                >
                  <span className="text-xs text-gray-400 font-mono">{button.id}</span>
                  <span className="text-white font-medium text-center px-2">{button.label}</span>
                </button>
              ) : (
                <div key={`empty-${rowIndex}`} className="flex-1" />
              )
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
