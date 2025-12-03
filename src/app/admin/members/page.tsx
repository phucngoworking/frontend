'use client';

/**
 * Members Management Page - ADMIN oversight
 */

import { useState } from 'react';
import useSWR from 'swr';
import Link from 'next/link';
import { useAuth } from '../../../../lib/auth-context';
import { listMembers, approveMember, rejectMember, suspendMember, reactivateMember } from '../../../../lib/api/admin';
import { MemberStatus } from '../../../../lib/types';
import { formatDate, getStatusColor, getStatusText } from '../../../../lib/utils/helpers';

export default function MembersPage() {
  const { user } = useAuth();
  const [filterStatus, setFilterStatus] = useState<MemberStatus | 'ALL'>('ALL');
  
  const { data: members, mutate, isLoading } = useSWR(
    ['admin-members', filterStatus],
    () => listMembers(filterStatus !== 'ALL' ? { status: filterStatus } : undefined)
  );

  const handleApprove = async (memberId: string) => {
    if (!user) return;
    if (!confirm('Phê duyệt thành viên này?')) return;

    try {
      await approveMember(memberId, user.id);
      mutate();
    } catch (error: any) {
      alert(error.message || 'Có lỗi xảy ra');
    }
  };

  const handleReject = async (memberId: string) => {
    if (!user) return;
    const reason = prompt('Lý do từ chối:');
    if (!reason) return;

    try {
      await rejectMember(memberId, reason, user.id);
      mutate();
    } catch (error: any) {
      alert(error.message || 'Có lỗi xảy ra');
    }
  };

  const handleSuspend = async (memberId: string) => {
    if (!user) return;
    const reason = prompt('Lý do tạm khóa:');
    if (!reason) return;

    try {
      await suspendMember(memberId, reason, user.id);
      mutate();
    } catch (error: any) {
      alert(error.message || 'Có lỗi xảy ra');
    }
  };

  const handleReactivate = async (memberId: string) => {
    if (!user) return;
    if (!confirm('Kích hoạt lại thành viên này?')) return;

    try {
      await reactivateMember(memberId, user.id);
      mutate();
    } catch (error: any) {
      alert(error.message || 'Có lỗi xảy ra');
    }
  };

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
        <h1 className="text-3xl font-bold text-gray-900">Quản lý thành viên</h1>
        <p className="text-gray-600 mt-2">Giám sát và can thiệp tất cả thành viên trong hệ thống</p>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg shadow-md p-4 mb-6">
        <div className="flex items-center space-x-4">
          <label className="text-sm font-medium text-gray-700">Trạng thái:</label>
          <div className="flex flex-wrap gap-2">
            {['ALL', 'PENDING', 'ACTIVE', 'SUSPENDED', 'REJECTED'].map((status) => (
              <button
                key={status}
                onClick={() => setFilterStatus(status as any)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
                  filterStatus === status
                    ? 'bg-purple-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {status === 'ALL' ? 'Tất cả' : getStatusText(status)}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-white rounded-lg shadow-md p-4">
          <div className="text-sm text-gray-600">Tất cả</div>
          <div className="text-2xl font-bold text-gray-900">{members?.length || 0}</div>
        </div>
        <div className="bg-green-50 rounded-lg shadow-md p-4">
          <div className="text-sm text-green-600">Hoạt động</div>
          <div className="text-2xl font-bold text-green-700">
            {members?.filter(m => m.status === 'ACTIVE').length || 0}
          </div>
        </div>
        <div className="bg-yellow-50 rounded-lg shadow-md p-4">
          <div className="text-sm text-yellow-600">Chờ duyệt</div>
          <div className="text-2xl font-bold text-yellow-700">
            {members?.filter(m => m.status === 'PENDING').length || 0}
          </div>
        </div>
        <div className="bg-red-50 rounded-lg shadow-md p-4">
          <div className="text-sm text-red-600">Tạm khóa</div>
          <div className="text-2xl font-bold text-red-700">
            {members?.filter(m => m.status === 'SUSPENDED').length || 0}
          </div>
        </div>
      </div>

      {/* Members Table */}
      <div className="bg-white rounded-xl shadow-md overflow-hidden">
        {!members || members.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-500">Không tìm thấy thành viên nào</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Thành viên
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Thông tin cá nhân
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Trạng thái
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Ngày tạo
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Thao tác
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {members.map((member) => (
                  <tr key={member.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div>
                          <div className="text-sm font-medium text-gray-900">{member.user.fullName}</div>
                          <div className="text-xs text-gray-500">{member.user.email}</div>
                          <div className="text-xs text-gray-500">{member.user.phone}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-gray-900">
                        {member.gender && <div>Giới tính: {member.gender}</div>}
                        {member.dateOfBirth && <div>NS: {formatDate(member.dateOfBirth)}</div>}
                        {member.cityProvince && <div>{member.cityProvince}</div>}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span
                        className={`px-2 py-1 text-xs font-medium rounded-full ${
                          member.status === 'ACTIVE'
                            ? 'bg-green-100 text-green-800'
                            : member.status === 'PENDING'
                            ? 'bg-yellow-100 text-yellow-800'
                            : member.status === 'SUSPENDED'
                            ? 'bg-red-100 text-red-800'
                            : 'bg-gray-100 text-gray-800'
                        }`}
                      >
                        {getStatusText(member.status)}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {formatDate(member.createdAt)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium space-x-2">
                      <Link
                        href={`/admin/members/${member.id}`}
                        className="text-purple-600 hover:text-purple-900"
                      >
                        Chi tiết
                      </Link>
                      {member.status === 'PENDING' && (
                        <>
                          <button
                            onClick={() => handleApprove(member.id)}
                            className="text-green-600 hover:text-green-900"
                          >
                            Duyệt
                          </button>
                          <button
                            onClick={() => handleReject(member.id)}
                            className="text-red-600 hover:text-red-900"
                          >
                            Từ chối
                          </button>
                        </>
                      )}
                      {member.status === 'ACTIVE' && (
                        <button
                          onClick={() => handleSuspend(member.id)}
                          className="text-orange-600 hover:text-orange-900"
                        >
                          Tạm khóa
                        </button>
                      )}
                      {member.status === 'SUSPENDED' && (
                        <button
                          onClick={() => handleReactivate(member.id)}
                          className="text-green-600 hover:text-green-900"
                        >
                          Kích hoạt
                        </button>
                      )}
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

