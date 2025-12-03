'use client';

/**
 * Card Detail Page - View full card details
 */

import { use, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { getCardDetails } from '../../../../../lib/api/admin';
import { MembershipCard, Member, User, PointBalance } from '../../../../../lib/types';
import { formatDate, formatCurrency, getStatusText } from '../../../../../lib/utils/helpers';

export default function CardDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const router = useRouter();
  const { id } = use(params);
  const [data, setData] = useState<{
    card: MembershipCard;
    member: Member & { user: User };
    pointBalance?: PointBalance;
  } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, [id]);

  async function loadData() {
    try {
      const result = await getCardDetails(id);
      setData(result);
    } catch (error: any) {
      alert(error.message || 'Có lỗi xảy ra');
      router.push('/admin/cards');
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

  const { card, member, pointBalance } = data;

  return (
    <div className="max-w-5xl mx-auto">
      <div className="mb-8">
        <Link href="/admin/cards" className="text-purple-600 hover:text-purple-700 mb-4 inline-block">
          ← Quay lại danh sách
        </Link>
        <h1 className="text-3xl font-bold text-gray-900">Chi tiết thẻ thành viên</h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Card Info */}
        <div className="bg-white rounded-xl shadow-md p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Thông tin thẻ</h2>
          <div className="space-y-3">
            <div>
              <label className="text-sm text-gray-600">Loại thẻ:</label>
              <div className="text-base font-medium text-gray-900">
                {card.cardType?.name || 'N/A'}
              </div>
            </div>
            <div>
              <label className="text-sm text-gray-600">Alias:</label>
              <div className="text-base text-gray-900">{card.alias}</div>
            </div>
            {card.cardNumber && (
              <div>
                <label className="text-sm text-gray-600">Số thẻ:</label>
                <div className="text-base text-gray-900">{card.cardNumber}</div>
              </div>
            )}
            {card.nfcTagUid && (
              <div>
                <label className="text-sm text-gray-600">NFC Tag UID:</label>
                <div className="text-base text-gray-900 font-mono">{card.nfcTagUid}</div>
              </div>
            )}
            <div>
              <label className="text-sm text-gray-600">Trạng thái:</label>
              <div>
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
              </div>
            </div>
            {card.issuedAt && (
              <div>
                <label className="text-sm text-gray-600">Ngày phát hành:</label>
                <div className="text-base text-gray-900">{formatDate(card.issuedAt)}</div>
              </div>
            )}
            {card.expiresAt && (
              <div>
                <label className="text-sm text-gray-600">Ngày hết hạn:</label>
                <div className="text-base text-gray-900">{formatDate(card.expiresAt)}</div>
              </div>
            )}
            {card.lastRenewedAt && (
              <div>
                <label className="text-sm text-gray-600">Gia hạn lần cuối:</label>
                <div className="text-base text-gray-900">{formatDate(card.lastRenewedAt)}</div>
              </div>
            )}
            <div>
              <label className="text-sm text-gray-600">Ngày tạo:</label>
              <div className="text-base text-gray-900">{formatDate(card.createdAt)}</div>
            </div>
          </div>
        </div>

        {/* Card Type Details */}
        {card.cardType && (
          <div className="bg-white rounded-xl shadow-md p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Loại thẻ</h2>
            <div className="space-y-3">
              <div>
                <label className="text-sm text-gray-600">Tên:</label>
                <div className="text-base font-medium text-gray-900">{card.cardType.name}</div>
              </div>
              {card.cardType.description && (
                <div>
                  <label className="text-sm text-gray-600">Mô tả:</label>
                  <div className="text-base text-gray-900">{card.cardType.description}</div>
                </div>
              )}
              <div>
                <label className="text-sm text-gray-600">Cấp độ:</label>
                <div className="text-base text-gray-900">{card.cardType.tierLevel}</div>
              </div>
              <div>
                <label className="text-sm text-gray-600">Phí phát hành:</label>
                <div className="text-base font-medium text-green-600">
                  {formatCurrency(card.cardType.issueFee)}
                </div>
              </div>
              <div>
                <label className="text-sm text-gray-600">Phí hàng năm:</label>
                <div className="text-base font-medium text-orange-600">
                  {formatCurrency(card.cardType.annualFee)}
                </div>
              </div>
              <div>
                <label className="text-sm text-gray-600">Thời hạn:</label>
                <div className="text-base text-gray-900">
                  {card.cardType.validityMonths
                    ? `${card.cardType.validityMonths} tháng`
                    : 'Vô thời hạn'}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Member Info */}
        <div className="bg-white rounded-xl shadow-md p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Chủ thẻ</h2>
          <div className="space-y-3">
            <div>
              <label className="text-sm text-gray-600">Họ tên:</label>
              <div className="text-base font-medium text-gray-900">{member.user.fullName}</div>
            </div>
            <div>
              <label className="text-sm text-gray-600">Email:</label>
              <div className="text-base text-gray-900">{member.user.email}</div>
            </div>
            <div>
              <label className="text-sm text-gray-600">Số điện thoại:</label>
              <div className="text-base text-gray-900">{member.user.phone}</div>
            </div>
            <div>
              <label className="text-sm text-gray-600">Trạng thái thành viên:</label>
              <div>
                <span
                  className={`px-2 py-1 text-xs font-medium rounded-full ${
                    member.status === 'ACTIVE'
                      ? 'bg-green-100 text-green-800'
                      : 'bg-red-100 text-red-800'
                  }`}
                >
                  {getStatusText(member.status)}
                </span>
              </div>
            </div>
            <div className="pt-4">
              <Link
                href={`/admin/members/${member.id}`}
                className="text-purple-600 hover:text-purple-700 font-medium"
              >
                Xem chi tiết thành viên →
              </Link>
            </div>
          </div>
        </div>

        {/* Point Balance */}
        {pointBalance ? (
          <div className="bg-gradient-to-br from-purple-500 to-indigo-600 text-white rounded-xl shadow-md p-6">
            <h2 className="text-xl font-semibold mb-4">Điểm thưởng</h2>
            <div className="space-y-3">
              <div>
                <label className="text-sm opacity-90">Tổng điểm tích:</label>
                <div className="text-2xl font-bold">
                  {pointBalance.totalEarned.toLocaleString('vi-VN')}
                </div>
              </div>
              <div>
                <label className="text-sm opacity-90">Tổng điểm đã dùng:</label>
                <div className="text-2xl font-bold">
                  {pointBalance.totalRedeemed.toLocaleString('vi-VN')}
                </div>
              </div>
              <div className="pt-2 border-t border-white/20">
                <label className="text-sm opacity-90">Số dư hiện tại:</label>
                <div className="text-3xl font-bold">{pointBalance.balance.toLocaleString('vi-VN')}</div>
              </div>
              <div className="pt-4">
                <Link
                  href={`/admin/points/${member.id}`}
                  className="inline-block px-4 py-2 bg-white text-purple-600 rounded-lg hover:bg-gray-100 transition font-medium"
                >
                  Xem lịch sử điểm
                </Link>
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-gray-50 rounded-xl shadow-md p-6 text-center">
            <p className="text-gray-500">Chưa có dữ liệu điểm</p>
          </div>
        )}
      </div>
    </div>
  );
}

