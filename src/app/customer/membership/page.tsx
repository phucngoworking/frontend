'use client';

/**
 * Customer Membership Page - Membership status and benefits
 */

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '../../../../lib/auth-context';
import { getMemberProfile } from '../../../../lib/api/customer';
import { Member } from '../../../../lib/types';
import { getStatusText, getStatusColor, formatDate } from '../../../../lib/utils/helpers';

export default function MembershipPage() {
  const { user } = useAuth();
  const [member, setMember] = useState<Member | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      loadData();
    }
  }, [user]);

  async function loadData() {
    if (!user) return;

    try {
      const memberData = await getMemberProfile(user.id);
      setMember(memberData);
    } catch (error) {
      console.error('Error loading member:', error);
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
      <h1 className="text-3xl font-bold text-gray-900 mb-8">Chương trình thành viên</h1>

      {!member ? (
        <div className="bg-white rounded-xl shadow-md overflow-hidden">
          {/* Hero section */}
          <div className="bg-gradient-to-r from-green-600 to-blue-600 text-white p-8">
            <h2 className="text-2xl font-bold mb-2">Tham gia chương trình thành viên</h2>
            <p className="text-green-50">Trải nghiệm nhiều quyền lợi đặc biệt dành cho thành viên</p>
          </div>

          {/* Benefits */}
          <div className="p-8">
            <h3 className="text-xl font-semibold text-gray-900 mb-6">Quyền lợi thành viên</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
              <div className="flex items-start space-x-3">
                <span className="text-2xl">✅</span>
                <div>
                  <h4 className="font-semibold text-gray-900">Tích điểm mỗi lần mua hàng</h4>
                  <p className="text-sm text-gray-600">Nhận điểm thưởng cho mỗi giao dịch</p>
                </div>
              </div>

              <div className="flex items-start space-x-3">
                <span className="text-2xl">🎁</span>
                <div>
                  <h4 className="font-semibold text-gray-900">Đổi quà hấp dẫn</h4>
                  <p className="text-sm text-gray-600">Sử dụng điểm để đổi quà và voucher</p>
                </div>
              </div>

              <div className="flex items-start space-x-3">
                <span className="text-2xl">💳</span>
                <div>
                  <h4 className="font-semibold text-gray-900">Thẻ thành viên điện tử</h4>
                  <p className="text-sm text-gray-600">Quản lý thẻ dễ dàng trên điện thoại</p>
                </div>
              </div>

              <div className="flex items-start space-x-3">
                <span className="text-2xl">🎉</span>
                <div>
                  <h4 className="font-semibold text-gray-900">Ưu đãi đặc biệt</h4>
                  <p className="text-sm text-gray-600">Giảm giá và khuyến mãi độc quyền</p>
                </div>
              </div>
            </div>

            <Link
              href="/customer/profile"
              className="inline-block bg-green-600 hover:bg-green-700 text-white px-8 py-3 rounded-lg font-semibold transition"
            >
              Đăng ký thành viên ngay
            </Link>
          </div>
        </div>
      ) : (
        <div>
          {/* Member status card */}
          <div className="bg-white rounded-xl shadow-md p-6 mb-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-semibold text-gray-900">Thông tin thành viên</h2>
              <span
                className={`
                  px-4 py-2 rounded-full text-sm font-medium
                  ${getStatusColor(member.status) === 'green' ? 'bg-green-100 text-green-700' : ''}
                  ${getStatusColor(member.status) === 'yellow' ? 'bg-yellow-100 text-yellow-700' : ''}
                  ${getStatusColor(member.status) === 'red' ? 'bg-red-100 text-red-700' : ''}
                  ${getStatusColor(member.status) === 'gray' ? 'bg-gray-100 text-gray-700' : ''}
                `}
              >
                {getStatusText(member.status)}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <p className="text-sm text-gray-500 mb-1">Ngày tham gia</p>
                <p className="text-gray-900 font-medium">{formatDate(member.createdAt)}</p>
              </div>

              {member.dateOfBirth && (
                <div>
                  <p className="text-sm text-gray-500 mb-1">Ngày sinh</p>
                  <p className="text-gray-900 font-medium">{formatDate(member.dateOfBirth)}</p>
                </div>
              )}

              {member.gender && (
                <div>
                  <p className="text-sm text-gray-500 mb-1">Giới tính</p>
                  <p className="text-gray-900 font-medium">
                    {member.gender === 'male' ? 'Nam' : member.gender === 'female' ? 'Nữ' : 'Khác'}
                  </p>
                </div>
              )}

              {member.addressLine && (
                <div>
                  <p className="text-sm text-gray-500 mb-1">Địa chỉ</p>
                  <p className="text-gray-900 font-medium">{member.addressLine}</p>
                </div>
              )}

              {member.ward && (
                <div>
                  <p className="text-sm text-gray-500 mb-1">Phường/Xã</p>
                  <p className="text-gray-900 font-medium">{member.ward}</p>
                </div>
              )}

              {member.cityProvince && (
                <div>
                  <p className="text-sm text-gray-500 mb-1">Quận/Huyện, Tỉnh/TP</p>
                  <p className="text-gray-900 font-medium">{member.cityProvince}</p>
                </div>
              )}
            </div>

            {member.status === 'PENDING' && (
              <div className="mt-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                <p className="text-yellow-800 text-sm">
                  ⏳ Yêu cầu thành viên của bạn đang được xét duyệt. Vui lòng chờ nhân viên phê duyệt.
                </p>
              </div>
            )}

            {member.status === 'REJECTED' && (
              <div className="mt-6 p-4 bg-red-50 border border-red-200 rounded-lg">
                <p className="text-red-800 text-sm">
                  ❌ Yêu cầu thành viên đã bị từ chối. Nếu có thắc mắc, vui lòng liên hệ nhân viên tại cửa hàng.
                </p>
              </div>
            )}

            {member.status === 'ACTIVE' && (
              <div className="mt-6 p-4 bg-green-50 border border-green-200 rounded-lg">
                <p className="text-green-800 text-sm">
                  ✨ Bạn là thành viên đang hoạt động. Hãy sử dụng các quyền lợi của mình!
                </p>
              </div>
            )}
          </div>

          {/* Action buttons */}
          <div className="flex space-x-4">
            <Link
              href="/customer/profile"
              className="inline-block px-6 py-3 border border-gray-300 rounded-lg font-medium text-gray-700 hover:bg-gray-50 transition"
            >
              Cập nhật hồ sơ
            </Link>
            {member.status === 'ACTIVE' && (
              <Link
                href="/customer/card"
                className="inline-block bg-green-600 hover:bg-green-700 text-white px-6 py-3 rounded-lg font-medium transition"
              >
                Xem thẻ thành viên
              </Link>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

