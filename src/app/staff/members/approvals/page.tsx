'use client';

/**
 * Staff Member Approvals Page - Approve or reject pending member registrations
 */

import { useEffect, useState } from 'react';
import { useAuth } from '../../../../../lib/auth-context';
import { getPendingMembers, approveMember, rejectMember } from '../../../../../lib/api/staff';
import { Member, User } from '../../../../../lib/types';
import { formatDate } from '../../../../../lib/utils/helpers';
import { showSuccess, showError, showWarning } from '../../../../../lib/ui/toast';
import { ConfirmModal } from '../../../../../lib/ui/confirm-modal';

interface PendingMember extends Member {
  user: User;
}

export default function MemberApprovalsPage() {
  const { user } = useAuth();
  const [pendingMembers, setPendingMembers] = useState<PendingMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState<string | null>(null);
  const [selectedMember, setSelectedMember] = useState<PendingMember | null>(null);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [showConfirmApprove, setShowConfirmApprove] = useState(false);
  const [memberToApprove, setMemberToApprove] = useState<PendingMember | null>(null);

  useEffect(() => {
    loadPendingMembers();
  }, []);

  async function loadPendingMembers() {
    setLoading(true);
    try {
      const members = await getPendingMembers();
      setPendingMembers(members);
    } catch (error) {
      console.error('Error loading pending members:', error);
    } finally {
      setLoading(false);
    }
  }

  function requestApprove(member: PendingMember) {
    setMemberToApprove(member);
    setShowConfirmApprove(true);
  }

  async function handleApprove() {
    if (!user?.branchId || !memberToApprove) return;

    setProcessing(memberToApprove.id);
    try {
      await approveMember(memberToApprove.id, user.id, user.branchId);
      showSuccess('Phê duyệt thành công!');
      await loadPendingMembers();
    } catch (error: any) {
      showError(error.message || 'Lỗi khi phê duyệt');
    } finally {
      setProcessing(null);
      setMemberToApprove(null);
    }
  }

  function openRejectModal(member: PendingMember) {
    setSelectedMember(member);
    setShowRejectModal(true);
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Duyệt hồ sơ thành viên</h1>
        <p className="text-gray-600 mt-2">
          Có <span className="font-semibold text-orange-600">{pendingMembers.length}</span> hồ sơ đang chờ phê duyệt
        </p>
      </div>

      {pendingMembers.length === 0 ? (
        <div className="bg-white rounded-xl shadow-md p-12 text-center">
          <p className="text-gray-600">Không có hồ sơ nào đang chờ phê duyệt</p>
        </div>
      ) : (
        <div className="space-y-4">
          {pendingMembers.map((member) => (
            <div key={member.id} className="bg-white rounded-xl shadow-md p-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Member Info */}
                <div className="md:col-span-2">
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900">{member.user.fullName}</h3>
                      <p className="text-sm text-gray-500">Đăng ký: {formatDate(member.createdAt)}</p>
                    </div>
                    <span className="px-3 py-1 bg-yellow-100 text-yellow-700 text-sm font-medium rounded-full">
                      Chờ duyệt
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="text-gray-600 mb-1">Thông tin liên hệ</p>
                      <p className="font-medium">📧 {member.user.email}</p>
                      <p className="font-medium">📞 {member.user.phone}</p>
                    </div>
                    <div>
                      <p className="text-gray-600 mb-1">Thông tin cá nhân</p>
                      {member.dateOfBirth && (
                        <p className="font-medium">🎂 {formatDate(member.dateOfBirth)}</p>
                      )}
                      {member.gender && (
                        <p className="font-medium">
                          👤 {member.gender === 'male' ? 'Nam' : member.gender === 'female' ? 'Nữ' : 'Khác'}
                        </p>
                      )}
                    </div>
                  </div>

                  {(member.addressLine || member.ward || member.cityProvince) && (
                    <div className="mt-4 text-sm">
                      <p className="text-gray-600 mb-1">Địa chỉ</p>
                      <p className="font-medium">
                        📍 {[member.addressLine, member.ward, member.cityProvince].filter(Boolean).join(', ')}
                      </p>
                    </div>
                  )}
                </div>

                {/* Actions */}
                <div className="flex flex-col justify-center space-y-3">
                  <button
                    onClick={() => requestApprove(member)}
                    disabled={processing === member.id}
                    className="w-full px-6 py-3 bg-green-600 hover:bg-green-700 text-white font-semibold rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {processing === member.id ? 'Đang xử lý...' : '✅ Phê duyệt'}
                  </button>
                  <button
                    onClick={() => openRejectModal(member)}
                    disabled={processing === member.id}
                    className="w-full px-6 py-3 bg-red-600 hover:bg-red-700 text-white font-semibold rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    ❌ Từ chối
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Confirm Approve Modal */}
      <ConfirmModal
        isOpen={showConfirmApprove}
        title="Xác nhận phê duyệt"
        message={`Bạn có chắc chắn muốn phê duyệt thành viên: ${memberToApprove?.user.fullName}?`}
        confirmText="Phê duyệt"
        cancelText="Hủy"
        onConfirm={handleApprove}
        onCancel={() => {
          setShowConfirmApprove(false);
          setMemberToApprove(null);
        }}
        variant="info"
      />

      {/* Reject Modal */}
      {showRejectModal && selectedMember && (
        <RejectModal
          member={selectedMember}
          user={user}
          onClose={() => {
            setShowRejectModal(false);
            setSelectedMember(null);
          }}
          onSuccess={async () => {
            setShowRejectModal(false);
            setSelectedMember(null);
            await loadPendingMembers();
          }}
        />
      )}
    </div>
  );
}

// Reject Modal Component
function RejectModal({ member, user, onClose, onSuccess }: any) {
  const [reason, setReason] = useState('');
  const [rejecting, setRejecting] = useState(false);

  // Lock body scroll when modal is open
  useEffect(() => {
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, []);

  async function handleReject() {
    if (!reason.trim()) {
      showWarning('Vui lòng nhập lý do từ chối');
      return;
    }

    if (!user?.branchId) return;

    setRejecting(true);
    try {
      await rejectMember(member.id, reason, user.id, user.branchId);
      showSuccess('Từ chối thành công!');
      onSuccess();
    } catch (error: any) {
      showError(error.message || 'Lỗi khi từ chối');
    } finally {
      setRejecting(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl max-w-md w-full p-6">
        <h2 className="text-xl font-bold mb-4">Từ chối hồ sơ thành viên</h2>
        <p className="text-gray-700 mb-4">
          Bạn đang từ chối hồ sơ của: <span className="font-semibold">{member.user.fullName}</span>
        </p>
        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Lý do từ chối *
          </label>
          <textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            rows={4}
            placeholder="Nhập lý do từ chối..."
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 outline-none"
          />
        </div>
        <div className="flex justify-end space-x-4">
          <button
            onClick={onClose}
            disabled={rejecting}
            className="px-6 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition"
          >
            Hủy
          </button>
          <button
            onClick={handleReject}
            disabled={rejecting || !reason.trim()}
            className="px-6 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition disabled:opacity-50"
          >
            {rejecting ? 'Đang xử lý...' : 'Xác nhận từ chối'}
          </button>
        </div>
      </div>
    </div>
  );
}

