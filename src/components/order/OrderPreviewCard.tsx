'use client';

/**
 * OrderPreviewCard - Display order information for verification
 * Used in staff points page before earning/redeeming points
 */

import { Order } from '../../../lib/types';
import { formatCurrency, formatDateTime, getStatusText } from '../../../lib/utils/helpers';

interface OrderPreviewCardProps {
    order: Order;
    isLoadingVerification?: boolean;
    warnings?: string[];
}

/**
 * Get order status badge color
 */
function getOrderStatusColor(status: string): string {
    const colors: Record<string, string> = {
        completed: 'bg-green-100 text-green-800 border-green-300',
        paid: 'bg-blue-100 text-blue-800 border-blue-300',
        confirmed: 'bg-blue-100 text-blue-800 border-blue-300',
        pending: 'bg-yellow-100 text-yellow-800 border-yellow-300',
        cancelled: 'bg-red-100 text-red-800 border-red-300',
        refunded: 'bg-gray-100 text-gray-800 border-gray-300',
    };
    return colors[status] || 'bg-gray-100 text-gray-800 border-gray-300';
}

/**
 * Get Vietnamese order status text
 */
function getOrderStatusText(status: string): string {
    const texts: Record<string, string> = {
        completed: 'Hoàn tất',
        paid: 'Đã thanh toán',
        confirmed: 'Đã xác nhận',
        pending: 'Chờ xử lý',
        cancelled: 'Đã hủy',
        refunded: 'Đã hoàn tiền',
    };
    return texts[status] || status;
}

export default function OrderPreviewCard({ order, isLoadingVerification, warnings = [] }: OrderPreviewCardProps) {
    return (
        <div className="mt-4 p-5 bg-linear-to-br from-blue-50 to-indigo-50 border-2 border-blue-200 rounded-xl shadow-sm">
            {/* Header */}
            <div className="flex items-center justify-between mb-4">
                <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center">
                        <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                    </div>
                    <div>
                        <p className="text-sm text-gray-600 font-medium">Mã đơn hàng</p>
                        <p className="text-lg font-bold text-gray-900">{order.order_code}</p>
                    </div>
                </div>
                <span className={`px-3 py-1.5 rounded-full text-sm font-semibold border ${getOrderStatusColor(order.status)}`}>
                    {getOrderStatusText(order.status)}
                </span>
            </div>

            {/* Warnings */}
            {warnings.length > 0 && (
                <div className="mb-4 space-y-2">
                    {warnings.map((warning, index) => (
                        <div key={index} className="flex items-start space-x-2 p-3 bg-amber-50 border border-amber-300 rounded-lg">
                            <svg className="w-5 h-5 text-amber-600 mt-0.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                            </svg>
                            <p className="text-sm text-amber-800 font-medium">{warning}</p>
                        </div>
                    ))}
                </div>
            )}

            {/* Order Details Grid */}
            <div className="grid grid-cols-2 gap-4 mb-4">
                {/* Date & Time */}
                <div>
                    <p className="text-xs text-gray-600 mb-1">Ngày tạo đơn</p>
                    <p className="text-sm font-semibold text-gray-900">{formatDateTime(order.created_at)}</p>
                </div>

                {/* Branch */}
                {order.branch_name && (
                    <div>
                        <p className="text-xs text-gray-600 mb-1">Chi nhánh</p>
                        <p className="text-sm font-semibold text-gray-900">{order.branch_name}</p>
                    </div>
                )}
            </div>

            {/* Total Amount - Highlighted */}
            <div className="mb-4 p-4 bg-white border-2 border-blue-300 rounded-lg">
                <p className="text-xs text-gray-600 mb-1">Tổng tiền</p>
                <p className="text-2xl font-bold text-blue-600">{formatCurrency(order.total_amount)}</p>
            </div>

            {/* Customer Info */}
            <div className="mb-4 p-3 bg-white rounded-lg border border-gray-200">
                <p className="text-xs text-gray-600 mb-2">Thông tin khách hàng</p>
                <div className="flex items-center justify-between">
                    <div>
                        <p className="text-sm font-semibold text-gray-900">{order.customer.name}</p>
                        <p className="text-sm text-gray-600">{order.customer.phone}</p>
                    </div>
                    <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                    </svg>
                </div>
            </div>

            {/* Line Items */}
            {order.line_items && order.line_items.length > 0 && (
                <div className="pt-3 border-t border-blue-200">
                    <p className="text-xs text-gray-600 mb-2">Sản phẩm ({order.line_items.length})</p>
                    <div className="space-y-2">
                        {order.line_items.slice(0, 3).map((item) => (
                            <div key={item.id} className="flex items-center justify-between text-sm">
                                <div className="flex-1">
                                    <span className="text-gray-700">{item.name}</span>
                                    <span className="text-gray-500 ml-2">x{item.quantity}</span>
                                </div>
                                <span className="font-semibold text-gray-900">{formatCurrency(item.subtotal)}</span>
                            </div>
                        ))}
                        {order.line_items.length > 3 && (
                            <p className="text-xs text-gray-500 italic">+ {order.line_items.length - 3} sản phẩm khác...</p>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}

