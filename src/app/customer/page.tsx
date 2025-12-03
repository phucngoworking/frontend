'use client';

/**
 * Customer Dashboard - Overview page
 */

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '../../../lib/auth-context';
import { getMemberProfile, getMembershipCard, getPointBalance } from '../../../lib/api/customer';
import { Member, MembershipCard, PointBalance } from '../../../lib/types';
import { getStatusText, getStatusColor, formatCurrency } from '../../../lib/utils/helpers';

export default function CustomerDashboard() {
  const { user } = useAuth();
  const [member, setMember] = useState<Member | null>(null);
  const [card, setCard] = useState<MembershipCard | null>(null);
  const [pointBalance, setPointBalance] = useState<PointBalance | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      loadData();
    }
  }, [user]);

  async function loadData() {
    if (!user) return;
    
    try {
      // Load member profile
      const memberData = await getMemberProfile(user.id);
      setMember(memberData);

      // If member exists, load card and points
      if (memberData) {
        const cardData = await getMembershipCard(memberData.id);
        setCard(cardData);

        if (cardData) {
          const balanceData = await getPointBalance(cardData.id);
          setPointBalance(balanceData);
        }
      }
    } catch (error) {
      console.error('Error loading dashboard data:', error);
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
    <div className="max-w-6xl mx-auto">
      <h1 className="text-3xl font-bold text-gray-900 mb-8">Tổng quan</h1>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {/* Member Status Card */}
        <div className="bg-white rounded-xl shadow-md p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900">Trạng thái thành viên</h2>
            <span className="text-2xl">👤</span>
          </div>

          {!member ? (
            <div>
              <p className="text-gray-600 mb-4">Bạn chưa tham gia chương trình thành viên.</p>
              <Link
                href="/customer/profile"
                className="inline-block bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition"
              >
                Đăng ký thành viên
              </Link>
            </div>
          ) : (
            <div>
              <div className="mb-3">
                <span
                  className={`
                    inline-block px-3 py-1 rounded-full text-sm font-medium
                    ${getStatusColor(member.status) === 'green' ? 'bg-green-100 text-green-700' : ''}
                    ${getStatusColor(member.status) === 'yellow' ? 'bg-yellow-100 text-yellow-700' : ''}
                    ${getStatusColor(member.status) === 'red' ? 'bg-red-100 text-red-700' : ''}
                    ${getStatusColor(member.status) === 'gray' ? 'bg-gray-100 text-gray-700' : ''}
                  `}
                >
                  {getStatusText(member.status)}
                </span>
              </div>
              
              {member.status === 'PENDING' && (
                <p className="text-gray-600 text-sm">Yêu cầu thành viên của bạn đang chờ phê duyệt.</p>
              )}
              {member.status === 'ACTIVE' && (
                <p className="text-gray-600 text-sm">Bạn là thành viên đang hoạt động.</p>
              )}
              {member.status === 'SUSPENDED' && (
                <p className="text-gray-600 text-sm">Tài khoản thành viên đang bị tạm khóa.</p>
              )}
              {member.status === 'REJECTED' && (
                <p className="text-gray-600 text-sm">Yêu cầu thành viên đã bị từ chối.</p>
              )}
            </div>
          )}
        </div>

        {/* Membership Card */}
        <div className="bg-white rounded-xl shadow-md p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900">Thẻ thành viên</h2>
            <span className="text-2xl">💳</span>
          </div>

          {!card ? (
            <div>
              <p className="text-gray-600 mb-4">Bạn chưa có thẻ thành viên.</p>
              {member && member.status === 'ACTIVE' && (
                <Link
                  href="/customer/card"
                  className="inline-block bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition"
                >
                  Đăng ký thẻ
                </Link>
              )}
              {(!member || member.status !== 'ACTIVE') && (
                <p className="text-xs text-gray-500">Vui lòng trở thành thành viên trước</p>
              )}
            </div>
          ) : (
            <div>
              <div className="mb-2">
                <p className="text-sm text-gray-500">Hạng thẻ</p>
                <p className="text-lg font-semibold">
                  {card.cardType?.name || 'Default'}
                </p>
              </div>
              <div className="mb-3">
                <span
                  className={`
                    inline-block px-3 py-1 rounded-full text-sm font-medium
                    ${getStatusColor(card.status) === 'green' ? 'bg-green-100 text-green-700' : ''}
                    ${getStatusColor(card.status) === 'yellow' ? 'bg-yellow-100 text-yellow-700' : ''}
                    ${getStatusColor(card.status) === 'red' ? 'bg-red-100 text-red-700' : ''}
                    ${getStatusColor(card.status) === 'gray' ? 'bg-gray-100 text-gray-700' : ''}
                  `}
                >
                  {getStatusText(card.status)}
                </span>
              </div>
              <Link
                href="/customer/card"
                className="text-green-600 hover:text-green-700 text-sm font-medium"
              >
                Xem chi tiết →
              </Link>
            </div>
          )}
        </div>

        {/* Points Balance */}
        <div className="bg-white rounded-xl shadow-md p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900">Điểm thưởng</h2>
            <span className="text-2xl">🎁</span>
          </div>

          {!pointBalance ? (
            <div>
              <p className="text-gray-600 text-sm">Chưa có dữ liệu điểm thưởng</p>
            </div>
          ) : (
            <div>
              <div className="mb-4">
                <p className="text-sm text-gray-500">Điểm hiện tại</p>
                <p className="text-3xl font-bold text-green-600">{pointBalance.balance.toLocaleString('vi-VN')}</p>
              </div>
              <div className="flex justify-between text-xs text-gray-600">
                <div>
                  <p>Đã tích</p>
                  <p className="font-medium">{pointBalance.totalEarned.toLocaleString('vi-VN')}</p>
                </div>
                <div>
                  <p>Đã dùng</p>
                  <p className="font-medium">{pointBalance.totalRedeemed.toLocaleString('vi-VN')}</p>
                </div>
              </div>
              <Link
                href="/customer/points"
                className="inline-block mt-4 text-green-600 hover:text-green-700 text-sm font-medium"
              >
                Xem lịch sử →
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* Quick Actions */}
      <div className="mt-8 bg-white rounded-xl shadow-md p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Thao tác nhanh</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {!member && (
            <Link
              href="/customer/profile"
              className="flex items-center space-x-3 p-4 border border-gray-200 rounded-lg hover:border-green-500 hover:bg-green-50 transition"
            >
              <span className="text-2xl">✍️</span>
              <span className="font-medium text-gray-900">Đăng ký thành viên</span>
            </Link>
          )}

          {member && member.status === 'ACTIVE' && !card && (
            <Link
              href="/customer/card"
              className="flex items-center space-x-3 p-4 border border-gray-200 rounded-lg hover:border-green-500 hover:bg-green-50 transition"
            >
              <span className="text-2xl">💳</span>
              <span className="font-medium text-gray-900">Đăng ký thẻ</span>
            </Link>
          )}

          {card && (
            <Link
              href="/customer/points"
              className="flex items-center space-x-3 p-4 border border-gray-200 rounded-lg hover:border-green-500 hover:bg-green-50 transition"
            >
              <span className="text-2xl">📊</span>
              <span className="font-medium text-gray-900">Xem lịch sử điểm</span>
            </Link>
          )}

          <Link
            href="/customer/profile"
            className="flex items-center space-x-3 p-4 border border-gray-200 rounded-lg hover:border-green-500 hover:bg-green-50 transition"
          >
            <span className="text-2xl">⚙️</span>
            <span className="font-medium text-gray-900">Cập nhật hồ sơ</span>
          </Link>
        </div>
      </div>
    </div>
  );
}

