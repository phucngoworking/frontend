'use client';

/**
 * Staff Points History Page - View all point transactions in the branch
 */

import { useEffect, useState } from 'react';
import { useAuth } from '../../../../../lib/auth-context';
import { listPointTransactionsByBranch } from '../../../../../lib/api/staff';
import { PointTransaction } from '../../../../../lib/types';
import { formatDateTime, formatCurrency, getStatusText } from '../../../../../lib/utils/helpers';

export default function PointsHistoryPage() {
  const { user } = useAuth();
  const [transactions, setTransactions] = useState<PointTransaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'earn' | 'redeem'>('all');

  useEffect(() => {
    if (user?.branchId) {
      loadTransactions();
    }
  }, [user]);

  async function loadTransactions() {
    if (!user?.branchId) return;

    setLoading(true);
    try {
      const data = await listPointTransactionsByBranch(user.branchId, 200);
      setTransactions(data);
    } catch (error) {
      console.error('Error loading transactions:', error);
    } finally {
      setLoading(false);
    }
  }

  const filteredTransactions = transactions.filter(t => {
    if (filter === 'all') return true;
    return t.direction.toLowerCase() === filter;
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Lịch sử giao dịch điểm</h1>
        <p className="text-gray-600 mt-2">Tất cả giao dịch điểm tại chi nhánh</p>
      </div>

      {/* Filter */}
      <div className="bg-white rounded-xl shadow-md p-6 mb-6">
        <div className="flex items-center space-x-4">
          <span className="text-sm font-medium text-gray-700">Lọc theo:</span>
          <div className="flex space-x-2">
            <button
              onClick={() => setFilter('all')}
              className={`px-4 py-2 rounded-lg font-medium transition ${
                filter === 'all'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              Tất cả ({transactions.length})
            </button>
            <button
              onClick={() => setFilter('earn')}
              className={`px-4 py-2 rounded-lg font-medium transition ${
                filter === 'earn'
                  ? 'bg-green-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              Tích điểm ({transactions.filter(t => t.direction === 'EARN').length})
            </button>
            <button
              onClick={() => setFilter('redeem')}
              className={`px-4 py-2 rounded-lg font-medium transition ${
                filter === 'redeem'
                  ? 'bg-orange-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              Sử dụng điểm ({transactions.filter(t => t.direction === 'REDEEM').length})
            </button>
          </div>
        </div>
      </div>

      {/* Transactions Table */}
      <div className="bg-white rounded-xl shadow-md overflow-hidden">
        {filteredTransactions.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-500">Chưa có giao dịch nào</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="text-left py-4 px-6 text-sm font-semibold text-gray-700">Thời gian</th>
                  <th className="text-left py-4 px-6 text-sm font-semibold text-gray-700">Loại</th>
                  <th className="text-left py-4 px-6 text-sm font-semibold text-gray-700">Số tiền</th>
                  <th className="text-right py-4 px-6 text-sm font-semibold text-gray-700">Điểm</th>
                  <th className="text-left py-4 px-6 text-sm font-semibold text-gray-700">Mã đơn</th>
                  <th className="text-left py-4 px-6 text-sm font-semibold text-gray-700">Ghi chú</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredTransactions.map((transaction) => (
                  <tr key={transaction.id} className="hover:bg-gray-50 transition">
                    <td className="py-4 px-6 text-sm text-gray-600">
                      {formatDateTime(transaction.createdAt)}
                    </td>
                    <td className="py-4 px-6">
                      <span
                        className={`inline-block px-3 py-1 rounded-full text-xs font-medium ${
                          transaction.direction === 'EARN'
                            ? 'bg-green-100 text-green-700'
                            : 'bg-orange-100 text-orange-700'
                        }`}
                      >
                        {getStatusText(transaction.direction)}
                      </span>
                    </td>
                    <td className="py-4 px-6 text-sm text-gray-900">
                      {transaction.amount ? formatCurrency(transaction.amount) : '-'}
                    </td>
                    <td className="py-4 px-6 text-sm font-semibold text-right">
                      <span
                        className={
                          transaction.direction === 'EARN' ? 'text-green-600' : 'text-orange-600'
                        }
                      >
                        {transaction.direction === 'EARN' ? '+' : '-'}
                        {Math.abs(transaction.points).toLocaleString('vi-VN')}
                      </span>
                    </td>
                    <td className="py-4 px-6 text-sm text-gray-600">
                      {transaction.sourceRef || '-'}
                    </td>
                    <td className="py-4 px-6 text-sm text-gray-600">
                      {transaction.description || '-'}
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

