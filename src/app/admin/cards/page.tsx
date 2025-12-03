'use client';

/**
 * Cards Management Page - ADMIN oversight
 */

import { useState } from 'react';
import useSWR from 'swr';
import Link from 'next/link';
import { useAuth } from '../../../../lib/auth-context';
import { listCards, listCardTypes, listBranches, updateCardStatus } from '../../../../lib/api/admin';
import { CardStatus } from '../../../../lib/types';
import { formatDate, getStatusText } from '../../../../lib/utils/helpers';
import { showSuccess, showError } from '../../../../lib/ui/toast';
import { ConfirmModal } from '../../../../lib/ui/confirm-modal';

export default function CardsPage() {
  const { user } = useAuth();
  const [filterStatus, setFilterStatus] = useState<CardStatus | 'ALL'>('ALL');
  const [filterCardType, setFilterCardType] = useState<string>('ALL');
  const [filterBranch, setFilterBranch] = useState<string>('ALL');
  const [showConfirmStatus, setShowConfirmStatus] = useState(false);
  const [pendingStatusChange, setPendingStatusChange] = useState<{cardId: string; newStatus: CardStatus} | null>(null);

  const { data: cards, mutate, isLoading } = useSWR(
    ['admin-cards', filterStatus, filterCardType, filterBranch],
    () =>
      listCards({
        status: filterStatus !== 'ALL' ? filterStatus : undefined,
        cardTypeId: filterCardType !== 'ALL' ? filterCardType : undefined,
        branchId: filterBranch !== 'ALL' ? filterBranch : undefined,
      })
  );

  const { data: cardTypes } = useSWR('admin-card-types-filter', listCardTypes);
  const { data: branches } = useSWR('admin-branches-filter', listBranches);

  const requestStatusChange = (cardId: string, newStatus: CardStatus) => {
    setPendingStatusChange({ cardId, newStatus });
    setShowConfirmStatus(true);
  };

  const handleStatusChange = async () => {
    if (!user || !pendingStatusChange) return;

    try {
      await updateCardStatus(pendingStatusChange.cardId, pendingStatusChange.newStatus, user.id);
      mutate();
      showSuccess(`Đã chuyển trạng thái sang ${getStatusText(pendingStatusChange.newStatus)}`);
    } catch (error: any) {
      showError(error.message || 'Có lỗi xảy ra');
    } finally {
      setPendingStatusChange(null);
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
        <h1 className="text-3xl font-bold text-gray-900">Quản lý thẻ thành viên</h1>
        <p className="text-gray-600 mt-2">Giám sát và can thiệp tất cả thẻ trong hệ thống</p>
        <div className="mt-3 p-3 bg-purple-50 border border-purple-200 rounded-lg">
          <p className="text-sm text-purple-800">
            <strong>⚠️ Lưu ý:</strong> Phê duyệt thẻ là trách nhiệm của <strong>nhân viên chi nhánh</strong>. 
            Các thao tác ở đây chỉ dùng trong trường hợp cần <strong>can thiệp đặc biệt</strong> hoặc xử lý lỗi.
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg shadow-md p-4 mb-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Trạng thái:</label>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value as any)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
            >
              <option value="ALL">Tất cả</option>
              <option value="PENDING_APPROVAL">Chờ phê duyệt</option>
              <option value="ACTIVE">Hoạt động</option>
              <option value="SUSPENDED">Tạm khóa</option>
              <option value="EXPIRED">Hết hạn</option>
              <option value="CANCELLED">Đã hủy</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Loại thẻ:</label>
            <select
              value={filterCardType}
              onChange={(e) => setFilterCardType(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
            >
              <option value="ALL">Tất cả</option>
              {cardTypes?.map((type) => (
                <option key={type.id} value={type.id}>
                  {type.name}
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
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
        <div className="bg-white rounded-lg shadow-md p-4">
          <div className="text-sm text-gray-600">Tất cả</div>
          <div className="text-2xl font-bold text-gray-900">{cards?.length || 0}</div>
        </div>
        <div className="bg-green-50 rounded-lg shadow-md p-4">
          <div className="text-sm text-green-600">Hoạt động</div>
          <div className="text-2xl font-bold text-green-700">
            {cards?.filter((c) => c.status === 'ACTIVE').length || 0}
          </div>
        </div>
        <div className="bg-yellow-50 rounded-lg shadow-md p-4">
          <div className="text-sm text-yellow-600">Chờ duyệt</div>
          <div className="text-2xl font-bold text-yellow-700">
            {cards?.filter((c) => c.status === 'PENDING_APPROVAL').length || 0}
          </div>
        </div>
        <div className="bg-red-50 rounded-lg shadow-md p-4">
          <div className="text-sm text-red-600">Tạm khóa</div>
          <div className="text-2xl font-bold text-red-700">
            {cards?.filter((c) => c.status === 'SUSPENDED').length || 0}
          </div>
        </div>
        <div className="bg-gray-50 rounded-lg shadow-md p-4">
          <div className="text-sm text-gray-600">Đã hủy</div>
          <div className="text-2xl font-bold text-gray-700">
            {cards?.filter((c) => c.status === 'CANCELLED').length || 0}
          </div>
        </div>
      </div>

      {/* Cards Table */}
      <div className="bg-white rounded-xl shadow-md overflow-hidden">
        {!cards || cards.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-500">Không tìm thấy thẻ nào</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Thẻ
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Loại thẻ
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Trạng thái
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Chi nhánh
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Ngày phát hành
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Thao tác
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {cards.map((card) => {
                  const branch = branches?.find((b) => b.id === card.issuedBranchId);
                  return (
                    <tr key={card.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900">{card.alias}</div>
                        {card.cardNumber && (
                          <div className="text-xs text-gray-500">{card.cardNumber}</div>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="px-2 py-1 text-xs font-medium bg-purple-100 text-purple-800 rounded-full">
                          {card.cardType?.name || 'N/A'}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span
                          className={`px-2 py-1 text-xs font-medium rounded-full ${
                            card.status === 'ACTIVE'
                              ? 'bg-green-100 text-green-800'
                              : card.status === 'PENDING_APPROVAL'
                              ? 'bg-yellow-100 text-yellow-800'
                              : 'bg-red-100 text-red-800'
                          }`}
                        >
                          {getStatusText(card.status)}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {branch ? branch.name : '-'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {card.issuedAt ? formatDate(card.issuedAt) : '-'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        <Link
                          href={`/admin/cards/${card.id}`}
                          className="text-purple-600 hover:text-purple-900 mr-4"
                        >
                          Chi tiết
                        </Link>
                        {card.status === 'PENDING_APPROVAL' && (
                          <button
                            onClick={() => requestStatusChange(card.id, 'ACTIVE')}
                            className="text-green-600 hover:text-green-900 mr-2"
                          >
                            Duyệt
                          </button>
                        )}
                        {card.status === 'ACTIVE' && (
                          <button
                            onClick={() => requestStatusChange(card.id, 'SUSPENDED')}
                            className="text-orange-600 hover:text-orange-900"
                          >
                            Khóa
                          </button>
                        )}
                        {card.status === 'SUSPENDED' && (
                          <button
                            onClick={() => requestStatusChange(card.id, 'ACTIVE')}
                            className="text-green-600 hover:text-green-900"
                          >
                            Mở khóa
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Confirm Status Change Modal */}
      <ConfirmModal
        isOpen={showConfirmStatus}
        title="Xác nhận thay đổi trạng thái"
        message={pendingStatusChange ? `Chuyển trạng thái thẻ sang ${getStatusText(pendingStatusChange.newStatus)}?` : ''}
        confirmText="Xác nhận"
        cancelText="Hủy"
        onConfirm={handleStatusChange}
        onCancel={() => {
          setShowConfirmStatus(false);
          setPendingStatusChange(null);
        }}
        variant="warning"
      />
    </div>
  );
}

