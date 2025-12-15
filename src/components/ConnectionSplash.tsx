import { type ConnectionStatus } from '../context/ConnectionContext';

interface ConnectionSplashProps {
  status: ConnectionStatus;
  error: string | null;
}

export function ConnectionSplash({ status, error }: ConnectionSplashProps) {
  const getStatusMessage = () => {
    switch (status) {
      case 'connecting':
        return 'Connecting to OpenMachineCore Backend...';
      case 'disconnected':
        return 'Connection lost. Attempting to reconnect...';
      case 'auth_failed':
        return 'Authentication failed';
      case 'error':
        return 'Connection error';
      default:
        return 'No connection to OpenMachineCore Backend';
    }
  };

  const isRetrying = status === 'connecting' || status === 'disconnected';

  return (
    <div className="min-h-screen bg-gray-900 flex items-center justify-center">
      <div className="text-center max-w-md px-6">
        <div className="mb-6">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-gray-800 flex items-center justify-center">
            {isRetrying ? (
              <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
            ) : (
              <svg
                className="w-8 h-8 text-red-500"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                />
              </svg>
            )}
          </div>
          <h1 className="text-xl font-bold text-white mb-2">
            {getStatusMessage()}
          </h1>
          {error && (
            <p className="text-sm text-gray-400">
              {error}
            </p>
          )}
        </div>

        {status === 'auth_failed' && (
          <p className="text-sm text-yellow-500">
            Please check the VITE_MACHINE_TOKEN configuration.
          </p>
        )}
      </div>
    </div>
  );
}
