'use client';

/**
 * Card Type Management Page
 */

import { useState } from 'react';
import useSWR from 'swr';
import { useAuth } from '../../../../lib/auth-context';
import {
  listCardTypes,
  createCardType,
  updateCardType,
  setDefaultCardType,
  toggleCardTypeActive,
} from '../../../../lib/api/admin';
import { CardType } from '../../../../lib/types';
import { formatCurrency } from '../../../../lib/utils/helpers';

export default function CardTypesPage() {
  const { user } = useAuth();
  const { data: cardTypes, mutate, isLoading } = useSWR('admin-card-types', listCardTypes);

  const [showModal, setShowModal] = useState(false);
  const [editingCardType, setEditingCardType] = useState<CardType | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    tierLevel: 1,
    issueFee: 0,
    annualFee: 0,
    validityMonths: 12,
    isDefault: false,
  });
  const [saving, setSaving] = useState(false);

  const handleCreate = () => {
    setEditingCardType(null);
    setFormData({
      name: '',
      description: '',
      tierLevel: 1,
      issueFee: 0,
      annualFee: 0,
      validityMonths: 12,
      isDefault: false,
    });
    setShowModal(true);
  };

  const handleEdit = (cardType: CardType) => {
    setEditingCardType(cardType);
    setFormData({
      name: cardType.name,
      description: cardType.description || '',
      tierLevel: cardType.tierLevel,
      issueFee: cardType.issueFee,
      annualFee: cardType.annualFee,
      validityMonths: cardType.validityMonths || 12,
      isDefault: cardType.isDefault,
    });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    setSaving(true);
    try {
      if (editingCardType) {
        await updateCardType(editingCardType.id, formData, user.id);
      } else {
        await createCardType(formData, user.id);
      }
      mutate();
      setShowModal(false);
    } catch (error: any) {
      alert(error.message || 'Có lỗi xảy ra');
    } finally {
      setSaving(false);
    }
  };

  const handleSetDefault = async (cardTypeId: string) => {
    if (!user) return;
    if (!confirm('Đặt loại thẻ này làm mặc định?')) return;

    try {
      await setDefaultCardType(cardTypeId, user.id);
      mutate();
    } catch (error: any) {
      alert(error.message || 'Có lỗi xảy ra');
    }
  };

  const handleToggleActive = async (cardTypeId: string) => {
    if (!user) return;
    if (!confirm('Thay đổi trạng thái loại thẻ này?')) return;

    try {
      await toggleCardTypeActive(cardTypeId, user.id);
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
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Quản lý loại thẻ</h1>
          <p className="text-gray-600 mt-2">Quản lý các loại thẻ thành viên (Default, Gold, VIP...)</p>
        </div>
        <button
          onClick={handleCreate}
          className="px-6 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition font-medium"
        >
          + Tạo loại thẻ mới
        </button>
      </div>

      {/* Card Types Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {!cardTypes || cardTypes.length === 0 ? (
          <div className="col-span-full text-center py-12 bg-white rounded-xl shadow-md">
            <p className="text-gray-500">Chưa có loại thẻ nào</p>
          </div>
        ) : (
          cardTypes.map((cardType) => (
            <div
              key={cardType.id}
              className={`bg-white rounded-xl shadow-md p-6 border-2 ${
                cardType.isDefault ? 'border-purple-500' : 'border-transparent'
              }`}
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex-1">
                  <h3 className="text-xl font-bold text-gray-900">{cardType.name}</h3>
                  {cardType.isDefault && (
                    <span className="inline-block mt-1 px-2 py-1 text-xs font-medium bg-purple-100 text-purple-800 rounded-full">
                      Mặc định
                    </span>
                  )}
                </div>
                <div className="text-2xl">
                  {cardType.name === 'VIP' ? '💎' : cardType.name === 'Gold' ? '🥇' : '🎴'}
                </div>
              </div>

              <p className="text-sm text-gray-600 mb-4 min-h-[40px]">
                {cardType.description || 'Không có mô tả'}
              </p>

              <div className="space-y-2 mb-4">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Cấp độ:</span>
                  <span className="font-medium">{cardType.tierLevel}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Phí phát hành:</span>
                  <span className="font-medium text-green-600">
                    {formatCurrency(cardType.issueFee)}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Phí hàng năm:</span>
                  <span className="font-medium text-orange-600">
                    {formatCurrency(cardType.annualFee)}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Thời hạn:</span>
                  <span className="font-medium">
                    {cardType.validityMonths ? `${cardType.validityMonths} tháng` : 'Vô thời hạn'}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between mb-4">
                <span className="text-sm text-gray-600">Trạng thái:</span>
                {cardType.isActive ? (
                  <span className="px-2 py-1 text-xs font-medium bg-green-100 text-green-800 rounded-full">
                    Hoạt động
                  </span>
                ) : (
                  <span className="px-2 py-1 text-xs font-medium bg-red-100 text-red-800 rounded-full">
                    Vô hiệu hóa
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => handleEdit(cardType)}
                  className="px-4 py-2 text-sm bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition"
                >
                  Chỉnh sửa
                </button>
                {!cardType.isDefault && (
                  <button
                    onClick={() => handleSetDefault(cardType.id)}
                    className="px-4 py-2 text-sm bg-purple-100 text-purple-700 rounded-lg hover:bg-purple-200 transition"
                  >
                    Đặt mặc định
                  </button>
                )}
                <button
                  onClick={() => handleToggleActive(cardType.id)}
                  className={`px-4 py-2 text-sm rounded-lg transition ${
                    cardType.isActive
                      ? 'bg-red-100 text-red-700 hover:bg-red-200'
                      : 'bg-green-100 text-green-700 hover:bg-green-200'
                  } ${cardType.isDefault ? '' : 'col-span-2'}`}
                >
                  {cardType.isActive ? 'Vô hiệu hóa' : 'Kích hoạt'}
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Create/Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-8 max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">
              {editingCardType ? 'Chỉnh sửa loại thẻ' : 'Tạo loại thẻ mới'}
            </h2>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Tên loại thẻ <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                  placeholder="Gold"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Mô tả
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                  placeholder="Thẻ thành viên Gold với nhiều ưu đãi"
                  rows={3}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Cấp độ <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={formData.tierLevel}
                    onChange={(e) => setFormData({ ...formData, tierLevel: parseInt(e.target.value) })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Thời hạn (tháng)
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={formData.validityMonths || ''}
                    onChange={(e) => setFormData({ ...formData, validityMonths: parseInt(e.target.value) || 0 })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                    placeholder="12"
                  />
                  <p className="text-xs text-gray-500 mt-1">Để trống = vô thời hạn</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Phí phát hành (VNĐ) <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={formData.issueFee}
                    onChange={(e) => setFormData({ ...formData, issueFee: parseInt(e.target.value) })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                    placeholder="150000"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Phí hàng năm (VNĐ) <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={formData.annualFee}
                    onChange={(e) => setFormData({ ...formData, annualFee: parseInt(e.target.value) })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                    placeholder="50000"
                  />
                </div>
              </div>

              <div className="flex items-center">
                <input
                  type="checkbox"
                  id="isDefault"
                  checked={formData.isDefault}
                  onChange={(e) => setFormData({ ...formData, isDefault: e.target.checked })}
                  className="w-4 h-4 text-purple-600 border-gray-300 rounded focus:ring-purple-500"
                />
                <label htmlFor="isDefault" className="ml-2 text-sm text-gray-700">
                  Đặt làm loại thẻ mặc định
                </label>
              </div>

              <div className="flex space-x-4 pt-4">
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 px-6 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition font-medium disabled:opacity-50"
                >
                  {saving ? 'Đang lưu...' : editingCardType ? 'Cập nhật' : 'Tạo mới'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="flex-1 px-6 py-3 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition font-medium"
                >
                  Hủy
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

