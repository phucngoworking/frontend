'use client';

/**
 * Customer Points Page - Point balance and transaction history
 */

import { useEffect, useState } from 'react';
import { useAuth } from '../../../../lib/auth-context';
import {
  getMemberProfile,
  getMembershipCard,
  getPointBalance,
  getPointTransactions,
} from '../../../../lib/api/customer';
import { PointBalance, PointTransaction } from '../../../../lib/types';
import { formatCurrency, formatDateTime, getStatusText } from '../../../../lib/utils/helpers';

export default function PointsPage() {
  const { user } = useAuth();
  const [balance, setBalance] = useState<PointBalance | null>(null);
  const [transactions, setTransactions] = useState<PointTransaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>('all'); // 'all', '7days', '30days', '3months'

  useEffect(() => {
    if (user) {
      loadData();
    }
  }, [user]);

  async function loadData() {
    if (!user) return;

    try {
      const member = await getMemberProfile(user.id);
      if (!member) {
        setLoading(false);
        return;
      }

      const card = await getMembershipCard(member.id);
      if (!card) {
        setLoading(false);
        return;
      }

      const [balanceData, transactionsData] = await Promise.all([
        getPointBalance(card.id),
        getPointTransactions(card.id),
      ]);

      setBalance(balanceData);
      setTransactions(transactionsData);
    } catch (error) {
      console.error('Error loading points data:', error);
    } finally {
      setLoading(false);
    }
  }

  const filteredTransactions = transactions.filter((t) => {
    if (filter === 'all') return true;
    
    const now = new Date();
    const transactionDate = new Date(t.createdAt);
    const diffDays = Math.floor((now.getTime() - transactionDate.getTime()) / (1000 * 60 * 60 * 24));

    if (filter === '7days') return diffDays <= 7;
    if (filter === '30days') return diffDays <= 30;
    if (filter === '3months') return diffDays <= 90;
    
    return true;
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div>
      </div>
    );
  }

  if (!balance) {
    return (
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">Điểm thưởng</h1>
        <div className="bg-white rounded-xl shadow-md p-8 text-center">
          <p className="text-gray-600 mb-4">Bạn chưa có thẻ thành viên hoặc chưa có dữ liệu điểm thưởng</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto">
      <h1 className="text-3xl font-bold text-gray-900 mb-8">Điểm thưởng</h1>

      {/* Point balance summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="bg-gradient-to-br from-green-500 to-green-600 text-white rounded-xl shadow-lg p-6">
          <p className="text-sm opacity-90 mb-2">Điểm hiện tại</p>
          <p className="text-4xl font-bold">{balance.balance.toLocaleString('vi-VN')}</p>
        </div>

        <div className="bg-white rounded-xl shadow-md p-6">
          <p className="text-sm text-gray-600 mb-2">Tổng điểm đã tích</p>
          <p className="text-3xl font-bold text-gray-900">{balance.totalEarned.toLocaleString('vi-VN')}</p>
        </div>

        <div className="bg-white rounded-xl shadow-md p-6">
          <p className="text-sm text-gray-600 mb-2">Tổng điểm đã sử dụng</p>
          <p className="text-3xl font-bold text-gray-900">{balance.totalRedeemed.toLocaleString('vi-VN')}</p>
        </div>
      </div>

      {/* Transaction history */}
      <div className="bg-white rounded-xl shadow-md p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-semibold text-gray-900">Lịch sử giao dịch</h2>
          
          {/* Filter */}
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none"
          >
            <option value="all">Tất cả</option>
            <option value="7days">7 ngày gần đây</option>
            <option value="30days">30 ngày gần đây</option>
            <option value="3months">3 tháng gần đây</option>
          </select>
        </div>

        {filteredTransactions.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-500">Chưa có giao dịch nào</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Ngày</th>
                  <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Loại</th>
                  <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Giao dịch</th>
                  <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Số tiền</th>
                  <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Điểm</th>
                  <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Ghi chú</th>
                </tr>
              </thead>
              <tbody>
                {filteredTransactions.map((transaction) => (
                  <tr key={transaction.id} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="py-3 px-4 text-sm text-gray-600">
                      {formatDateTime(transaction.createdAt)}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`
                          inline-block px-2 py-1 rounded-full text-xs font-medium
                          ${transaction.direction === 'EARN' ? 'bg-green-100 text-green-700' : 'bg-orange-100 text-orange-700'}
                        `}
                      >
                        {getStatusText(transaction.direction)}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-sm text-gray-900">
                      {getStatusText(transaction.sourceType)}
                    </td>
                    <td className="py-3 px-4 text-sm text-gray-900 text-right">
                      {transaction.amount ? formatCurrency(transaction.amount) : '-'}
                    </td>
                    <td className="py-3 px-4 text-sm font-semibold text-right">
                      <span className={transaction.direction === 'EARN' ? 'text-green-600' : 'text-orange-600'}>
                        {transaction.direction === 'EARN' ? '+' : '-'}
                        {Math.abs(transaction.points).toLocaleString('vi-VN')}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-sm text-gray-600">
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

