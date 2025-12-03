'use client';

/**
 * Audit Logs Page - System-wide activity logs
 */

import { useState } from 'react';
import useSWR from 'swr';
import Link from 'next/link';
import { listAuditLogs, listUsers, listBranches } from '../../../../lib/api/admin';
import { UserRole } from '../../../../lib/types';
import { formatDateTime } from '../../../../lib/utils/helpers';

export default function AuditLogsPage() {
  const [filterRole, setFilterRole] = useState<UserRole | 'ALL'>('ALL');
  const [filterAction, setFilterAction] = useState<string>('ALL');
  const [filterBranch, setFilterBranch] = useState<string>('ALL');

  const { data: logs, isLoading } = useSWR(
    ['admin-audit-logs', filterRole, filterAction, filterBranch],
    () =>
      listAuditLogs({
        role: filterRole !== 'ALL' ? filterRole : undefined,
        action: filterAction !== 'ALL' ? filterAction : undefined,
        branchId: filterBranch !== 'ALL' ? filterBranch : undefined,
      })
  );

  const { data: branches } = useSWR('admin-branches-audit', listBranches);

  // Extract unique actions for filter
  const uniqueActions = Array.from(new Set(logs?.map((log) => log.action) || [])).sort();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Lịch sử hệ thống</h1>
        <p className="text-gray-600 mt-2">
          Theo dõi tất cả hoạt động và thay đổi trong hệ thống
        </p>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg shadow-md p-4 mb-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Vai trò:</label>
            <select
              value={filterRole}
              onChange={(e) => setFilterRole(e.target.value as any)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
            >
              <option value="ALL">Tất cả</option>
              <option value="ADMIN">ADMIN</option>
              <option value="STAFF">STAFF</option>
              <option value="CUSTOMER">CUSTOMER</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Hành động:</label>
            <select
              value={filterAction}
              onChange={(e) => setFilterAction(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
            >
              <option value="ALL">Tất cả</option>
              {uniqueActions.map((action) => (
                <option key={action} value={action}>
                  {action}
                </option>
              ))}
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

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-white rounded-lg shadow-md p-4">
          <div className="text-sm text-gray-600">Tổng log</div>
          <div className="text-2xl font-bold text-gray-900">{logs?.length || 0}</div>
        </div>
        <div className="bg-purple-50 rounded-lg shadow-md p-4">
          <div className="text-sm text-purple-600">ADMIN</div>
          <div className="text-2xl font-bold text-purple-700">
            {logs?.filter((l) => l.actorRole === 'ADMIN').length || 0}
          </div>
        </div>
        <div className="bg-blue-50 rounded-lg shadow-md p-4">
          <div className="text-sm text-blue-600">STAFF</div>
          <div className="text-2xl font-bold text-blue-700">
            {logs?.filter((l) => l.actorRole === 'STAFF').length || 0}
          </div>
        </div>
        <div className="bg-gray-50 rounded-lg shadow-md p-4">
          <div className="text-sm text-gray-600">CUSTOMER</div>
          <div className="text-2xl font-bold text-gray-700">
            {logs?.filter((l) => l.actorRole === 'CUSTOMER').length || 0}
          </div>
        </div>
      </div>

      {/* Logs Table */}
      <div className="bg-white rounded-xl shadow-md overflow-hidden">
        {!logs || logs.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-500">Không tìm thấy log nào</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Thời gian
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Người thực hiện
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Hành động
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Mô tả
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Entity
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Chi tiết
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {formatDateTime(log.createdAt)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">
                        {log.actorUserId.slice(0, 8)}...
                      </div>
                      <span
                        className={`px-2 py-1 text-xs font-medium rounded-full ${
                          log.actorRole === 'ADMIN'
                            ? 'bg-purple-100 text-purple-800'
                            : log.actorRole === 'STAFF'
                            ? 'bg-blue-100 text-blue-800'
                            : 'bg-gray-100 text-gray-800'
                        }`}
                      >
                        {log.actorRole}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="px-2 py-1 text-xs font-medium bg-gray-100 text-gray-800 rounded">
                        {log.action}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-gray-900 max-w-md truncate">
                        {log.description}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-xs text-gray-500">{log.entityType}</div>
                      <div className="text-xs font-mono text-gray-400">
                        {log.entityId.slice(0, 8)}...
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <Link
                        href={`/admin/audit-logs/${log.id}`}
                        className="text-purple-600 hover:text-purple-900"
                      >
                        Xem
                      </Link>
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

