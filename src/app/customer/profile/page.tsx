'use client';

/**
 * Customer Profile Page - Account info + Member profile
 */

import { useEffect, useState } from 'react';
import { useAuth } from '../../../../lib/auth-context';
import { getMemberProfile, createOrUpdateMemberProfile } from '../../../../lib/api/customer';
import { Member } from '../../../../lib/types';
import { getStatusText, getStatusColor } from '../../../../lib/utils/helpers';

export default function ProfilePage() {
  const { user } = useAuth();
  const [member, setMember] = useState<Member | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Member form data
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [gender, setGender] = useState('');
  const [addressLine, setAddressLine] = useState('');
  const [ward, setWard] = useState('');
  const [cityProvince, setCityProvince] = useState('');
  const [showMemberForm, setShowMemberForm] = useState(false);

  useEffect(() => {
    if (user) {
      loadMemberProfile();
    }
  }, [user]);

  async function loadMemberProfile() {
    if (!user) return;

    try {
      const memberData = await getMemberProfile(user.id);
      setMember(memberData);

      if (memberData) {
        setDateOfBirth(memberData.dateOfBirth || '');
        setGender(memberData.gender || '');
        setAddressLine(memberData.addressLine || '');
        setWard(memberData.ward || '');
        setCityProvince(memberData.cityProvince || '');
      }
    } catch (error) {
      console.error('Error loading member profile:', error);
    } finally {
      setLoading(false);
    }
  }

  async function handleMemberSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;

    setSaving(true);
    setMessage(null);

    try {
      const updatedMember = await createOrUpdateMemberProfile(user.id, {
        dateOfBirth: dateOfBirth || null,
        gender: gender || null,
        addressLine: addressLine || null,
        ward: ward || null,
        cityProvince: cityProvince || null,
      });

      setMember(updatedMember);
      setShowMemberForm(false);
      
      if (!member) {
        // New member registration
        setMessage({
          type: 'success',
          text: 'Yêu cầu thành viên đã được gửi, vui lòng chờ nhân viên phê duyệt.',
        });
      } else {
        // Update existing member
        setMessage({
          type: 'success',
          text: 'Cập nhật hồ sơ thành viên thành công!',
        });
      }
    } catch (error: any) {
      setMessage({
        type: 'error',
        text: error.message || 'Không thể cập nhật hồ sơ thành viên',
      });
    } finally {
      setSaving(false);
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
      <h1 className="text-3xl font-bold text-gray-900 mb-8">Hồ sơ & Thành viên</h1>

      {message && (
        <div
          className={`mb-6 p-4 rounded-lg ${
            message.type === 'success'
              ? 'bg-green-50 border border-green-200 text-green-700'
              : 'bg-red-50 border border-red-200 text-red-700'
          }`}
        >
          {message.text}
        </div>
      )}

      {/* Account Information */}
      <div className="bg-white rounded-xl shadow-md p-6 mb-6">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Thông tin tài khoản</h2>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Họ và tên</label>
            <p className="text-gray-900">{user?.fullName}</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
            <p className="text-gray-900">{user?.email}</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Số điện thoại</label>
            <p className="text-gray-900">{user?.phone}</p>
          </div>
        </div>
      </div>

      {/* Member Information */}
      <div className="bg-white rounded-xl shadow-md p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold text-gray-900">Thông tin thành viên</h2>
          {member && (
            <span
              className={`
                px-3 py-1 rounded-full text-sm font-medium
                ${getStatusColor(member.status) === 'green' ? 'bg-green-100 text-green-700' : ''}
                ${getStatusColor(member.status) === 'yellow' ? 'bg-yellow-100 text-yellow-700' : ''}
                ${getStatusColor(member.status) === 'red' ? 'bg-red-100 text-red-700' : ''}
                ${getStatusColor(member.status) === 'gray' ? 'bg-gray-100 text-gray-700' : ''}
              `}
            >
              {getStatusText(member.status)}
            </span>
          )}
        </div>

        {!member && !showMemberForm ? (
          <div className="text-center py-8">
            <p className="text-gray-600 mb-4">Bạn chưa đăng ký trở thành thành viên.</p>
            <button
              onClick={() => setShowMemberForm(true)}
              className="bg-green-600 hover:bg-green-700 text-white px-6 py-3 rounded-lg font-medium transition"
            >
              Đăng ký thành viên ngay
            </button>
          </div>
        ) : (
          <form onSubmit={handleMemberSubmit} className="space-y-4">
            <div>
              <label htmlFor="dateOfBirth" className="block text-sm font-medium text-gray-700 mb-2">
                Ngày sinh
              </label>
              <input
                type="date"
                id="dateOfBirth"
                value={dateOfBirth}
                onChange={(e) => setDateOfBirth(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none"
              />
            </div>

            <div>
              <label htmlFor="gender" className="block text-sm font-medium text-gray-700 mb-2">
                Giới tính
              </label>
              <select
                id="gender"
                value={gender}
                onChange={(e) => setGender(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none"
              >
                <option value="">Chọn giới tính</option>
                <option value="male">Nam</option>
                <option value="female">Nữ</option>
                <option value="other">Khác</option>
              </select>
            </div>

            <div>
              <label htmlFor="addressLine" className="block text-sm font-medium text-gray-700 mb-2">
                Địa chỉ chi tiết
              </label>
              <input
                type="text"
                id="addressLine"
                value={addressLine}
                onChange={(e) => setAddressLine(e.target.value)}
                placeholder="Số nhà, tên đường"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label htmlFor="ward" className="block text-sm font-medium text-gray-700 mb-2">
                  Phường/Xã
                </label>
                <input
                  type="text"
                  id="ward"
                  value={ward}  
                  onChange={(e) => setWard(e.target.value)}
                  placeholder="Phường Bến Nghé"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none"
                />
              </div>

              <div>
                <label htmlFor="cityProvince" className="block text-sm font-medium text-gray-700 mb-2">
                  Tỉnh/Thành phố
                </label>
                <input
                  type="text"
                  id="cityProvince"
                  value={cityProvince}
                  onChange={(e) => setCityProvince(e.target.value)}
                  placeholder="Cần Thơ/TP. Hồ Chí Minh"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none"
                />
              </div>
            </div>

            <div className="flex space-x-4 pt-4">
              <button
                type="submit"
                disabled={saving}
                className="flex-1 bg-green-600 hover:bg-green-700 text-white px-6 py-3 rounded-lg font-medium transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {saving ? 'Đang lưu...' : member ? 'Lưu hồ sơ thành viên' : 'Gửi yêu cầu thành viên'}
              </button>
              {!member && showMemberForm && (
                <button
                  type="button"
                  onClick={() => setShowMemberForm(false)}
                  className="px-6 py-3 border border-gray-300 rounded-lg font-medium text-gray-700 hover:bg-gray-50 transition"
                >
                  Hủy
                </button>
              )}
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

