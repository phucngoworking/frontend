'use client';

/**
 * Custom confirm modal component with blurred background
 * Replaces browser's native confirm() dialog
 */

import { useEffect } from 'react';

interface ConfirmModalProps {
    isOpen: boolean;
    title: string;
    message: string;
    confirmText?: string;
    cancelText?: string;
    onConfirm: () => void;
    onCancel: () => void;
    variant?: 'danger' | 'warning' | 'info';
}

export function ConfirmModal({
    isOpen,
    title,
    message,
    confirmText = 'Xác nhận',
    cancelText = 'Hủy',
    onConfirm,
    onCancel,
    variant = 'warning',
}: ConfirmModalProps) {
    // Lock body scroll when modal is open
    useEffect(() => {
        if (isOpen) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = '';
        }

        return () => {
            document.body.style.overflow = '';
        };
    }, [isOpen]);

    if (!isOpen) return null;

    const variantColors = {
        danger: {
            button: 'bg-red-600 hover:bg-red-700',
            icon: '🚨',
        },
        warning: {
            button: 'bg-yellow-600 hover:bg-yellow-700',
            icon: '⚠️',
        },
        info: {
            button: 'bg-blue-600 hover:bg-blue-700',
            icon: 'ℹ️',
        },
    };

    const colors = variantColors[variant];

    return (
        <div
            className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={onCancel}
        >
            <div
                className="bg-white rounded-xl shadow-2xl max-w-md w-full p-6 transform transition-all"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="flex items-start space-x-4 mb-4">
                    <div className="text-3xl">{colors.icon}</div>
                    <div className="flex-1">
                        <h3 className="text-lg font-semibold text-gray-900 mb-2">
                            {title}
                        </h3>
                        <p className="text-sm text-gray-600">{message}</p>
                    </div>
                </div>

                <div className="flex justify-end space-x-3 mt-6">
                    <button
                        onClick={onCancel}
                        className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 text-gray-700 font-medium transition"
                    >
                        {cancelText}
                    </button>
                    <button
                        onClick={() => {
                            onConfirm();
                            onCancel();
                        }}
                        className={`px-4 py-2 ${colors.button} text-white rounded-lg font-medium transition`}
                    >
                        {confirmText}
                    </button>
                </div>
            </div>
        </div>
    );
}

