'use client';

/**
 * Staff Customers Page - Search and manage customers/members
 */

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../../../lib/auth-context';
import { searchCustomers, createCustomerMemberAndCard, updateMember, suspendMember } from '../../../../lib/api/staff';
import { CustomerWithDetails, CardType } from '../../../../lib/types';
import { getStatusColor, getStatusText, formatDate, getCardBgClass } from '../../../../lib/utils/helpers';
import { showSuccess, showError } from '../../../../lib/ui/toast';
import { getFromStorage, STORAGE_KEYS } from '../../../../lib/api/storage';

export default function StaffCustomersPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [keyword, setKeyword] = useState('');
  const [searchResults, setSearchResults] = useState<CustomerWithDetails[]>([]);
  const [searching, setSearching] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerWithDetails | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);

  async function handleSearch() {
    if (!keyword.trim()) return;

    setSearching(true);
    try {
      const results = await searchCustomers(keyword);
      setSearchResults(results);
    } catch (error: any) {
      showError(error.message || 'Lỗi khi tìm kiếm');
    } finally {
      setSearching(false);
    }
  }

  return (
    <div className="max-w-7xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Khách hàng & Thành viên</h1>
        <p className="text-gray-600 mt-2">Tìm kiếm và quản lý thông tin khách hàng</p>
      </div>

      {/* Search Bar */}
      <div className="bg-white rounded-xl shadow-md p-6 mb-6">
        <div className="flex gap-4">
          <input
            type="text"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
            placeholder="Nhập số điện thoại, email hoặc tên khách hàng..."
            className="flex-1 px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
          />
          <button
            onClick={handleSearch}
            disabled={searching}
            className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg transition disabled:opacity-50"
          >
            {searching ? 'Đang tìm...' : 'Tìm kiếm'}
          </button>
          <button
            onClick={() => setShowCreateModal(true)}
            className="px-6 py-3 bg-green-600 hover:bg-green-700 text-white font-semibold rounded-lg transition"
          >
            + Tạo mới
          </button>
        </div>
      </div>

      {/* Search Results */}
      {searchResults.length > 0 && (
        <div className="space-y-4">
          {searchResults.map((customer) => (
            <div key={customer.user.id} className="bg-white rounded-xl shadow-md p-6">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Customer Info */}
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-3">Thông tin khách hàng</h3>
                  <div className="space-y-2 text-sm">
                    <p><span className="font-medium">Họ tên:</span> {customer.user.fullName}</p>
                    <p><span className="font-medium">Email:</span> {customer.user.email}</p>
                    <p><span className="font-medium">SĐT:</span> {customer.user.phone}</p>
                    <p><span className="font-medium">Ngày tạo:</span> {formatDate(customer.user.createdAt)}</p>
                  </div>

                  {/* Member Status */}
                  {customer.member && (
                    <div className="mt-4">
                      <span
                        className={`
                          inline-block px-3 py-1 rounded-full text-xs font-medium
                          ${getStatusColor(customer.member.status) === 'green' ? 'bg-green-100 text-green-700' : ''}
                          ${getStatusColor(customer.member.status) === 'yellow' ? 'bg-yellow-100 text-yellow-700' : ''}
                          ${getStatusColor(customer.member.status) === 'red' ? 'bg-red-100 text-red-700' : ''}
                        `}
                      >
                        {getStatusText(customer.member.status)}
                      </span>
                    </div>
                  )}
                </div>

                {/* Card Preview */}
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-3">Thẻ thành viên</h3>
                  {customer.card ? (
                    <div
                      className={`
                        ${getCardBgClass(customer.card.cardType?.name)}
                        text-white rounded-xl shadow-lg p-4 aspect-[1.6/1]
                        flex flex-col justify-between
                      `}
                    >
                      <div>
                        <p className="text-xs opacity-80">E-Loyalty Card</p>
                        <p className="text-lg font-bold">{customer.card.cardType?.name}</p>
                      </div>
                      <div>
                        <p className="text-sm font-semibold">{customer.user.fullName}</p>
                        <p className="text-xs opacity-90">{customer.user.phone}</p>
                      </div>
                      <div className="flex items-center justify-between">
                        <span
                          className={`
                            px-2 py-1 rounded text-xs font-medium
                            ${getStatusColor(customer.card.status) === 'green' ? 'bg-green-500' : ''}
                            ${getStatusColor(customer.card.status) === 'yellow' ? 'bg-yellow-500' : ''}
                            ${getStatusColor(customer.card.status) === 'red' ? 'bg-red-500' : ''}
                          `}
                        >
                          {getStatusText(customer.card.status)}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="text-center py-8 border-2 border-dashed border-gray-300 rounded-xl">
                      <p className="text-gray-500 text-sm">Chưa có thẻ</p>
                    </div>
                  )}
                </div>

                {/* Points & Actions */}
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-3">Điểm thưởng</h3>
                  {customer.pointBalance ? (
                    <div className="space-y-2 text-sm mb-4">
                      <p><span className="font-medium">Số dư:</span> {customer.pointBalance.balance.toLocaleString('vi-VN')} điểm</p>
                      <p><span className="font-medium">Đã tích:</span> {customer.pointBalance.totalEarned.toLocaleString('vi-VN')}</p>
                      <p><span className="font-medium">Đã dùng:</span> {customer.pointBalance.totalRedeemed.toLocaleString('vi-VN')}</p>
                    </div>
                  ) : (
                    <p className="text-gray-500 text-sm mb-4">Chưa có dữ liệu</p>
                  )}

                  {/* Action Buttons */}
                  <div className="space-y-2">
                    <button
                      onClick={() => setSelectedCustomer(customer)}
                      className="w-full px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg transition"
                    >
                      Chi tiết
                    </button>
                    {customer.card && (
                      <button
                        onClick={() => {
                          // Navigate to points page with customer phone pre-filled
                          router.push(`/staff/points?phone=${encodeURIComponent(customer.user.phone)}`);
                        }}
                        className="w-full px-4 py-2 bg-green-600 hover:bg-green-700 text-white text-sm font-medium rounded-lg transition"
                      >
                        Tích/Dùng điểm
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {searchResults.length === 0 && keyword && !searching && (
        <div className="text-center py-12 bg-white rounded-xl shadow-md">
          <p className="text-gray-500">Không tìm thấy khách hàng nào</p>
        </div>
      )}

      {/* Create Customer Modal */}
      {showCreateModal && (
        <CreateCustomerModal
          user={user}
          onClose={() => setShowCreateModal(false)}
          onSuccess={(newCustomer?: CustomerWithDetails) => {
            setShowCreateModal(false);
            // Add to search results if we have a keyword, or auto-search the new customer's phone
            if (newCustomer) {
              setKeyword(newCustomer.user.phone);
              setSearchResults([newCustomer]);
            }
          }}
        />
      )}

      {/* Customer Details Modal */}
      {selectedCustomer && (
        <CustomerDetailsModal
          customer={selectedCustomer}
          user={user}
          onClose={() => setSelectedCustomer(null)}
          onUpdate={() => {
            setSelectedCustomer(null);
            handleSearch(); // Refresh
          }}
        />
      )}
    </div>
  );
}

// Create Customer Wizard Modal Component - Multi-step wizard for creating User + Member + Card
function CreateCustomerModal({ user, onClose, onSuccess }: any) {
  const [currentStep, setCurrentStep] = useState(1);
  const [cardTypes, setCardTypes] = useState<CardType[]>([]);
  const [formData, setFormData] = useState({
    // Step 1: User info
    fullName: '',
    phone: '',
    email: '',
    // Step 2: Member info
    dateOfBirth: '',
    gender: '',
    addressLine: '',
    ward: '',
    cityProvince: '',
    // Step 3: Card info
    cardTypeId: '',
  });
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Load card types on mount
  useEffect(() => {
    async function loadCardTypes() {
      const types = await getFromStorage<CardType>(STORAGE_KEYS.CARD_TYPES);
      setCardTypes(types.filter(t => t.isActive));
      
      // Pre-select default card type
      const defaultType = types.find(t => t.isDefault);
      if (defaultType) {
        setFormData(prev => ({ ...prev, cardTypeId: defaultType.id }));
      }
    }
    loadCardTypes();
  }, []); // Empty dependency array = run once on mount

  // Validate Step 1
  function validateStep1(): boolean {
    const newErrors: Record<string, string> = {};
    
    if (!formData.fullName.trim()) {
      newErrors.fullName = 'Vui lòng nhập họ và tên';
    }
    
    if (!formData.phone.trim()) {
      newErrors.phone = 'Vui lòng nhập số điện thoại';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }

  // Handle step navigation
  async function handleNext() {
    if (currentStep === 1) {
      if (!validateStep1()) return;
      setCurrentStep(2);
    } else if (currentStep === 2) {
      setCurrentStep(3);
    }
  }

  function handleBack() {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
      setErrors({});
    }
  }

  // Handle final submit
  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    
    // Prevent submit if not on final step
    if (currentStep !== 3) {
      return;
    }
    
    if (!user?.branchId || !user?.id) return;

    setSaving(true);
    setErrors({});
    
    try {
      const result = await createCustomerMemberAndCard({
        fullName: formData.fullName,
        phone: formData.phone,
        email: formData.email || undefined,
        dateOfBirth: formData.dateOfBirth || undefined,
        gender: formData.gender || null,
        addressLine: formData.addressLine || null,
        ward: formData.ward || null,
        cityProvince: formData.cityProvince || null,
        cardTypeId: formData.cardTypeId || undefined,
        staffId: user.id,
        branchId: user.branchId,
      });
      
      showSuccess('Tạo khách hàng, thành viên và thẻ thành công!');
      onSuccess(result);
    } catch (error: any) {
      showError(error.message || 'Lỗi khi tạo khách hàng');
      
      // If it's a duplicate phone error, go back to step 1
      if (error.message.includes('điện thoại')) {
        setErrors({ phone: error.message });
        setCurrentStep(1);
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6">
        {/* Header */}
        <div className="mb-6">
          <h2 className="text-2xl font-bold">Tạo khách hàng mới</h2>
          <p className="text-gray-600 text-sm mt-1">
            Tạo tài khoản, hồ sơ thành viên và thẻ trong một bước
          </p>
        </div>

        {/* Step Indicator */}
        <div className="flex items-center justify-between mb-8">
          {[
            { num: 1, label: 'Tài khoản' },
            { num: 2, label: 'Thành viên' },
            { num: 3, label: 'Thẻ' },
          ].map((step, idx) => (
            <div key={step.num} className="flex items-center flex-1">
              <div className="flex flex-col items-center flex-1">
                <div
                  className={`
                    w-10 h-10 rounded-full flex items-center justify-center font-semibold text-sm
                    ${currentStep >= step.num ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-500'}
                  `}
                >
                  {step.num}
                </div>
                <span className="text-xs mt-2 text-gray-600">{step.label}</span>
              </div>
              {idx < 2 && (
                <div
                  className={`h-1 flex-1 mx-2 ${currentStep > step.num ? 'bg-blue-600' : 'bg-gray-200'}`}
                />
              )}
            </div>
          ))}
        </div>

        <form onSubmit={handleSubmit}>
          {/* Step 1: User Information */}
          {currentStep === 1 && (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Họ và tên <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.fullName}
                  onChange={(e) => {
                    setFormData({ ...formData, fullName: e.target.value });
                    setErrors({ ...errors, fullName: '' });
                  }}
                  className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none ${
                    errors.fullName ? 'border-red-500' : 'border-gray-300'
                  }`}
                  placeholder="Nguyễn Văn A"
                />
                {errors.fullName && (
                  <p className="text-red-500 text-sm mt-1">{errors.fullName}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Số điện thoại <span className="text-red-500">*</span>
                </label>
                <input
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => {
                    setFormData({ ...formData, phone: e.target.value });
                    setErrors({ ...errors, phone: '' });
                  }}
                  className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none ${
                    errors.phone ? 'border-red-500' : 'border-gray-300'
                  }`}
                  placeholder="0901234567"
                />
                {errors.phone && (
                  <p className="text-red-500 text-sm mt-1">{errors.phone}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Email (tùy chọn)
                </label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                  placeholder="example@email.com"
                />
              </div>
            </div>
          )}

          {/* Step 2: Member Information */}
          {currentStep === 2 && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Ngày sinh (tùy chọn)</label>
                  <input
                    type="date"
                    value={formData.dateOfBirth}
                    onChange={(e) => setFormData({ ...formData, dateOfBirth: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Giới tính</label>
                  <select
                    value={formData.gender}
                    onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                  >
                    <option value="">Không xác định</option>
                    <option value="male">Nam</option>
                    <option value="female">Nữ</option>
                    <option value="other">Khác</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Địa chỉ chi tiết</label>
                <input
                  type="text"
                  value={formData.addressLine}
                  onChange={(e) => setFormData({ ...formData, addressLine: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                  placeholder="Số nhà, tên đường..."
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Phường/Xã</label>
                  <input
                    type="text"
                    value={formData.ward}
                    onChange={(e) => setFormData({ ...formData, ward: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                    placeholder="Phường 1, Quận 3..."
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Tỉnh/Thành phố</label>
                  <input
                    type="text"
                    value={formData.cityProvince}
                    onChange={(e) => setFormData({ ...formData, cityProvince: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                    placeholder="TP. Hồ Chí Minh"
                  />
                </div>
              </div>

              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <p className="text-sm text-blue-800">
                  💡 <strong>Lưu ý:</strong> Các thông tin này có thể bỏ qua và cập nhật sau.
                </p>
              </div>
            </div>
          )}

          {/* Step 3: Card Information */}
          {currentStep === 3 && (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Loại thẻ
                </label>
                <select
                  value={formData.cardTypeId}
                  onChange={(e) => setFormData({ ...formData, cardTypeId: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                >
                  {cardTypes.map(type => (
                    <option key={type.id} value={type.id}>
                      {type.name} {type.isDefault && '(Mặc định)'}
                    </option>
                  ))}
                </select>
                <p className="text-sm text-gray-500 mt-1">
                  Thẻ sẽ được phát hành từ chi nhánh hiện tại
                </p>
              </div>

              <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                <h4 className="font-semibold text-green-900 mb-2">📱 Thẻ điện tử (E-Card)</h4>
                <ul className="text-sm text-green-800 space-y-1">
                  <li>• Khách hàng có thể tích điểm ngay qua số điện thoại hoặc QR</li>
                  <li>• Không cần thẻ vật lý để bắt đầu sử dụng</li>
                  <li>• NFC có thể được gắn sau nếu cần</li>
                </ul>
              </div>

              <div className="border-t pt-4">
                <h4 className="font-semibold text-gray-700 mb-3">Tóm tắt thông tin</h4>
                <div className="bg-gray-50 rounded-lg p-4 space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Họ tên:</span>
                    <span className="font-medium">{formData.fullName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Số điện thoại:</span>
                    <span className="font-medium">{formData.phone}</span>
                  </div>
                  {formData.email && (
                    <div className="flex justify-between">
                      <span className="text-gray-600">Email:</span>
                      <span className="font-medium">{formData.email}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span className="text-gray-600">Loại thẻ:</span>
                    <span className="font-medium">
                      {cardTypes.find(t => t.id === formData.cardTypeId)?.name || 'Default'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Navigation Buttons */}
          <div className="flex justify-between mt-8 pt-6 border-t">
            <button
              type="button"
              onClick={currentStep === 1 ? onClose : handleBack}
              className="px-6 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition"
              disabled={saving}
            >
              {currentStep === 1 ? 'Hủy' : 'Trở lại'}
            </button>

            {currentStep < 3 ? (
              <button
                type="button"
                onClick={handleNext}
                className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition"
              >
                Tiếp tục
              </button>
            ) : (
              <button
                type="submit"
                disabled={saving}
                className="px-6 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg transition disabled:opacity-50"
              >
                {saving ? 'Đang tạo...' : 'Hoàn tất'}
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}

// Customer Details Modal Component  
function CustomerDetailsModal({ customer, user, onClose, onUpdate }: any) {
  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto p-6">
        <h2 className="text-2xl font-bold mb-6">Chi tiết khách hàng</h2>
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-6">
            <div>
              <h3 className="font-semibold mb-2">Thông tin cá nhân</h3>
              <div className="space-y-2 text-sm">
                <p><span className="font-medium">Họ tên:</span> {customer.user.fullName}</p>
                <p><span className="font-medium">Email:</span> {customer.user.email}</p>
                <p><span className="font-medium">SĐT:</span> {customer.user.phone}</p>
              </div>
            </div>
            {customer.member && (
              <div>
                <h3 className="font-semibold mb-2">Thông tin thành viên</h3>
                <div className="space-y-2 text-sm">
                  <p><span className="font-medium">Trạng thái:</span> {getStatusText(customer.member.status)}</p>
                  <p><span className="font-medium">Ngày sinh:</span> {customer.member.dateOfBirth ? formatDate(customer.member.dateOfBirth) : '-'}</p>
                  <p><span className="font-medium">Địa chỉ:</span> {customer.member.addressLine || '-'}</p>
                </div>
              </div>
            )}
          </div>
        </div>
        <div className="mt-6 flex justify-end">
          <button
            onClick={onClose}
            className="px-6 py-2 bg-gray-600 hover:bg-gray-700 text-white rounded-lg transition"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
}

