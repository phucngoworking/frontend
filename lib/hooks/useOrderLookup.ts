/**
 * useOrderLookup - Custom hook for order verification
 * Handles order lookup, validation, and state management
 */

import { useState } from 'react';
import { fetchOrderByCode } from '../api/staff';
import { Order, CustomerWithDetails } from '../types';

interface OrderLookupState {
    order: Order | null;
    isLoading: boolean;
    error: string | null;
    warnings: string[];
}

interface UseOrderLookupReturn extends OrderLookupState {
    lookupOrder: (orderCode: string) => Promise<void>;
    validateOrderWithCustomer: (customer: CustomerWithDetails) => string[];
    isOrderValidForPoints: () => boolean;
    clearOrder: () => void;
}

/**
 * Hook to manage order lookup and validation
 */
export function useOrderLookup(): UseOrderLookupReturn {
    const [state, setState] = useState<OrderLookupState>({
        order: null,
        isLoading: false,
        error: null,
        warnings: [],
    });

    /**
     * Lookup order by code
     */
    const lookupOrder = async (orderCode: string) => {
        if (!orderCode.trim()) {
            setState({
                order: null,
                isLoading: false,
                error: 'Vui lòng nhập mã đơn hàng',
                warnings: [],
            });
            return;
        }

        setState({
            order: null,
            isLoading: true,
            error: null,
            warnings: [],
        });

        try {
            const order = await fetchOrderByCode(orderCode.trim());

            // Generate warnings based on order status
            const warnings: string[] = [];

            if (order.status === 'pending') {
                warnings.push('⚠️ Đơn hàng chưa ở trạng thái thanh toán/hoàn tất. Vui lòng kiểm tra lại trước khi tích điểm.');
            } else if (order.status === 'cancelled') {
                warnings.push('⛔ Đơn hàng đã bị hủy. Không thể tích điểm cho đơn hàng này.');
            } else if (order.status === 'refunded') {
                warnings.push('🔄 Đơn hàng đã được hoàn tiền. Vui lòng xác nhận lại trước khi xử lý.');
            }

            setState({
                order,
                isLoading: false,
                error: null,
                warnings,
            });
        } catch (error: any) {
            setState({
                order: null,
                isLoading: false,
                error: error.message || 'Lỗi khi kiểm tra đơn hàng',
                warnings: [],
            });
        }
    };

    /**
     * Validate order against selected customer
     * Returns array of warning messages
     */
    const validateOrderWithCustomer = (customer: CustomerWithDetails): string[] => {
        if (!state.order) return [];

        const warnings: string[] = [];

        // Check if customer phone matches
        const orderPhone = state.order.customer.phone.replace(/\s/g, '');
        const customerPhone = customer.user.phone.replace(/\s/g, '');

        if (orderPhone !== customerPhone) {
            warnings.push(
                `⚠️ Khách trong đơn hàng (${state.order.customer.name} - ${state.order.customer.phone}) khác với khách đang chọn (${customer.user.fullName} - ${customer.user.phone}). Vui lòng kiểm tra lại.`
            );
        }

        return warnings;
    };

    /**
     * Check if order is valid for earning points
     */
    const isOrderValidForPoints = (): boolean => {
        if (!state.order) return false;

        // Only completed or paid orders are valid
        return ['completed', 'paid', 'confirmed'].includes(state.order.status);
    };

    /**
     * Clear order state
     */
    const clearOrder = () => {
        setState({
            order: null,
            isLoading: false,
            error: null,
            warnings: [],
        });
    };

    return {
        order: state.order,
        isLoading: state.isLoading,
        error: state.error,
        warnings: state.warnings,
        lookupOrder,
        validateOrderWithCustomer,
        isOrderValidForPoints,
        clearOrder,
    };
}

