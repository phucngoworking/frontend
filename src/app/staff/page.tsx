'use client';

/**
 * Staff Dashboard - Overview with branch statistics
 */

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '../../../lib/auth-context';
import { getBranchStats, getBranchById } from '../../../lib/api/staff';
import { Branch } from '../../../lib/types';

interface Stats {
  totalActiveMembers: number;
  totalActiveCards: number;
  totalPointsEarnedThisMonth: number;
  totalPointsRedeemedThisMonth: number;
  pendingApprovals: number;
}

export default function StaffDashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState<Stats | null>(null);
  const [branch, setBranch] = useState<Branch | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user && user.branchId) {
      loadData();
    }
  }, [user]);

  async function loadData() {
    if (!user?.branchId) return;

    try {
      const [statsData, branchData] = await Promise.all([
        getBranchStats(user.branchId),
        getBranchById(user.branchId),
      ]);

      setStats(statsData);
      setBranch(branchData);
    } catch (error) {
      console.error('Error loading dashboard data:', error);
    } finally {
      setLoading(false);
    }
  }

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
        <h1 className="text-3xl font-bold text-gray-900">Tổng quan</h1>
        {branch && (
          <p className="text-gray-600 mt-2">Chi nhánh: {branch.name}</p>
        )}
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
        {/* Active Members */}
        <div className="bg-white rounded-xl shadow-md p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-medium text-gray-600">Thành viên đang hoạt động</h3>
            <span className="text-2xl">👥</span>
          </div>
          <p className="text-3xl font-bold text-gray-900">{stats?.totalActiveMembers || 0}</p>
        </div>

        {/* Active Cards */}
        <div className="bg-white rounded-xl shadow-md p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-medium text-gray-600">Thẻ đang hoạt động</h3>
            <span className="text-2xl">💳</span>
          </div>
          <p className="text-3xl font-bold text-gray-900">{stats?.totalActiveCards || 0}</p>
        </div>

        {/* Pending Approvals */}
        <div className="bg-white rounded-xl shadow-md p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-medium text-gray-600">Chờ phê duyệt</h3>
            <span className="text-2xl">⏳</span>
          </div>
          <p className="text-3xl font-bold text-orange-600">{stats?.pendingApprovals || 0}</p>
          {(stats?.pendingApprovals || 0) > 0 && (
            <Link
              href="/staff/members/approvals"
              className="text-sm text-blue-600 hover:text-blue-700 mt-2 inline-block"
            >
              Xem danh sách →
            </Link>
          )}
        </div>

        {/* Points Earned This Month */}
        <div className="bg-gradient-to-br from-green-500 to-emerald-600 text-white rounded-xl shadow-md p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-medium">Điểm tích tháng này</h3>
            <span className="text-2xl">📈</span>
          </div>
          <p className="text-3xl font-bold">
            {(stats?.totalPointsEarnedThisMonth || 0).toLocaleString('vi-VN')}
          </p>
        </div>

        {/* Points Redeemed This Month */}
        <div className="bg-gradient-to-br from-orange-500 to-red-600 text-white rounded-xl shadow-md p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-medium">Điểm đã dùng tháng này</h3>
            <span className="text-2xl">📉</span>
          </div>
          <p className="text-3xl font-bold">
            {(stats?.totalPointsRedeemedThisMonth || 0).toLocaleString('vi-VN')}
          </p>
        </div>

        {/* Net Points This Month */}
        <div className="bg-gradient-to-br from-blue-500 to-indigo-600 text-white rounded-xl shadow-md p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-medium">Tăng trưởng điểm tháng này</h3>
            <span className="text-2xl">💰</span>
          </div>
          <p className="text-3xl font-bold">
            {((stats?.totalPointsEarnedThisMonth || 0) - (stats?.totalPointsRedeemedThisMonth || 0)).toLocaleString('vi-VN')}
          </p>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="bg-white rounded-xl shadow-md p-6">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Thao tác nhanh</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Link
            href="/staff/customers"
            className="flex items-center space-x-3 p-4 border-2 border-gray-200 rounded-lg hover:border-blue-500 hover:bg-blue-50 transition"
          >
            <span className="text-2xl">🔍</span>
            <span className="font-medium text-gray-900">Tìm khách hàng</span>
          </Link>

          <Link
            href="/staff/customers?action=create"
            className="flex items-center space-x-3 p-4 border-2 border-gray-200 rounded-lg hover:border-blue-500 hover:bg-blue-50 transition"
          >
            <span className="text-2xl">➕</span>
            <span className="font-medium text-gray-900">Tạo khách hàng mới</span>
          </Link>

          <Link
            href="/staff/points"
            className="flex items-center space-x-3 p-4 border-2 border-gray-200 rounded-lg hover:border-blue-500 hover:bg-blue-50 transition"
          >
            <span className="text-2xl">🎁</span>
            <span className="font-medium text-gray-900">Tích/Dùng điểm</span>
          </Link>

          <Link
            href="/staff/cards"
            className="flex items-center space-x-3 p-4 border-2 border-gray-200 rounded-lg hover:border-blue-500 hover:bg-blue-50 transition"
          >
            <span className="text-2xl">💳</span>
            <span className="font-medium text-gray-900">Quản lý thẻ</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
