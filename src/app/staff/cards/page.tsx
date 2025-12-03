'use client';

/**
 * Staff Cards Management Page - Approve card requests and issue cards
 */

import { useState, useEffect } from 'react';
import useSWR from 'swr';
import { useAuth } from '../../../../lib/auth-context';
import { 
  searchCustomers, 
  issueCard, 
  listPendingCardsForBranch, 
  approveCardRequest,
  cancelCardRequest 
} from '../../../../lib/api/staff';
import { getCardTypes } from '../../../../lib/api/customer';
import { CustomerWithDetails, CardType, MembershipCard } from '../../../../lib/types';
import { generateAlias, getStatusText, getStatusColor, formatDate, getCardBgClass } from '../../../../lib/utils/helpers';
import { showSuccess, showError, showWarning, showInfo } from '../../../../lib/ui/toast';

export default function StaffCardsPage() {
  const { user } = useAuth();
  const [keyword, setKeyword] = useState('');
  const [searchResults, setSearchResults] = useState<CustomerWithDetails[]>([]);
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerWithDetails | null>(null);
  const [selectedPendingCard, setSelectedPendingCard] = useState<any>(null);
  const [searching, setSearching] = useState(false);
  const [showIssueModal, setShowIssueModal] = useState(false);
  const [showApproveModal, setShowApproveModal] = useState(false);

  // Fetch pending card requests for this branch
  const { data: pendingCards, mutate: mutatePendingCards, isLoading: loadingPending } = useSWR(
    user?.branchId ? ['pending-cards', user.branchId] : null,
    () => listPendingCardsForBranch(user!.branchId!)
  );

  async function handleSearch() {
    if (!keyword.trim()) return;

    setSearching(true);
    try {
      const results = await searchCustomers(keyword);
      // Filter only active members without cards
      const eligible = results.filter(r => r.member?.status === 'ACTIVE' && !r.card);
      setSearchResults(eligible);
      if (eligible.length === 0) {
        showInfo('Không tìm thấy thành viên hợp lệ chưa có thẻ');
      }
    } catch (error: any) {
      showError(error.message || 'Lỗi khi tìm kiếm');
    } finally {
      setSearching(false);
    }
  }

  function openIssueModal(customer: CustomerWithDetails) {
    setSelectedCustomer(customer);
    setShowIssueModal(true);
  }

  function openApproveModal(card: any) {
    setSelectedPendingCard(card);
    setShowApproveModal(true);
  }

  async function handleCancelRequest(cardId: string) {
    if (!user?.branchId) return;
    
    const reason = prompt('Lý do hủy yêu cầu:');
    if (!reason) return;

    try {
      await cancelCardRequest(cardId, reason, user.id, user.branchId);
      mutatePendingCards();
      showSuccess('Đã hủy yêu cầu phát hành thẻ');
    } catch (error: any) {
      showError(error.message || 'Lỗi khi hủy yêu cầu');
    }
  }

  return (
    <div className="max-w-7xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Quản lý thẻ thành viên</h1>
        <p className="text-gray-600 mt-2">Phê duyệt yêu cầu và phát hành thẻ thành viên</p>
      </div>

      {/* Pending Card Requests Section */}
      <div className="bg-white rounded-xl shadow-md p-6 mb-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold text-gray-900">Yêu cầu thẻ chờ duyệt</h2>
          <span className="px-3 py-1 bg-yellow-100 text-yellow-800 rounded-full text-sm font-medium">
            {pendingCards?.length || 0} yêu cầu
          </span>
        </div>

        {loadingPending ? (
          <div className="text-center py-8 text-gray-500">Đang tải...</div>
        ) : pendingCards && pendingCards.length > 0 ? (
          <div className="space-y-4">
            {pendingCards.map((card: any) => (
              <div 
                key={card.id} 
                className="border-2 border-yellow-200 bg-yellow-50 rounded-lg p-4 hover:border-yellow-300 transition"
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3 mb-2">
                      <h3 className="text-lg font-semibold text-gray-900">
                        {card.member?.user?.fullName}
                      </h3>
                      <span className="px-2 py-1 bg-yellow-100 text-yellow-700 text-xs font-medium rounded">
                        Chờ phê duyệt
                      </span>
                      <span className="px-2 py-1 bg-blue-100 text-blue-700 text-xs font-medium rounded">
                        {card.cardType?.name}
                      </span>
                    </div>
                    <div className="text-sm text-gray-600 space-y-1">
                      <p>📞 {card.member?.user?.phone}</p>
                      <p>📧 {card.member?.user?.email}</p>
                      <p>📅 Yêu cầu lúc: {formatDate(card.createdAt)}</p>
                      <p>🆔 Alias: <code className="bg-white px-2 py-0.5 rounded">{card.alias}</code></p>
                    </div>
                  </div>
                  <div className="flex flex-col space-y-2 ml-4">
                    <button
                      onClick={() => openApproveModal(card)}
                      className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white font-semibold rounded-lg transition"
                    >
                      ✅ Phê duyệt & phát hành
                    </button>
                    <button
                      onClick={() => handleCancelRequest(card.id)}
                      className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-semibold rounded-lg transition"
                    >
                      ❌ Hủy yêu cầu
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8 text-gray-500">
            Không có yêu cầu thẻ chờ duyệt
          </div>
        )}
      </div>

      {/* Search for Members to Issue Cards */}
      <div className="bg-white rounded-xl shadow-md p-6 mb-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Phát hành thẻ mới</h2>
        <div className="flex gap-4">
          <input
            type="text"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
            placeholder="Tìm thành viên chưa có thẻ (SĐT, Email, Tên)..."
            className="flex-1 px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
          />
          <button
            onClick={handleSearch}
            disabled={searching}
            className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg transition disabled:opacity-50"
          >
            {searching ? 'Đang tìm...' : 'Tìm kiếm'}
          </button>
        </div>

        {/* Search Results */}
        {searchResults.length > 0 && (
          <div className="mt-4 space-y-3">
            {searchResults.map((customer) => (
              <div key={customer.user.id} className="flex items-center justify-between p-4 border-2 border-gray-200 rounded-lg hover:border-blue-500 transition">
                <div>
                  <p className="font-semibold text-gray-900">{customer.user.fullName}</p>
                  <p className="text-sm text-gray-600">{customer.user.phone} • {customer.user.email}</p>
                  <span className="inline-block mt-1 px-2 py-1 bg-green-100 text-green-700 text-xs font-medium rounded">
                    Thành viên ACTIVE
                  </span>
                </div>
                <button
                  onClick={() => openIssueModal(customer)}
                  className="px-6 py-2 bg-green-600 hover:bg-green-700 text-white font-semibold rounded-lg transition"
                >
                  Phát hành thẻ
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Info Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-xl shadow-md p-6 text-center">
          <div className="text-4xl mb-2">💳</div>
          <p className="text-2xl font-bold text-gray-900">Phát hành thẻ</p>
          <p className="text-sm text-gray-600 mt-2">Tạo thẻ mới cho thành viên</p>
        </div>

        <div className="bg-white rounded-xl shadow-md p-6 text-center">
          <div className="text-4xl mb-2">⬆️</div>
          <p className="text-2xl font-bold text-gray-900">Nâng cấp</p>
          <p className="text-sm text-gray-600 mt-2">Nâng cấp hạng thẻ</p>
        </div>

        <div className="bg-white rounded-xl shadow-md p-6 text-center">
          <div className="text-4xl mb-2">🔄</div>
          <p className="text-2xl font-bold text-gray-900">Gia hạn</p>
          <p className="text-sm text-gray-600 mt-2">Gia hạn thời hạn thẻ</p>
        </div>
      </div>

      {/* Approve Card Modal */}
      {showApproveModal && selectedPendingCard && (
        <ApproveCardModal
          card={selectedPendingCard}
          user={user}
          onClose={() => {
            setShowApproveModal(false);
            setSelectedPendingCard(null);
          }}
          onSuccess={() => {
            setShowApproveModal(false);
            setSelectedPendingCard(null);
            mutatePendingCards();
            showSuccess('Phê duyệt thẻ thành công!');
          }}
        />
      )}

      {/* Issue Card Modal */}
      {showIssueModal && selectedCustomer && (
        <IssueCardModal
          customer={selectedCustomer}
          user={user}
          onClose={() => {
            setShowIssueModal(false);
            setSelectedCustomer(null);
            setSearchResults([]);
          }}
          onSuccess={() => {
            setShowIssueModal(false);
            setSelectedCustomer(null);
            setSearchResults([]);
            showSuccess('Phát hành thẻ thành công!');
          }}
        />
      )}
    </div>
  );
}

// Approve Card Modal Component
function ApproveCardModal({ card, user, onClose, onSuccess }: any) {
  const [approving, setApproving] = useState(false);

  // Lock body scroll when modal is open
  useEffect(() => {
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, []);

  async function handleApprove() {
    if (!user?.branchId) return;

    setApproving(true);
    try {
      await approveCardRequest({
        cardId: card.id,
        staffId: user.id,
        branchId: user.branchId,
      });
      onSuccess();
    } catch (error: any) {
      showError(error.message || 'Lỗi khi phê duyệt thẻ');
    } finally {
      setApproving(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl max-w-3xl w-full max-h-[90vh] overflow-y-auto p-6">
        <h2 className="text-2xl font-bold mb-6">Phê duyệt & phát hành thẻ thành viên</h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          {/* Customer Info */}
          <div>
            <h3 className="font-semibold mb-3">Thông tin khách hàng</h3>
            <div className="space-y-2 text-sm">
              <p><span className="font-medium">Họ tên:</span> {card.member?.user?.fullName}</p>
              <p><span className="font-medium">SĐT:</span> {card.member?.user?.phone}</p>
              <p><span className="font-medium">Email:</span> {card.member?.user?.email}</p>
              <p><span className="font-medium">Loại thẻ:</span> {card.cardType?.name}</p>
              <p><span className="font-medium">Alias:</span> <code className="bg-gray-100 px-2 py-1 rounded">{card.alias}</code></p>
            </div>
          </div>

          {/* Card Preview */}
          <div>
            <h3 className="font-semibold mb-3">Xem trước thẻ</h3>
            {card.cardType && (
              <div
                className={`
                  ${getCardBgClass(card.cardType.name)}
                  text-white rounded-xl shadow-lg p-4 aspect-[1.6/1]
                  flex flex-col justify-between
                `}
              >
                <div>
                  <p className="text-xs opacity-80">E-Loyalty Card</p>
                  <p className="text-lg font-bold">{card.cardType.name}</p>
                </div>
                <div>
                  <p className="text-sm font-semibold">{card.member?.user?.fullName}</p>
                  <p className="text-xs opacity-90">{card.member?.user?.phone}</p>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs opacity-80">Sẽ tự động tạo số thẻ</span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Info Notice */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
          <h4 className="font-semibold text-blue-900 mb-2">🔄 Tự động tạo thông tin thẻ</h4>
          <ul className="text-sm text-blue-800 space-y-1">
            <li>• <strong>Số thẻ:</strong> Hệ thống sẽ tự động tạo theo định dạng <code className="bg-blue-100 px-1 rounded">ZOZ00012345</code></li>
            <li>• <strong>NFC UID:</strong> Hệ thống sẽ tự động tạo mã định danh duy nhất</li>
            <li>• Sau khi phê duyệt, thẻ sẽ chuyển sang trạng thái <strong>ACTIVE</strong></li>
          </ul>
        </div>

        <div className="mt-6 flex justify-end space-x-4">
          <button
            onClick={onClose}
            disabled={approving}
            className="px-6 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition"
          >
            Hủy
          </button>
          <button
            onClick={handleApprove}
            disabled={approving}
            className="px-6 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg transition disabled:opacity-50"
          >
            {approving ? 'Đang phê duyệt...' : '✅ Phê duyệt & phát hành'}
          </button>
        </div>
      </div>
    </div>
  );
}

// Issue Card Modal Component
function IssueCardModal({ customer, user, onClose, onSuccess }: any) {
  const [cardTypes, setCardTypes] = useState<CardType[]>([]);
  const [selectedCardTypeId, setSelectedCardTypeId] = useState('');
  const [alias, setAlias] = useState('');
  const [nfcTagUid, setNfcTagUid] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [issuing, setIssuing] = useState(false);

  // Lock body scroll when modal is open
  useEffect(() => {
    document.body.style.overflow = 'hidden';
    loadCardTypes();
    return () => {
      document.body.style.overflow = '';
    };
  }, []);

  async function loadCardTypes() {
    try {
      const types = await getCardTypes();
      setCardTypes(types);
      const defaultType = types.find(t => t.isDefault);
      if (defaultType) {
        setSelectedCardTypeId(defaultType.id);
      }
      // Generate alias from user phone
      setAlias(generateAlias(customer.user.phone));
    } catch (error) {
      console.error('Error loading card types:', error);
    }
  }

  async function handleIssue() {
    if (!selectedCardTypeId || !alias.trim()) {
      showWarning('Vui lòng chọn loại thẻ và nhập alias');
      return;
    }

    if (!user?.branchId || !customer.member) return;

    setIssuing(true);
    try {
      await issueCard({
        memberId: customer.member.id,
        cardTypeId: selectedCardTypeId,
        alias: alias.trim(),
        nfcTagUid: nfcTagUid.trim() || undefined,
        cardNumber: cardNumber.trim() || undefined,
        staffId: user.id,
        branchId: user.branchId,
      });
      onSuccess();
    } catch (error: any) {
      showError(error.message || 'Lỗi khi phát hành thẻ');
    } finally {
      setIssuing(false);
    }
  }

  const selectedCardType = cardTypes.find(t => t.id === selectedCardTypeId);

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl max-w-3xl w-full max-h-[90vh] overflow-y-auto p-6">
        <h2 className="text-2xl font-bold mb-6">Phát hành thẻ thành viên</h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          {/* Customer Info */}
          <div>
            <h3 className="font-semibold mb-3">Thông tin khách hàng</h3>
            <div className="space-y-2 text-sm">
              <p><span className="font-medium">Họ tên:</span> {customer.user.fullName}</p>
              <p><span className="font-medium">SĐT:</span> {customer.user.phone}</p>
              <p><span className="font-medium">Email:</span> {customer.user.email}</p>
            </div>
          </div>

          {/* Card Preview */}
          <div>
            <h3 className="font-semibold mb-3">Xem trước thẻ</h3>
            {selectedCardType && (
              <div
                className={`
                  ${getCardBgClass(selectedCardType.name)}
                  text-white rounded-xl shadow-lg p-4 aspect-[1.6/1]
                  flex flex-col justify-between
                `}
              >
                <div>
                  <p className="text-xs opacity-80">E-Loyalty Card</p>
                  <p className="text-lg font-bold">{selectedCardType.name}</p>
                </div>
                <div>
                  <p className="text-sm font-semibold">{customer.user.fullName}</p>
                  <p className="text-xs opacity-90">{customer.user.phone}</p>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs opacity-80">ACTIVE</span>
                  {cardNumber && <span className="text-xs font-mono">{cardNumber}</span>}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Form */}
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Loại thẻ *</label>
            <select
              value={selectedCardTypeId}
              onChange={(e) => setSelectedCardTypeId(e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
            >
              {cardTypes.map(type => (
                <option key={type.id} value={type.id}>
                  {type.name} - Phát hành: {type.issueFee.toLocaleString('vi-VN')}đ, Phí năm: {type.annualFee.toLocaleString('vi-VN')}đ
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Alias (định danh duy nhất) *</label>
            <input
              type="text"
              value={alias}
              onChange={(e) => setAlias(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
              placeholder="vd: nguyen-van-a-123"
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
            />
            <p className="text-xs text-gray-500 mt-1">Chỉ cho phép chữ thường, số và dấu gạch ngang</p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">NFC Tag UID (tùy chọn)</label>
              <input
                type="text"
                value={nfcTagUid}
                onChange={(e) => setNfcTagUid(e.target.value)}
                placeholder="04:A1:B2:C3..."
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Số thẻ (tùy chọn)</label>
              <input
                type="text"
                value={cardNumber}
                onChange={(e) => setCardNumber(e.target.value)}
                placeholder="ELC-12345"
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>
          </div>
        </div>

        <div className="mt-6 flex justify-end space-x-4">
          <button
            onClick={onClose}
            disabled={issuing}
            className="px-6 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition"
          >
            Hủy
          </button>
          <button
            onClick={handleIssue}
            disabled={issuing}
            className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition disabled:opacity-50"
          >
            {issuing ? 'Đang phát hành...' : 'Phát hành thẻ'}
          </button>
        </div>
      </div>
    </div>
  );
}

