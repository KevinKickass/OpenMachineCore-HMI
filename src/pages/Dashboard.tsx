import { useState, useEffect } from 'react';
import { apiClient } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useWebSocket, type WebSocketMessage } from '../hooks/useWebSocket';

const WS_URL = import.meta.env.VITE_WS_URL || 'ws://localhost:8080/api/v1/ws/live';

export function Dashboard() {
  const { token, user } = useAuth();
  const [machineStatus, setMachineStatus] = useState<{
    state: string;
    mode: string;
    active_workflow?: string;
  } | null>(null);
  const [deviceCount, setDeviceCount] = useState<number>(0);
  const [workflowCount, setWorkflowCount] = useState<number>(0);

  const handleWebSocketMessage = (message: WebSocketMessage) => {
    console.log('WebSocket message:', message);
    if (message.type === 'machine_status') {
      setMachineStatus(message.payload as typeof machineStatus);
    }
  };

  const { status: wsStatus } = useWebSocket({
    url: WS_URL,
    token: token || '',
    onMessage: handleWebSocketMessage,
  });

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [machine, devices, workflows] = await Promise.all([
          apiClient.getMachineStatus(),
          apiClient.listDevices(),
          apiClient.listWorkflows(),
        ]);
        setMachineStatus(machine);
        setDeviceCount(devices.count);
        setWorkflowCount(workflows.count);
      } catch (err) {
        console.error('Failed to fetch dashboard data:', err);
      }
    };

    fetchData();
  }, []);

  const handleCommand = async (command: string) => {
    try {
      await apiClient.executeMachineCommand(command);
    } catch (err) {
      console.error('Command failed:', err);
    }
  };

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-white">Dashboard</h1>
        <div className="flex items-center gap-2">
          <span
            className={`w-3 h-3 rounded-full ${
              wsStatus === 'connected'
                ? 'bg-green-500'
                : wsStatus === 'connecting'
                ? 'bg-yellow-500'
                : 'bg-red-500'
            }`}
          />
          <span className="text-sm text-gray-400">
            {wsStatus === 'connected' ? 'Verbunden' : wsStatus === 'connecting' ? 'Verbinde...' : 'Getrennt'}
          </span>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="bg-gray-800 rounded-lg p-4">
          <div className="text-gray-400 text-sm">Maschinen-Status</div>
          <div className="text-xl font-bold text-white mt-1">
            {machineStatus?.state || '-'}
          </div>
          <div className="text-sm text-gray-500 mt-1">
            Modus: {machineStatus?.mode || '-'}
          </div>
        </div>

        <div className="bg-gray-800 rounded-lg p-4">
          <div className="text-gray-400 text-sm">Geräte</div>
          <div className="text-xl font-bold text-white mt-1">{deviceCount}</div>
          <div className="text-sm text-gray-500 mt-1">Konfiguriert</div>
        </div>

        <div className="bg-gray-800 rounded-lg p-4">
          <div className="text-gray-400 text-sm">Workflows</div>
          <div className="text-xl font-bold text-white mt-1">{workflowCount}</div>
          <div className="text-sm text-gray-500 mt-1">Verfügbar</div>
        </div>
      </div>

      {/* Machine Control */}
      <div className="bg-gray-800 rounded-lg p-4 mb-6">
        <h2 className="text-lg font-semibold text-white mb-4">Maschinensteuerung</h2>
        <div className="flex gap-3">
          <button
            onClick={() => handleCommand('stop')}
            className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded font-medium transition-colors"
          >
            STOP
          </button>
          <button
            onClick={() => handleCommand('home')}
            className="px-4 py-2 bg-yellow-600 hover:bg-yellow-700 text-white rounded font-medium transition-colors"
          >
            HOME
          </button>
          <button
            onClick={() => handleCommand('start')}
            className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded font-medium transition-colors"
          >
            START
          </button>
        </div>
      </div>

      {/* User Info */}
      <div className="bg-gray-800 rounded-lg p-4">
        <h2 className="text-lg font-semibold text-white mb-2">Angemeldet als</h2>
        <div className="text-gray-300">
          <span className="font-medium">{user?.username}</span>
          <span className="text-gray-500 ml-2">({user?.role})</span>
        </div>
      </div>
    </div>
  );
}
