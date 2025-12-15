import { createContext, useContext, useState, useEffect, useCallback, useRef, type ReactNode } from 'react';

export type ConnectionStatus = 'connecting' | 'connected' | 'disconnected' | 'auth_failed' | 'error';

interface WebSocketMessage {
  type: string;
  payload?: unknown;
  error?: string;
}

interface ConnectionContextType {
  status: ConnectionStatus;
  error: string | null;
  send: (message: WebSocketMessage) => void;
  machineStatus: MachineStatus | null;
  lastMessage: WebSocketMessage | null;
}

interface MachineStatus {
  state: string;
  mode: string;
  active_workflow?: string;
}

const ConnectionContext = createContext<ConnectionContextType | null>(null);

const WS_URL = import.meta.env.VITE_WS_URL || 'ws://localhost:8080/api/v1/ws/live';
const MACHINE_TOKEN = import.meta.env.VITE_OMC_MACHINE_TOKEN || '';
const RECONNECT_INTERVAL = 3000;
const MAX_RECONNECT_ATTEMPTS = 10;

export function ConnectionProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<ConnectionStatus>('connecting');
  const [error, setError] = useState<string | null>(null);
  const [machineStatus, setMachineStatus] = useState<MachineStatus | null>(null);
  const [lastMessage, setLastMessage] = useState<WebSocketMessage | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const reconnectAttemptsRef = useRef(0);
  const reconnectTimeoutRef = useRef<number | null>(null);
  const authSuccessRef = useRef(false);
  const authFailedRef = useRef(false);
  const connectingRef = useRef(false);

  const connect = useCallback(() => {
    // Prevent multiple simultaneous connection attempts
    if (connectingRef.current || wsRef.current?.readyState === WebSocket.OPEN) {
      return;
    }

    if (!MACHINE_TOKEN) {
      setStatus('error');
      setError('Machine token not configured (VITE_OMC_MACHINE_TOKEN)');
      return;
    }

    connectingRef.current = true;
    setStatus('connecting');
    setError(null);
    authSuccessRef.current = false;
    authFailedRef.current = false;

    try {
      const ws = new WebSocket(WS_URL);
      wsRef.current = ws;

      ws.onopen = () => {
        ws.send(JSON.stringify({ type: 'auth', token: MACHINE_TOKEN }));
      };

      ws.onmessage = (event) => {
        try {
          const message = JSON.parse(event.data) as WebSocketMessage;
          setLastMessage(message);

          if (message.type === 'auth_success') {
            authSuccessRef.current = true;
            connectingRef.current = false;
            setStatus('connected');
            reconnectAttemptsRef.current = 0;
            setError(null);
          } else if (message.type === 'auth_error' || message.type === 'error') {
            if (!authSuccessRef.current) {
              authFailedRef.current = true;
              setStatus('auth_failed');
              setError(message.error || 'Authentication failed');
              ws.close();
            }
          } else if (message.type === 'machine_status') {
            setMachineStatus(message.payload as MachineStatus);
          }
        } catch (err) {
          console.error('Failed to parse WebSocket message:', err);
        }
      };

      ws.onclose = (event) => {
        wsRef.current = null;
        connectingRef.current = false;

        if (authSuccessRef.current) {
          setStatus('disconnected');
          setError('Connection lost');
        } else if (!authFailedRef.current) {
          setStatus('disconnected');
          setError(event.reason || 'Connection closed');
        }

        // Attempt reconnect (unless auth failed)
        if (!authFailedRef.current && reconnectAttemptsRef.current < MAX_RECONNECT_ATTEMPTS) {
          reconnectAttemptsRef.current++;
          reconnectTimeoutRef.current = window.setTimeout(() => {
            connect();
          }, RECONNECT_INTERVAL);
        } else if (reconnectAttemptsRef.current >= MAX_RECONNECT_ATTEMPTS) {
          setError('Max reconnection attempts reached');
        }
      };

      ws.onerror = () => {
        connectingRef.current = false;
        if (!authSuccessRef.current) {
          setStatus('error');
          setError('Failed to connect to backend');
        }
      };
    } catch (err) {
      connectingRef.current = false;
      setStatus('error');
      setError('Failed to create WebSocket connection');
    }
  }, []);

  const send = useCallback((message: WebSocketMessage) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(message));
    } else {
      console.warn('WebSocket is not connected');
    }
  }, []);

  useEffect(() => {
    connect();

    return () => {
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <ConnectionContext.Provider
      value={{
        status,
        error,
        send,
        machineStatus,
        lastMessage,
      }}
    >
      {children}
    </ConnectionContext.Provider>
  );
}

export function useConnection() {
  const context = useContext(ConnectionContext);
  if (!context) {
    throw new Error('useConnection must be used within a ConnectionProvider');
  }
  return context;
}
