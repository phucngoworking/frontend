'use client';

/**
 * Admin Dashboard - System-wide overview with comprehensive metrics
 */

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { getSystemStats } from '../../../lib/api/admin';
import { formatCurrency, getStatusText } from '../../../lib/utils/helpers';

interface SystemStats {
  totalUsers: { total: number; byRole: Record<string, number> };
  totalMembers: { total: number; byStatus: Record<string, number> };
  totalCards: { total: number; byStatus: Record<string, number> };
  pointsThisMonth: { earned: number; redeemed: number; net: number };
  cardFeeRevenue: { total: number; byType: Record<string, number> };
  topBranches: Array<{
    branch: { id: string; name: string; code: string };
    activeMembers: number;
    activeCards: number;
    pointsEarned: number;
    feeRevenue: number;
  }>;
}

export default function AdminDashboard() {
  const [stats, setStats] = useState<SystemStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStats();
  }, []);

  async function loadStats() {
    try {
      const data = await getSystemStats();
      setStats(data);
    } catch (error) {
      console.error('Error loading stats:', error);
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

  if (!stats) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500">Không thể tải dữ liệu thống kê</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Tổng quan hệ thống</h1>
        <p className="text-gray-600 mt-2">Thống kê toàn hệ thống E-Loyalty Card</p>
      </div>

      {/* Top Level Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {/* Total Users */}
        <div className="bg-white rounded-xl shadow-md p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-medium text-gray-600">Tổng người dùng</h3>
            <span className="text-2xl">👥</span>
          </div>
          <p className="text-3xl font-bold text-gray-900">{stats.totalUsers.total}</p>
          <div className="mt-3 text-xs space-y-1">
            <div className="flex justify-between">
              <span className="text-gray-500">ADMIN:</span>
              <span className="font-medium">{stats.totalUsers.byRole.ADMIN || 0}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">STAFF:</span>
              <span className="font-medium">{stats.totalUsers.byRole.STAFF || 0}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">CUSTOMER:</span>
              <span className="font-medium">{stats.totalUsers.byRole.CUSTOMER || 0}</span>
            </div>
          </div>
        </div>

        {/* Total Members */}
        <div className="bg-white rounded-xl shadow-md p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-medium text-gray-600">Tổng thành viên</h3>
            <span className="text-2xl">👤</span>
          </div>
          <p className="text-3xl font-bold text-gray-900">{stats.totalMembers.total}</p>
          <div className="mt-3 text-xs space-y-1">
            <div className="flex justify-between">
              <span className="text-gray-500">Hoạt động:</span>
              <span className="font-medium text-green-600">{stats.totalMembers.byStatus.ACTIVE || 0}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Chờ duyệt:</span>
              <span className="font-medium text-yellow-600">{stats.totalMembers.byStatus.PENDING || 0}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Tạm khóa:</span>
              <span className="font-medium text-red-600">{stats.totalMembers.byStatus.SUSPENDED || 0}</span>
            </div>
          </div>
        </div>

        {/* Total Cards */}
        <div className="bg-white rounded-xl shadow-md p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-medium text-gray-600">Tổng thẻ</h3>
            <span className="text-2xl">💳</span>
          </div>
          <p className="text-3xl font-bold text-gray-900">{stats.totalCards.total}</p>
          <div className="mt-3 text-xs space-y-1">
            <div className="flex justify-between">
              <span className="text-gray-500">Hoạt động:</span>
              <span className="font-medium text-green-600">{stats.totalCards.byStatus.ACTIVE || 0}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Chờ duyệt:</span>
              <span className="font-medium text-yellow-600">{stats.totalCards.byStatus.PENDING_APPROVAL || 0}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Tạm khóa:</span>
              <span className="font-medium text-red-600">{stats.totalCards.byStatus.SUSPENDED || 0}</span>
            </div>
          </div>
        </div>

        {/* Card Fee Revenue */}
        <div className="bg-gradient-to-br from-green-500 to-emerald-600 text-white rounded-xl shadow-md p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-medium">Doanh thu phí thẻ</h3>
            <span className="text-2xl">💵</span>
          </div>
          <p className="text-3xl font-bold">{formatCurrency(stats.cardFeeRevenue.total)}</p>
          <p className="text-xs mt-2 opacity-90">Tất cả thời gian</p>
        </div>
      </div>

      {/* Points Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="bg-gradient-to-br from-blue-500 to-indigo-600 text-white rounded-xl shadow-md p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-medium">Điểm tích tháng này</h3>
            <span className="text-2xl">📈</span>
          </div>
          <p className="text-3xl font-bold">
            {stats.pointsThisMonth.earned.toLocaleString('vi-VN')}
          </p>
        </div>

        <div className="bg-gradient-to-br from-orange-500 to-red-600 text-white rounded-xl shadow-md p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-medium">Điểm đã dùng tháng này</h3>
            <span className="text-2xl">📉</span>
          </div>
          <p className="text-3xl font-bold">
            {stats.pointsThisMonth.redeemed.toLocaleString('vi-VN')}
          </p>
        </div>

        <div className="bg-gradient-to-br from-purple-500 to-pink-600 text-white rounded-xl shadow-md p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-medium">Tăng trưởng điểm tháng này</h3>
            <span className="text-2xl">💰</span>
          </div>
          <p className="text-3xl font-bold">
            {stats.pointsThisMonth.net > 0 ? '+' : ''}
            {stats.pointsThisMonth.net.toLocaleString('vi-VN')}
          </p>
        </div>
      </div>

      {/* Top Branches */}
      <div className="bg-white rounded-xl shadow-md p-6 mb-8">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-semibold text-gray-900">Top chi nhánh</h2>
          <Link
            href="/admin/branches"
            className="text-sm text-purple-600 hover:text-purple-700 font-medium"
          >
            Xem tất cả →
          </Link>
        </div>

        {stats.topBranches.length === 0 ? (
          <p className="text-center text-gray-500 py-8">Chưa có dữ liệu chi nhánh</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead>
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Chi nhánh
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Thành viên
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Thẻ active
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Điểm tháng này
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Doanh thu phí
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {stats.topBranches.map((item, idx) => (
                  <tr key={item.branch.id} className="hover:bg-gray-50">
                    <td className="px-4 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <span className="text-lg mr-2">
                          {idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : '🏢'}
                        </span>
                        <div>
                          <div className="text-sm font-medium text-gray-900">
                            {item.branch.name}
                          </div>
                          <div className="text-xs text-gray-500">{item.branch.code}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-900">
                      {item.activeMembers}
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-900">
                      {item.activeCards}
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-900">
                      {item.pointsEarned.toLocaleString('vi-VN')}
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap text-sm font-medium text-green-600">
                      {formatCurrency(item.feeRevenue)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Quick Actions */}
      <div className="bg-white rounded-xl shadow-md p-6">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Thao tác nhanh</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Link
            href="/admin/branches"
            className="flex items-center space-x-3 p-4 border-2 border-gray-200 rounded-lg hover:border-purple-500 hover:bg-purple-50 transition"
          >
            <span className="text-2xl">🏢</span>
            <span className="font-medium text-gray-900">Quản lý chi nhánh</span>
          </Link>

          <Link
            href="/admin/users"
            className="flex items-center space-x-3 p-4 border-2 border-gray-200 rounded-lg hover:border-purple-500 hover:bg-purple-50 transition"
          >
            <span className="text-2xl">👥</span>
            <span className="font-medium text-gray-900">Quản lý người dùng</span>
          </Link>

          <Link
            href="/admin/card-types"
            className="flex items-center space-x-3 p-4 border-2 border-gray-200 rounded-lg hover:border-purple-500 hover:bg-purple-50 transition"
          >
            <span className="text-2xl">🎴</span>
            <span className="font-medium text-gray-900">Loại thẻ</span>
          </Link>

          <Link
            href="/admin/audit-logs"
            className="flex items-center space-x-3 p-4 border-2 border-gray-200 rounded-lg hover:border-purple-500 hover:bg-purple-50 transition"
          >
            <span className="text-2xl">📜</span>
            <span className="font-medium text-gray-900">Lịch sử hệ thống</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
