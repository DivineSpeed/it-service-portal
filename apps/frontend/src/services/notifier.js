import { notification } from 'antd';

/**
 * Global notification singleton.
 * Can be called from anywhere — including Axios interceptors outside React.
 *
 * Usage:
 *   import { notifier } from '../services/notifier';
 *   notifier.error('Server Error', 'Something went wrong. Please try again.');
 */
export const notifier = {
  error: (message, description) =>
    notification.error({ message, description, placement: 'topRight', duration: 5 }),

  success: (message, description) =>
    notification.success({ message, description, placement: 'topRight', duration: 3 }),

  warning: (message, description) =>
    notification.warning({ message, description, placement: 'topRight', duration: 4 }),

  info: (message, description) =>
    notification.info({ message, description, placement: 'topRight', duration: 4 }),
};
