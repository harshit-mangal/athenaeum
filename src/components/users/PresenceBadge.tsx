'use client';

interface PresenceBadgeProps {
  isOnline: boolean;
  showText?: boolean;
  className?: string;
}

export default function PresenceBadge({
  isOnline,
  showText = false,
  className = '',
}: PresenceBadgeProps) {
  return (
    <span className={`inline-flex items-center gap-1.5 ${className}`}>
      <span
        className={`h-2.5 w-2.5 rounded-full ring-2 ring-white ${
          isOnline ? 'bg-emerald-500' : 'bg-sage-300'
        }`}
        title={isOnline ? 'Online now' : 'Offline'}
        aria-label={isOnline ? 'Online now' : 'Offline'}
      />
      {showText && (
        <span
          className={`text-xs font-medium ${
            isOnline ? 'text-emerald-700' : 'text-sage-400'
          }`}
        >
          {isOnline ? 'Online' : 'Offline'}
        </span>
      )}
    </span>
  );
}
