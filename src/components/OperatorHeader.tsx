import { useConnection } from '../context/ConnectionContext';
import { useAuth } from '../context/AuthContext';

interface OperatorHeaderProps {
  machineName?: string;
  machineLogo?: string;
  okCount?: number;
  nokCount?: number;
}

export function OperatorHeader({
  machineName = 'Machine',
  machineLogo,
  okCount = 0,
  nokCount = 0,
}: OperatorHeaderProps) {
  const { status, machineStatus } = useConnection();
  const { user, logout } = useAuth();

  const getStatusColor = (state: string | undefined) => {
    switch (state?.toLowerCase()) {
      case 'running':
        return 'bg-green-500';
      case 'stopped':
        return 'bg-red-500';
      case 'homing':
        return 'bg-yellow-500';
      case 'ready':
        return 'bg-blue-500';
      default:
        return 'bg-gray-500';
    }
  };

  return (
    <div className="flex-shrink-0">
      {/* Main Header */}
      <header className="h-24 bg-gray-800 border-b border-gray-700 flex items-center px-6">
        {/* Left: Logo */}
        <div className="flex-1">
          <h1 className="text-2xl font-bold text-white">OpenMachineCore</h1>
        </div>

        {/* Center: Machine Logo + Name */}
        <div className="flex-1 flex flex-col items-center justify-center">
          {machineLogo ? (
            <img src={machineLogo} alt="Machine Logo" className="h-12 object-contain" />
          ) : (
            <div className="h-12 w-24 bg-gray-700 rounded flex items-center justify-center text-gray-500 text-xs">
              Logo
            </div>
          )}
          <span className="text-sm text-gray-300 mt-1">{machineName}</span>
        </div>

        {/* Right: Counters + Status */}
        <div className="flex-1 flex items-center justify-end gap-6">
          {/* OK/NOK Counter */}
          <div className="flex gap-6">
            <div className="text-center">
              <div className="text-3xl font-bold text-green-400">{okCount}</div>
              <div className="text-xs text-gray-400">OK</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-red-400">{nokCount}</div>
              <div className="text-xs text-gray-400">NOK</div>
            </div>
          </div>

          {/* Divider */}
          <div className="h-14 w-px bg-gray-600" />

          {/* Connection Status */}
          <div className="flex items-center gap-2">
            <span
              className={`w-3 h-3 rounded-full ${
                status === 'connected' ? 'bg-green-500' : 'bg-red-500'
              }`}
            />
            <span className="text-sm text-gray-400">
              {status === 'connected' ? 'Connected' : 'Disconnected'}
            </span>
          </div>

          {/* Machine Status */}
          <div className="flex items-center gap-2">
            <span className={`w-3 h-3 rounded-full ${getStatusColor(machineStatus?.state)}`} />
            <span className="text-sm text-white font-medium">
              {machineStatus?.state || '-'}
            </span>
          </div>
        </div>
      </header>

      {/* Login Status Bar */}
      {user && (
        <div className="h-10 bg-red-600 flex items-center justify-between px-6">
          <span className="text-white text-sm">
            Logged in as <span className="font-medium">{user.role}</span>: {user.username}
          </span>
          <button
            onClick={logout}
            className="text-white/80 hover:text-white text-sm transition-colors"
          >
            Logout
          </button>
        </div>
      )}
    </div>
  );
}
