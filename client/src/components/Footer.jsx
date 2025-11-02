/**
 * Footer component
 */

import { WS_URL, UPDATE_INTERVAL, UPDATE_RATE_HZ } from '../constants';

/**
 * Footer component displaying server information
 */
export const Footer = () => {
  return (
    <footer className="footer">
      <p>Update Rate: {UPDATE_RATE_HZ}Hz ({UPDATE_INTERVAL}ms) | Server: {WS_URL}</p>
    </footer>
  );
};
