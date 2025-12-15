import { useState, useEffect } from 'react';
import { apiClient } from '../api/client';

interface Device {
  id: string;
  name: string;
  profile: string;
  connected: boolean;
}

export function Devices() {
  const [devices, setDevices] = useState<Device[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchDevices = async () => {
      try {
        const data = await apiClient.listDevices();
        setDevices(data.devices);
      } catch (err) {
        const apiError = err as { error?: { message?: string } };
        setError(apiError.error?.message || 'Fehler beim Laden der Geräte');
      } finally {
        setIsLoading(false);
      }
    };

    fetchDevices();
  }, []);

  if (isLoading) {
    return (
      <div className="p-6">
        <div className="text-gray-400">Lade Geräte...</div>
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
      <h1 className="text-2xl font-bold text-white mb-6">Geräte</h1>

      {devices.length === 0 ? (
        <div className="text-gray-400">Keine Geräte konfiguriert.</div>
      ) : (
        <div className="grid gap-4">
          {devices.map((device) => (
            <div
              key={device.id}
              className="bg-gray-800 rounded-lg p-4 flex items-center justify-between"
            >
              <div>
                <div className="font-medium text-white">{device.name}</div>
                <div className="text-sm text-gray-400">{device.profile}</div>
              </div>
              <div className="flex items-center gap-2">
                <span
                  className={`w-3 h-3 rounded-full ${
                    device.connected ? 'bg-green-500' : 'bg-red-500'
                  }`}
                />
                <span className="text-sm text-gray-400">
                  {device.connected ? 'Verbunden' : 'Getrennt'}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
