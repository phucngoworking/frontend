'use client';

/**
 * Member Points History Page
 */

import { use, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { getMemberPoints } from '../../../../../lib/api/admin';
import { PointBalance, PointTransaction } from '../../../../../lib/types';
import { formatDateTime } from '../../../../../lib/utils/helpers';

export default function MemberPointsPage({ params }: { params: Promise<{ memberId: string }> }) {
  const router = useRouter();
  const { memberId } = use(params);
  const [data, setData] = useState<{
    balance: PointBalance | null;
    transactions: PointTransaction[];
  } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, [memberId]);

  async function loadData() {
    try {
      const result = await getMemberPoints(memberId);
      setData(result);
    } catch (error: any) {
      alert(error.message || 'Có lỗi xảy ra');
      router.push('/admin/points');
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
      </div>
    );
  }

  if (!data) {
    return null;
  }

  const { balance, transactions } = data;

  return (
    <div className="max-w-5xl mx-auto">
      <div className="mb-8">
        <Link href="/admin/points" className="text-purple-600 hover:text-purple-700 mb-4 inline-block">
          ← Quay lại
        </Link>
        <h1 className="text-3xl font-bold text-gray-900">Lịch sử điểm thành viên</h1>
      </div>

      {/* Balance Card */}
      {balance ? (
        <div className="bg-gradient-to-br from-purple-500 to-indigo-600 text-white rounded-xl shadow-md p-8 mb-8">
          <h2 className="text-2xl font-semibold mb-6">Tổng quan điểm</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <div className="text-sm opacity-90 mb-2">Tổng điểm tích</div>
              <div className="text-3xl font-bold">{balance.totalEarned.toLocaleString('vi-VN')}</div>
            </div>
            <div>
              <div className="text-sm opacity-90 mb-2">Tổng điểm đã dùng</div>
              <div className="text-3xl font-bold">{balance.totalRedeemed.toLocaleString('vi-VN')}</div>
            </div>
            <div className="border-l border-white/20 pl-6">
              <div className="text-sm opacity-90 mb-2">Số dư hiện tại</div>
              <div className="text-4xl font-bold">{balance.balance.toLocaleString('vi-VN')}</div>
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-gray-50 rounded-xl shadow-md p-8 mb-8 text-center">
          <p className="text-gray-500">Chưa có dữ liệu điểm</p>
        </div>
      )}

      {/* Transactions History */}
      <div className="bg-white rounded-xl shadow-md overflow-hidden">
        <div className="px-6 py-4 bg-gray-50 border-b">
          <h3 className="text-lg font-semibold text-gray-900">Lịch sử giao dịch</h3>
        </div>

        {transactions.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-500">Chưa có giao dịch nào</p>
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
    </div>
  );
}

