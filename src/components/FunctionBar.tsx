import { useEffect, useCallback } from 'react';

export interface FunctionButton {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  variant?: 'default' | 'green' | 'red' | 'yellow';
}

interface FunctionBarProps {
  buttons: (FunctionButton | null)[];
  disableKeyboard?: boolean;
}

const variantStyles: Record<string, string> = {
  default: 'bg-gray-700 hover:bg-gray-600 disabled:bg-gray-800',
  green: 'bg-green-600 hover:bg-green-500 disabled:bg-green-900',
  red: 'bg-red-600 hover:bg-red-500 disabled:bg-red-900',
  yellow: 'bg-yellow-600 hover:bg-yellow-500 disabled:bg-yellow-900',
};

export function FunctionBar({ buttons, disableKeyboard = false }: FunctionBarProps) {
  // Ensure we always have exactly 6 slots
  const slots = [...buttons];
  while (slots.length < 6) {
    slots.push(null);
  }

  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      if (disableKeyboard) return;

      // F1-F6 keys
      if (event.key >= 'F1' && event.key <= 'F6') {
        event.preventDefault();
        const index = parseInt(event.key.slice(1)) - 1;
        const button = slots[index];
        if (button && !button.disabled) {
          button.onClick();
        }
      }
    },
    [slots, disableKeyboard]
  );

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [handleKeyDown]);

  return (
    <div className="h-32 bg-gray-800 border-t border-gray-700 flex items-center px-2 gap-2">
      {slots.map((button, index) => (
        <div key={index} className="flex-1 h-28">
          {button ? (
            <button
              onClick={button.onClick}
              disabled={button.disabled}
              className={`w-full h-full rounded-lg font-medium text-white transition-colors flex flex-col items-center justify-center gap-1 ${
                variantStyles[button.variant || 'default']
              } disabled:opacity-50 disabled:cursor-not-allowed touch-manipulation`}
            >
              <span className="text-xs text-gray-400">F{index + 1}</span>
              <span className="text-lg">{button.label}</span>
            </button>
          ) : (
            <div className="w-full h-full rounded-lg bg-gray-800 border border-gray-700 flex flex-col items-center justify-center">
              <span className="text-xs text-gray-600">F{index + 1}</span>
              <span className="text-gray-600">-</span>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
