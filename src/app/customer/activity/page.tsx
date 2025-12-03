'use client';

/**
 * Customer Activity Page - Simple activity log
 */

import { useEffect, useState } from 'react';
import { useAuth } from '../../../../lib/auth-context';
import { getActivityLogs } from '../../../../lib/api/customer';
import { ActivityLog } from '../../../../lib/types';
import { formatDateTime } from '../../../../lib/utils/helpers';

export default function ActivityPage() {
  const { user } = useAuth();
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      loadData();
    }
  }, [user]);

  async function loadData() {
    if (!user) return;

    try {
      const logsData = await getActivityLogs(user.id);
      setLogs(logsData);
    } catch (error) {
      console.error('Error loading activity logs:', error);
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto">
      <h1 className="text-3xl font-bold text-gray-900 mb-8">Hoạt động gần đây</h1>

      <div className="bg-white rounded-xl shadow-md overflow-hidden">
        {logs.length === 0 ? (
          <div className="text-center py-12 px-6">
            <p className="text-gray-500">Chưa có hoạt động nào được ghi nhận</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {logs.map((log) => (
              <div key={log.id} className="p-6 hover:bg-gray-50 transition">
                <div className="flex items-start space-x-4">
                  <div className="flex-shrink-0 w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
                    <span className="text-lg">📋</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-gray-900">{log.action}</p>
                    <p className="text-sm text-gray-600 mt-1">{log.description}</p>
                    <p className="text-xs text-gray-400 mt-2">{formatDateTime(log.createdAt)}</p>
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

