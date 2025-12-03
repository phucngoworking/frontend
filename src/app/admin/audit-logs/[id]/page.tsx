'use client';

/**
 * Audit Log Detail Page
 */

import { use, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { getAuditLog } from '../../../../../lib/api/admin';
import { AuditLog } from '../../../../../lib/types';
import { formatDateTime } from '../../../../../lib/utils/helpers';

export default function AuditLogDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const router = useRouter();
  const { id } = use(params);
  const [log, setLog] = useState<AuditLog | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, [id]);

  async function loadData() {
    try {
      const result = await getAuditLog(id);
      if (!result) {
        throw new Error('Không tìm thấy log');
      }
      setLog(result);
    } catch (error: any) {
      alert(error.message || 'Có lỗi xảy ra');
      router.push('/admin/audit-logs');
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

  if (!log) {
    return null;
  }

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-8">
        <Link
          href="/admin/audit-logs"
          className="text-purple-600 hover:text-purple-700 mb-4 inline-block"
        >
          ← Quay lại danh sách
        </Link>
        <h1 className="text-3xl font-bold text-gray-900">Chi tiết Audit Log</h1>
      </div>

      <div className="space-y-6">
        {/* Basic Info */}
        <div className="bg-white rounded-xl shadow-md p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Thông tin cơ bản</h2>
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm text-gray-600">Log ID:</label>
                <div className="text-base font-mono text-gray-900">{log.id}</div>
              </div>
              <div>
                <label className="text-sm text-gray-600">Thời gian:</label>
                <div className="text-base text-gray-900">{formatDateTime(log.createdAt)}</div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm text-gray-600">Người thực hiện:</label>
                <div className="text-base font-mono text-gray-900">{log.actorUserId}</div>
              </div>
              <div>
                <label className="text-sm text-gray-600">Vai trò:</label>
                <div>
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
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm text-gray-600">Hành động:</label>
                <div>
                  <span className="px-2 py-1 text-xs font-medium bg-gray-100 text-gray-800 rounded">
                    {log.action}
                  </span>
                </div>
              </div>
              <div>
                <label className="text-sm text-gray-600">Chi nhánh:</label>
                <div className="text-base text-gray-900">{log.branchId || '-'}</div>
              </div>
            </div>
          </div>
        </div>

        {/* Entity Info */}
        <div className="bg-white rounded-xl shadow-md p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Đối tượng tác động</h2>
          <div className="space-y-3">
            <div>
              <label className="text-sm text-gray-600">Entity Type:</label>
              <div className="text-base font-medium text-gray-900">{log.entityType}</div>
            </div>
            <div>
              <label className="text-sm text-gray-600">Entity ID:</label>
              <div className="text-base font-mono text-gray-900">{log.entityId}</div>
            </div>
          </div>
        </div>

        {/* Description */}
        <div className="bg-white rounded-xl shadow-md p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Mô tả</h2>
          <p className="text-gray-900">{log.description}</p>
        </div>

        {/* Changes */}
        {log.changes && (
          <div className="bg-white rounded-xl shadow-md p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Thay đổi</h2>
            <div className="bg-gray-50 rounded-lg p-4 overflow-x-auto">
              <pre className="text-sm text-gray-900 whitespace-pre-wrap">
                {JSON.stringify(log.changes, null, 2)}
              </pre>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

