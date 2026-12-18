import { useState } from 'react';

// Maps raw technical errors to plain-language text for users
const getFriendlyMessage = (raw) => {
  const text = String(raw || '');
  const lower = text.toLowerCase();
  if (lower.includes('e11000') || lower.includes('duplicate key') || lower.includes('already registered')) {
    return 'This account or email is already registered.';
  }
  if (lower.includes('invalid') || lower.includes('incorrect') || lower.includes('401')) {
    return 'Incorrect email or password.';
  }
  if (lower.includes('network error') || lower.includes('econnrefused') || lower.includes('timeout')) {
    return 'Cannot reach the server right now.';
  }
  return text;
};

// Renders an inline user-friendly error with an expandable technical details toggle
const ErrorMessage = ({ message }) => {
  const [showDetails, setShowDetails] = useState(false);

  if (!message) return null;

  const rawText = String(message);
  const friendlyText = getFriendlyMessage(rawText);

  return (
    <div className="p-2.5 bg-red-50 border border-red-200 rounded text-xs text-red-700 space-y-1">
      <div className="flex items-start justify-between gap-2">
        <span>{friendlyText}</span>
        {/* [BUTTON: toggle-error-details] */}
        <button
          id="toggle-error-details"
          type="button"
          onClick={() => setShowDetails((prev) => !prev)}
          className="text-[11px] text-red-600 hover:text-red-900 cursor-pointer shrink-0 font-mono"
          aria-label="Toggle technical details"
        >
          {showDetails ? '▾' : '▸'}
        </button>
      </div>
      {showDetails && (
        <p className="pt-1 border-t border-red-200 text-[11px] font-mono text-red-600 break-all">
          {rawText}
        </p>
      )}
    </div>
  );
};

export default ErrorMessage;
