'use client';

/**
 * Staff Activity Page - View audit logs for current staff member
 */

import { useEffect, useState } from 'react';
import { useAuth } from '../../../../lib/auth-context';
import { getStaffAuditLogs } from '../../../../lib/api/staff';
import { AuditLog } from '../../../../lib/types';
import { formatDateTime } from '../../../../lib/utils/helpers';

export default function StaffActivityPage() {
  const { user } = useAuth();
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      loadLogs();
    }
  }, [user]);

  async function loadLogs() {
    if (!user) return;

    setLoading(true);
    try {
      const data = await getStaffAuditLogs(user.id);
      setLogs(data);
    } catch (error) {
      console.error('Error loading activity logs:', error);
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
    <div className="max-w-5xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Hoạt động của tôi</h1>
        <p className="text-gray-600 mt-2">Lịch sử hoạt động và thao tác của bạn</p>
      </div>

      <div className="bg-white rounded-xl shadow-md overflow-hidden">
        {logs.length === 0 ? (
          <div className="text-center py-12">
            <div className="text-6xl mb-4">📋</div>
            <p className="text-gray-500">Chưa có hoạt động nào được ghi nhận</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {logs.map((log) => (
              <div key={log.id} className="p-6 hover:bg-gray-50 transition">
                <div className="flex items-start space-x-4">
                  <div className="flex-shrink-0 w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                    <span className="text-lg">{getActionIcon(log.action)}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="text-sm font-semibold text-gray-900">{getActionLabel(log.action)}</p>
                        <p className="text-sm text-gray-600 mt-1">{log.description}</p>
                        <div className="flex items-center space-x-4 mt-2 text-xs text-gray-500">
                          <span>Loại: {log.entityType}</span>
                          <span>ID: {log.entityId.slice(0, 8)}</span>
                        </div>
                      </div>
                      <span className="text-xs text-gray-400 whitespace-nowrap ml-4">
                        {formatDateTime(log.createdAt)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function getActionIcon(action: string): string {
  const icons: Record<string, string> = {
    CREATE_CUSTOMER_MEMBER: '➕',
    UPDATE_MEMBER: '✏️',
    APPROVE_MEMBER: '✅',
    REJECT_MEMBER: '❌',
    SUSPEND_MEMBER: '⏸️',
    ISSUE_CARD: '💳',
    UPGRADE_CARD: '⬆️',
    RENEW_CARD: '🔄',
    SUSPEND_CARD: '⏸️',
    CANCEL_CARD: '🚫',
    EARN_POINTS: '➕',
    REDEEM_POINTS: '➖',
  };
  return icons[action] || '📝';
}

function getActionLabel(action: string): string {
  const labels: Record<string, string> = {
    CREATE_CUSTOMER_MEMBER: 'Tạo khách hàng & thành viên',
    UPDATE_MEMBER: 'Cập nhật thành viên',
    APPROVE_MEMBER: 'Phê duyệt thành viên',
    REJECT_MEMBER: 'Từ chối thành viên',
    SUSPEND_MEMBER: 'Tạm khóa thành viên',
    ISSUE_CARD: 'Phát hành thẻ',
    UPGRADE_CARD: 'Nâng cấp thẻ',
    RENEW_CARD: 'Gia hạn thẻ',
    SUSPEND_CARD: 'Tạm khóa thẻ',
    CANCEL_CARD: 'Hủy thẻ',
    EARN_POINTS: 'Tích điểm',
    REDEEM_POINTS: 'Sử dụng điểm',
  };
  return labels[action] || action;
}

