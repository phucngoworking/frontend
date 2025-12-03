'use client';

/**
 * Points Management Page - Overview of all point transactions
 */

import { useState } from 'react';
import useSWR from 'swr';
import Link from 'next/link';
import { useAuth } from '../../../../lib/auth-context';
import { listPointTransactions, listBranches, manualAdjustPoints } from '../../../../lib/api/admin';
import { formatDateTime, getStatusText } from '../../../../lib/utils/helpers';

export default function PointsPage() {
  const { user } = useAuth();
  const [filterDirection, setFilterDirection] = useState<string>('ALL');
  const [filterSourceType, setFilterSourceType] = useState<string>('ALL');
  const [filterBranch, setFilterBranch] = useState<string>('ALL');
  const [showAdjustModal, setShowAdjustModal] = useState(false);
  const [adjustFormData, setAdjustFormData] = useState({
    cardId: '',
    points: 0,
    description: '',
  });
  const [saving, setSaving] = useState(false);

  const { data: transactions, mutate, isLoading } = useSWR(
    ['admin-points', filterDirection, filterSourceType, filterBranch],
    () =>
      listPointTransactions({
        direction: filterDirection !== 'ALL' ? (filterDirection as any) : undefined,
        sourceType: filterSourceType !== 'ALL' ? filterSourceType : undefined,
        branchId: filterBranch !== 'ALL' ? filterBranch : undefined,
      })
  );

  const { data: branches } = useSWR('admin-branches-points', listBranches);

  const handleAdjust = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    setSaving(true);
    try {
      await manualAdjustPoints(adjustFormData, user.id);
      mutate();
      setShowAdjustModal(false);
      setAdjustFormData({ cardId: '', points: 0, description: '' });
      alert('Điều chỉnh điểm thành công!');
    } catch (error: any) {
      alert(error.message || 'Có lỗi xảy ra');
    } finally {
      setSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
      </div>
    );
  }

  // Calculate stats
  const totalEarned =
    transactions?.filter((t) => t.direction === 'EARN').reduce((sum, t) => sum + t.points, 0) || 0;
  const totalRedeemed =
    transactions?.filter((t) => t.direction === 'REDEEM').reduce((sum, t) => sum + Math.abs(t.points), 0) || 0;

  return (
    <div className="max-w-7xl mx-auto">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Quản lý điểm thưởng</h1>
          <p className="text-gray-600 mt-2">Theo dõi và điều chỉnh điểm thưởng trong hệ thống</p>
        </div>
        <button
          onClick={() => setShowAdjustModal(true)}
          className="px-6 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition font-medium"
        >
          ➕ Điều chỉnh điểm
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
        <div className="bg-gradient-to-br from-green-500 to-emerald-600 text-white rounded-xl shadow-md p-6">
          <div className="text-sm opacity-90 mb-2">Tổng điểm tích</div>
          <div className="text-3xl font-bold">{totalEarned.toLocaleString('vi-VN')}</div>
        </div>

        <div className="bg-gradient-to-br from-orange-500 to-red-600 text-white rounded-xl shadow-md p-6">
          <div className="text-sm opacity-90 mb-2">Tổng điểm đã dùng</div>
          <div className="text-3xl font-bold">{totalRedeemed.toLocaleString('vi-VN')}</div>
        </div>

        <div className="bg-gradient-to-br from-purple-500 to-indigo-600 text-white rounded-xl shadow-md p-6">
          <div className="text-sm opacity-90 mb-2">Tăng trưởng ròng</div>
          <div className="text-3xl font-bold">
            {totalEarned - totalRedeemed > 0 ? '+' : ''}
            {(totalEarned - totalRedeemed).toLocaleString('vi-VN')}
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg shadow-md p-4 mb-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Hướng:</label>
            <select
              value={filterDirection}
              onChange={(e) => setFilterDirection(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
            >
              <option value="ALL">Tất cả</option>
              <option value="EARN">Tích điểm</option>
              <option value="REDEEM">Sử dụng điểm</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Nguồn:</label>
            <select
              value={filterSourceType}
              onChange={(e) => setFilterSourceType(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
            >
              <option value="ALL">Tất cả</option>
              <option value="PURCHASE">Mua hàng</option>
              <option value="MANUAL_ADJUST">Điều chỉnh</option>
              <option value="REFUND">Hoàn tiền</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Chi nhánh:</label>
            <select
              value={filterBranch}
              onChange={(e) => setFilterBranch(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
            >
              <option value="ALL">Tất cả</option>
              {branches?.map((branch) => (
                <option key={branch.id} value={branch.id}>
                  {branch.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Transactions Table */}
      <div className="bg-white rounded-xl shadow-md overflow-hidden">
        {!transactions || transactions.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-500">Không tìm thấy giao dịch điểm nào</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Hướng
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Điểm
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Nguồn
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Mô tả
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Thời gian
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {transactions.map((transaction) => (
                  <tr key={transaction.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span
                        className={`px-2 py-1 text-xs font-medium rounded-full ${
                          transaction.direction === 'EARN'
                            ? 'bg-green-100 text-green-800'
                            : 'bg-orange-100 text-orange-800'
                        }`}
                      >
                        {transaction.direction === 'EARN' ? '📈 Tích' : '📉 Dùng'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div
                        className={`text-base font-bold ${
                          transaction.direction === 'EARN' ? 'text-green-600' : 'text-orange-600'
                        }`}
                      >
                        {transaction.direction === 'EARN' ? '+' : ''}
                        {transaction.points.toLocaleString('vi-VN')}
                      </div>
                      {transaction.amount && (
                        <div className="text-xs text-gray-500">
                          ({transaction.amount.toLocaleString('vi-VN')}đ)
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="px-2 py-1 text-xs font-medium bg-gray-100 text-gray-800 rounded">
                        {transaction.sourceType}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-gray-900">{transaction.description || '-'}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {formatDateTime(transaction.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Manual Adjust Modal */}
      {showAdjustModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-8 max-w-md w-full mx-4">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Điều chỉnh điểm thủ công</h2>

            <form onSubmit={handleAdjust} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  ID Thẻ <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={adjustFormData.cardId}
                  onChange={(e) => setAdjustFormData({ ...adjustFormData, cardId: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                  placeholder="Nhập ID thẻ thành viên"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Tìm ID thẻ trong trang quản lý thẻ
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Số điểm <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  required
                  value={adjustFormData.points}
                  onChange={(e) =>
                    setAdjustFormData({ ...adjustFormData, points: parseInt(e.target.value) })
                  }
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                  placeholder="Số dương = thêm, số âm = trừ"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Số dương để thêm điểm, số âm để trừ điểm
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Lý do <span className="text-red-500">*</span>
                </label>
                <textarea
                  required
                  value={adjustFormData.description}
                  onChange={(e) =>
                    setAdjustFormData({ ...adjustFormData, description: e.target.value })
                  }
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                  placeholder="Lý do điều chỉnh điểm"
                  rows={3}
                />
              </div>

              <div className="flex space-x-4 pt-4">
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 px-6 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition font-medium disabled:opacity-50"
                >
                  {saving ? 'Đang xử lý...' : 'Điều chỉnh'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowAdjustModal(false)}
                  className="flex-1 px-6 py-3 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition font-medium"
                >
                  Hủy
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

