'use client';

/**
 * Member Detail Page - View full member details
 */

import { use, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { getMemberDetails } from '../../../../../lib/api/admin';
import { Member, User, MembershipCard, PointBalance } from '../../../../../lib/types';
import { formatDate, formatCurrency, getStatusText } from '../../../../../lib/utils/helpers';

export default function MemberDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const router = useRouter();
  const { id } = use(params);
  const [data, setData] = useState<{
    member: Member & { user: User };
    card?: MembershipCard;
    pointBalance?: PointBalance;
  } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, [id]);

  async function loadData() {
    try {
      const result = await getMemberDetails(id);
      setData(result);
    } catch (error: any) {
      alert(error.message || 'Có lỗi xảy ra');
      router.push('/admin/members');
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

  const { member, card, pointBalance } = data;

  return (
    <div className="max-w-5xl mx-auto">
      <div className="mb-8">
        <Link href="/admin/members" className="text-purple-600 hover:text-purple-700 mb-4 inline-block">
          ← Quay lại danh sách
        </Link>
        <h1 className="text-3xl font-bold text-gray-900">Chi tiết thành viên</h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* User Info */}
        <div className="bg-white rounded-xl shadow-md p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Thông tin người dùng</h2>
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
              <label className="text-sm text-gray-600">Vai trò:</label>
              <div>
                <span className="px-2 py-1 text-xs font-medium bg-gray-100 text-gray-800 rounded-full">
                  {member.user.role}
                </span>
              </div>
            </div>
            <div>
              <label className="text-sm text-gray-600">Trạng thái tài khoản:</label>
              <div>
                {member.user.isActive ? (
                  <span className="px-2 py-1 text-xs font-medium bg-green-100 text-green-800 rounded-full">
                    Hoạt động
                  </span>
                ) : (
                  <span className="px-2 py-1 text-xs font-medium bg-red-100 text-red-800 rounded-full">
                    Vô hiệu hóa
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Member Info */}
        <div className="bg-white rounded-xl shadow-md p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Thông tin thành viên</h2>
          <div className="space-y-3">
            <div>
              <label className="text-sm text-gray-600">Trạng thái thành viên:</label>
              <div>
                <span
                  className={`px-2 py-1 text-xs font-medium rounded-full ${
                    member.status === 'ACTIVE'
                      ? 'bg-green-100 text-green-800'
                      : member.status === 'PENDING'
                      ? 'bg-yellow-100 text-yellow-800'
                      : 'bg-red-100 text-red-800'
                  }`}
                >
                  {getStatusText(member.status)}
                </span>
              </div>
            </div>
            {member.dateOfBirth && (
              <div>
                <label className="text-sm text-gray-600">Ngày sinh:</label>
                <div className="text-base text-gray-900">{formatDate(member.dateOfBirth)}</div>
              </div>
            )}
            {member.gender && (
              <div>
                <label className="text-sm text-gray-600">Giới tính:</label>
                <div className="text-base text-gray-900">{member.gender}</div>
              </div>
            )}
            {member.addressLine && (
              <div>
                <label className="text-sm text-gray-600">Địa chỉ:</label>
                <div className="text-base text-gray-900">{member.addressLine}</div>
              </div>
            )}
            {member.ward && (
              <div>
                <label className="text-sm text-gray-600">Phường/Xã:</label>
                <div className="text-base text-gray-900">{member.ward}</div>
              </div>
            )}
            {member.cityProvince && (
              <div>
                <label className="text-sm text-gray-600">Quận/Huyện, Tỉnh/TP:</label>
                <div className="text-base text-gray-900">{member.cityProvince}</div>
              </div>
            )}
            <div>
              <label className="text-sm text-gray-600">Ngày đăng ký:</label>
              <div className="text-base text-gray-900">{formatDate(member.createdAt)}</div>
            </div>
          </div>
        </div>

        {/* Card Info */}
        {card ? (
          <div className="bg-white rounded-xl shadow-md p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Thẻ thành viên</h2>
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
              <div className="pt-4">
                <Link
                  href={`/admin/cards/${card.id}`}
                  className="text-purple-600 hover:text-purple-700 font-medium"
                >
                  Xem chi tiết thẻ →
                </Link>
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-gray-50 rounded-xl shadow-md p-6 text-center">
            <p className="text-gray-500">Thành viên chưa có thẻ</p>
          </div>
        )}

        {/* Point Balance */}
        {pointBalance ? (
          <div className="bg-gradient-to-br from-purple-500 to-indigo-600 text-white rounded-xl shadow-md p-6">
            <h2 className="text-xl font-semibold mb-4">Điểm thưởng</h2>
            <div className="space-y-3">
              <div>
                <label className="text-sm opacity-90">Tổng điểm tích:</label>
                <div className="text-2xl font-bold">{pointBalance.totalEarned.toLocaleString('vi-VN')}</div>
              </div>
              <div>
                <label className="text-sm opacity-90">Tổng điểm đã dùng:</label>
                <div className="text-2xl font-bold">{pointBalance.totalRedeemed.toLocaleString('vi-VN')}</div>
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

