'use client';

/**
 * Card Fees Management Page
 */

import { useState } from 'react';
import useSWR from 'swr';
import { useAuth } from '../../../../lib/auth-context';
import { listCardFees, updateCardFeeStatus, updateCardFeeDescription } from '../../../../lib/api/admin';
import { formatDate, formatCurrency } from '../../../../lib/utils/helpers';

export default function CardFeesPage() {
  const { user } = useAuth();
  const [filterType, setFilterType] = useState<string>('ALL');
  const [filterStatus, setFilterStatus] = useState<string>('ALL');

  const { data: fees, mutate, isLoading } = useSWR(
    ['admin-card-fees', filterType, filterStatus],
    () =>
      listCardFees({
        type: filterType !== 'ALL' ? (filterType as any) : undefined,
        status: filterStatus !== 'ALL' ? (filterStatus as any) : undefined,
      })
  );

  const handleStatusChange = async (feeId: string, newStatus: 'PENDING' | 'PAID' | 'WAIVED' | 'CANCELLED') => {
    if (!user) return;
    if (!confirm(`Chuyển trạng thái sang ${newStatus}?`)) return;

    try {
      await updateCardFeeStatus(feeId, newStatus, user.id);
      mutate();
    } catch (error: any) {
      alert(error.message || 'Có lỗi xảy ra');
    }
  };

  const handleUpdateDescription = async (feeId: string, currentDesc: string | undefined) => {
    if (!user) return;
    const newDesc = prompt('Nhập mô tả mới:', currentDesc || '');
    if (newDesc === null) return;

    try {
      await updateCardFeeDescription(feeId, newDesc, user.id);
      mutate();
    } catch (error: any) {
      alert(error.message || 'Có lỗi xảy ra');
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
      </div>
    );
  }

  // Calculate totals
  const totalRevenue = fees?.filter(f => f.status === 'PAID').reduce((sum, f) => sum + f.amount, 0) || 0;
  const pendingRevenue = fees?.filter(f => f.status === 'PENDING').reduce((sum, f) => sum + f.amount, 0) || 0;

  return (
    <div className="max-w-7xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Quản lý phí thẻ</h1>
        <p className="text-gray-600 mt-2">Quản lý giao dịch phí thẻ trong hệ thống</p>
      </div>

      {/* Revenue Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
        <div className="bg-gradient-to-br from-green-500 to-emerald-600 text-white rounded-xl shadow-md p-6">
          <div className="text-sm opacity-90 mb-2">Tổng doanh thu</div>
          <div className="text-3xl font-bold">{formatCurrency(totalRevenue)}</div>
          <div className="text-xs opacity-75 mt-1">Đã thanh toán</div>
        </div>

        <div className="bg-gradient-to-br from-yellow-500 to-orange-600 text-white rounded-xl shadow-md p-6">
          <div className="text-sm opacity-90 mb-2">Chờ thanh toán</div>
          <div className="text-3xl font-bold">{formatCurrency(pendingRevenue)}</div>
          <div className="text-xs opacity-75 mt-1">Đang chờ</div>
        </div>

        <div className="bg-gradient-to-br from-purple-500 to-indigo-600 text-white rounded-xl shadow-md p-6">
          <div className="text-sm opacity-90 mb-2">Tổng giao dịch</div>
          <div className="text-3xl font-bold">{fees?.length || 0}</div>
          <div className="text-xs opacity-75 mt-1">Tất cả</div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg shadow-md p-4 mb-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Loại phí:</label>
            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
            >
              <option value="ALL">Tất cả</option>
              <option value="ISSUE">Phí phát hành</option>
              <option value="ANNUAL">Phí hàng năm</option>
              <option value="UPGRADE">Phí nâng cấp</option>
              <option value="REPLACEMENT">Phí thay thế</option>
              <option value="OTHER">Khác</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Trạng thái:</label>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
            >
              <option value="ALL">Tất cả</option>
              <option value="PENDING">Chờ thanh toán</option>
              <option value="PAID">Đã thanh toán</option>
              <option value="WAIVED">Miễn phí</option>
              <option value="CANCELLED">Đã hủy</option>
            </select>
          </div>
        </div>
      </div>

      {/* Fees Table */}
      <div className="bg-white rounded-xl shadow-md overflow-hidden">
        {!fees || fees.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-500">Không tìm thấy giao dịch phí nào</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Loại phí
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Số tiền
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Trạng thái
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Mô tả
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Ngày tạo
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Thao tác
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {fees.map((fee) => (
                  <tr key={fee.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="px-2 py-1 text-xs font-medium bg-blue-100 text-blue-800 rounded-full">
                        {fee.type}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-base font-semibold text-gray-900">
                        {formatCurrency(fee.amount)}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span
                        className={`px-2 py-1 text-xs font-medium rounded-full ${
                          fee.status === 'PAID'
                            ? 'bg-green-100 text-green-800'
                            : fee.status === 'PENDING'
                            ? 'bg-yellow-100 text-yellow-800'
                            : fee.status === 'WAIVED'
                            ? 'bg-purple-100 text-purple-800'
                            : 'bg-red-100 text-red-800'
                        }`}
                      >
                        {fee.status}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-gray-900 max-w-xs truncate">
                        {fee.description || '-'}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {formatDate(fee.createdAt)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium space-x-2">
                      {fee.status === 'PENDING' && (
                        <>
                          <button
                            onClick={() => handleStatusChange(fee.id, 'PAID')}
                            className="text-green-600 hover:text-green-900"
                          >
                            Đã TT
                          </button>
                          <button
                            onClick={() => handleStatusChange(fee.id, 'WAIVED')}
                            className="text-purple-600 hover:text-purple-900"
                          >
                            Miễn phí
                          </button>
                          <button
                            onClick={() => handleStatusChange(fee.id, 'CANCELLED')}
                            className="text-red-600 hover:text-red-900"
                          >
                            Hủy
                          </button>
                        </>
                      )}
                      <button
                        onClick={() => handleUpdateDescription(fee.id, fee.description)}
                        className="text-blue-600 hover:text-blue-900"
                      >
                        Sửa MÔ
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

