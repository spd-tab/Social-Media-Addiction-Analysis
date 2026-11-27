import React from 'react';
import { RefreshCw, Settings, WifiOff } from 'lucide-react';

interface ApiErrorCardProps {
  title?: string;
  message: string;
  apiUrl: string;
  onRetry: () => void;
  onOpenApiSettings: () => void;
  isRetrying?: boolean;
}

export const ApiErrorCard: React.FC<ApiErrorCardProps> = ({
  title = 'Unable to connect to the API',
  message,
  apiUrl,
  onRetry,
  onOpenApiSettings,
  isRetrying = false,
}) => {
  return (
    <div
      role="alert"
      className="bg-surface-container-lowest rounded-xl p-5 shadow-sm border border-error-container flex flex-col gap-3.5"
    >
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-full bg-error-container text-on-error-container flex items-center justify-center shrink-0">
          <WifiOff className="w-5 h-5" />
        </div>
        <div className="flex flex-col gap-1 min-w-0">
          <h3 className="font-display text-base font-semibold text-on-surface">{title}</h3>
          <p className="text-[13px] leading-[18px] text-on-surface-variant">{message}</p>
        </div>
      </div>

      <div className="bg-surface-container-low rounded-lg px-3 py-2 flex flex-col gap-0.5">
        <span className="text-[11px] font-medium text-on-surface-variant">
          Current API server URL
        </span>
        <span className="text-xs font-mono text-on-surface truncate">{apiUrl}</span>
      </div>

      <p className="text-xs text-on-surface-variant">
        Hint: Verify your Flask backend is running and check the API URL in Profile settings.
      </p>

      <div className="flex items-center gap-2 pt-0.5">
        <button
          type="button"
          onClick={onRetry}
          disabled={isRetrying}
          className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-lg bg-primary-container hover:bg-primary text-on-primary text-xs font-semibold shadow-sm active:scale-[0.99] transition-all disabled:opacity-60 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isRetrying ? 'animate-spin' : ''}`} />
          <span>{isRetrying ? 'Retrying...' : 'Retry'}</span>
        </button>
        <button
          type="button"
          onClick={onOpenApiSettings}
          className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3.5 rounded-lg bg-surface-container-low hover:bg-surface-container text-on-surface text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
        >
          <Settings className="w-3.5 h-3.5" />
          <span>Check API URL</span>
        </button>
      </div>
    </div>
  );
};
