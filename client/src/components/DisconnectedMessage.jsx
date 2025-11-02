/**
 * Disconnected message component
 */

import { WS_URL } from '../constants';

/**
 * Component displayed when connection is lost
 */
export const DisconnectedMessage = ({ reconnectCountdown, onRetry }) => {
  return (
    <div className="disconnected-message" role="alert" aria-live="assertive">
      <div className="alert">
        <h2>Connection Lost</h2>
        <p>Unable to connect to the telemetry server.</p>
        <p>Make sure the server is running on {WS_URL}</p>
        {reconnectCountdown !== null && (
          <p className="reconnect-info" aria-live="polite">
            Reconnecting in {reconnectCountdown} second{reconnectCountdown !== 1 ? 's' : ''}...
          </p>
        )}
        <button
          onClick={onRetry}
          className="reconnect-button"
          aria-label="Retry connection now"
        >
          Retry Now
        </button>
      </div>
    </div>
  );
};
