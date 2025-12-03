/**
 * Toast notification helpers using react-toastify
 * All messages should be in Vietnamese for user-facing notifications
 */

import { toast, ToastOptions } from 'react-toastify';

const defaultOptions: ToastOptions = {
    position: 'top-center',
    autoClose: 3000,
    hideProgressBar: false,
    closeOnClick: true,
    pauseOnHover: true,
    draggable: true,
};

/**
 * Show success notification
 */
export const showSuccess = (message: string, options?: ToastOptions) => {
    toast.success(message, { ...defaultOptions, ...options });
};

/**
 * Show error notification
 */
export const showError = (message: string, options?: ToastOptions) => {
    toast.error(message, { ...defaultOptions, ...options });
};

/**
 * Show info notification
 */
export const showInfo = (message: string, options?: ToastOptions) => {
    toast.info(message, { ...defaultOptions, ...options });
};

/**
 * Show warning notification
 */
export const showWarning = (message: string, options?: ToastOptions) => {
    toast.warning(message, { ...defaultOptions, ...options });
};

/**
 * Show loading notification (returns toast ID for updating)
 */
export const showLoading = (message: string) => {
    return toast.loading(message, defaultOptions);
};

/**
 * Update existing toast (e.g., loading -> success/error)
 */
export const updateToast = (
    toastId: string | number,
    message: string,
    type: 'success' | 'error' | 'info' | 'warning'
) => {
    toast.update(toastId, {
        render: message,
        type,
        isLoading: false,
        ...defaultOptions,
    });
};

