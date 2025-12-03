'use client';

/**
 * Customer Card Page - Membership card display and request
 * Adapts the E-Card flow from draw-fe to loyalty card context
 */

import { useEffect, useState } from 'react';
import QRCode from 'react-qr-code';
import { useAuth } from '../../../../lib/auth-context';
import {
  getMemberProfile,
  getMembershipCard,
  getCardTypes,
  getActiveBranches,
  requestMembershipCard,
} from '../../../../lib/api/customer';
import { Member, MembershipCard, CardType, Branch } from '../../../../lib/types';
import { getStatusText, getStatusColor, formatCurrency, formatDate, copyToClipboard } from '../../../../lib/utils/helpers';
import { MemberCardView } from '../../../components/card/MemberCardView';

export default function CardPage() {
  const { user } = useAuth();
  const [member, setMember] = useState<Member | null>(null);
  const [card, setCard] = useState<MembershipCard | null>(null);
  const [cardTypes, setCardTypes] = useState<CardType[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [loading, setLoading] = useState(true);
  const [requesting, setRequesting] = useState(false);
  const [selectedCardTypeId, setSelectedCardTypeId] = useState<string>('');
  const [selectedBranchId, setSelectedBranchId] = useState<string>('');
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [copySuccess, setCopySuccess] = useState(false);

  useEffect(() => {
    if (user) {
      loadData();
    }
  }, [user]);

  async function loadData() {
    if (!user) return;

    try {
      const [memberData, cardTypesData, branchesData] = await Promise.all([
        getMemberProfile(user.id),
        getCardTypes(),
        getActiveBranches(),
      ]);

      setMember(memberData);
      setCardTypes(cardTypesData);
      setBranches(branchesData);

      // Set default card type
      const defaultType = cardTypesData.find(ct => ct.isDefault);
      if (defaultType) {
        setSelectedCardTypeId(defaultType.id);
      }

      // Set default branch (first active branch)
      if (branchesData.length > 0) {
        setSelectedBranchId(branchesData[0].id);
      }

      if (memberData) {
        const cardData = await getMembershipCard(memberData.id);
        setCard(cardData);
      }
    } catch (error) {
      console.error('Error loading card data:', error);
    } finally {
      setLoading(false);
    }
  }

  async function handleRequestCard() {
    if (!member) {
      setMessage({ type: 'error', text: 'Vui lòng trở thành thành viên trước' });
      return;
    }

    if (member.status !== 'ACTIVE') {
      setMessage({ type: 'error', text: 'Chỉ thành viên đang hoạt động mới có thể đăng ký thẻ' });
      return;
    }

    if (!selectedBranchId) {
      setMessage({ type: 'error', text: 'Vui lòng chọn chi nhánh phát hành thẻ' });
      return;
    }

    if (!user) {
      setMessage({ type: 'error', text: 'Phiên đăng nhập không hợp lệ' });
      return;
    }

    setRequesting(true);
    setMessage(null);

    try {
      const newCard = await requestMembershipCard(
        member.id,
        selectedCardTypeId,
        selectedBranchId,
        user.id
      );
      setCard(newCard);
      
      const selectedBranch = branches.find(b => b.id === selectedBranchId);
      setMessage({
        type: 'success',
        text: `Yêu cầu phát hành thẻ đã được gửi đến chi nhánh ${selectedBranch?.name}. Nhân viên sẽ xử lý trong thời gian sớm nhất.`,
      });
    } catch (error: any) {
      setMessage({
        type: 'error',
        text: error.message || 'Không thể gửi yêu cầu phát hành thẻ',
      });
    } finally {
      setRequesting(false);
    }
  }

  async function handleCopyLink() {
    if (!card) return;
    
    const link = `${window.location.origin}/card-public/${card.alias}`;
    const success = await copyToClipboard(link);
    
    if (success) {
      setCopySuccess(true);
      setTimeout(() => setCopySuccess(false), 2000);
    }
  }

  function handleViewCard() {
    if (!card) return;
    const url = `${window.location.origin}/card-public/${card.alias}`;
    window.open(url, '_blank');
  }

  function getCardUrl(): string {
    if (!card || typeof window === 'undefined') return '';
    return `${window.location.origin}/card-public/${card.alias}`;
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
      <h1 className="text-3xl font-bold text-gray-900 mb-8">Thẻ thành viên</h1>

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

      {!card ? (
        <div>
          {/* No card yet - show card types */}
          <div className="bg-white rounded-xl shadow-md p-6 mb-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-2">Bạn chưa có thẻ thành viên</h2>
            <p className="text-gray-600 mb-6">
              Chọn chi nhánh và hạng thẻ phù hợp, sau đó gửi yêu cầu phát hành thẻ. Nhân viên chi nhánh sẽ phê duyệt và phát hành thẻ cho bạn.
            </p>

            {/* Branch Selection */}
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Chi nhánh phát hành thẻ *
              </label>
              <select
                value={selectedBranchId}
                onChange={(e) => setSelectedBranchId(e.target.value)}
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none"
              >
                {branches.map((branch) => (
                  <option key={branch.id} value={branch.id}>
                    {branch.name} - {branch.address}
                  </option>
                ))}
              </select>
              <p className="text-sm text-gray-500 mt-1">
                📍 Chọn chi nhánh gần bạn nhất để được hỗ trợ tốt hơn
              </p>
            </div>

            {/* Card types */}
            <div className="space-y-4 mb-6">
              {cardTypes.map((cardType) => (
                <label
                  key={cardType.id}
                  className={`
                    flex items-start p-4 border-2 rounded-lg cursor-pointer transition
                    ${selectedCardTypeId === cardType.id ? 'border-green-600 bg-green-50' : 'border-gray-200 hover:border-gray-300'}
                  `}
                >
                  <input
                    type="radio"
                    name="cardType"
                    value={cardType.id}
                    checked={selectedCardTypeId === cardType.id}
                    onChange={(e) => setSelectedCardTypeId(e.target.value)}
                    className="mt-1 h-4 w-4 text-green-600 focus:ring-green-500"
                  />
                  <div className="ml-3 flex-1">
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="text-lg font-semibold text-gray-900">{cardType.name}</h3>
                      {cardType.isDefault && (
                        <span className="px-2 py-1 bg-blue-100 text-blue-700 text-xs font-medium rounded">
                          Miễn phí
                        </span>
                      )}
                    </div>
                    {cardType.description && (
                      <p className="text-sm text-gray-600 mb-2">{cardType.description}</p>
                    )}
                    <div className="flex items-center space-x-6 text-sm text-gray-700">
                      <div>
                        <span className="font-medium">Phí phát hành:</span>{' '}
                        {formatCurrency(cardType.issueFee)}
                      </div>
                      <div>
                        <span className="font-medium">Phí thường niên:</span>{' '}
                        {formatCurrency(cardType.annualFee)}
                        {cardType.annualFee > 0 && '/năm'}
                      </div>
                    </div>
                  </div>
                </label>
              ))}
            </div>

            {member && member.status === 'ACTIVE' ? (
              <button
                onClick={handleRequestCard}
                disabled={requesting}
                className="w-full bg-green-600 hover:bg-green-700 text-white px-6 py-3 rounded-lg font-semibold transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {requesting ? 'Đang gửi yêu cầu...' : 'Gửi yêu cầu phát hành thẻ'}
              </button>
            ) : (
              <div className="text-center p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                <p className="text-yellow-800 text-sm">
                  {!member
                    ? 'Vui lòng đăng ký thành viên trước khi đăng ký thẻ'
                    : 'Chỉ thành viên đang hoạt động mới có thể đăng ký thẻ'}
                </p>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div>
          {/* Has card - show E-Card preview */}
          <div className="bg-white rounded-xl shadow-md p-6 mb-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-6">Thẻ của bạn</h2>

            {/* E-Card Display - Using shared component */}
            <div className="max-w-md mx-auto mb-6">
              <MemberCardView
                card={card}
                userName={user?.fullName}
                userPhone={user?.phone}
                showDetails={true}
              />
            </div>

            {/* Card info */}
            <div className="space-y-4">
              <div className="flex items-center justify-between py-3 border-b">
                <span className="text-gray-600">Trạng thái</span>
                <span
                  className={`
                    px-3 py-1 rounded-full text-sm font-medium
                    ${getStatusColor(card.status) === 'green' ? 'bg-green-100 text-green-700' : ''}
                    ${getStatusColor(card.status) === 'yellow' ? 'bg-yellow-100 text-yellow-700' : ''}
                    ${getStatusColor(card.status) === 'red' ? 'bg-red-100 text-red-700' : ''}
                    ${getStatusColor(card.status) === 'gray' ? 'bg-gray-100 text-gray-700' : ''}
                  `}
                >
                  {getStatusText(card.status)}
                </span>
              </div>

              <div className="flex items-center justify-between py-3 border-b">
                <span className="text-gray-600">Ngày phát hành</span>
                <span className="font-medium">{formatDate(card.createdAt)}</span>
              </div>

              {card.expiresAt && (
                <div className="flex items-center justify-between py-3 border-b">
                  <span className="text-gray-600">Ngày hết hạn</span>
                  <span className="font-medium">{formatDate(card.expiresAt)}</span>
                </div>
              )}

              <div className="flex items-center justify-between py-3 border-b">
                <span className="text-gray-600">Liên kết thẻ</span>
                <div className="flex items-center space-x-3">
                  <button
                    onClick={handleCopyLink}
                    className="text-green-600 hover:text-green-700 font-medium text-sm flex items-center space-x-1"
                  >
                    <span>{copySuccess ? 'Đã sao chép!' : 'Sao chép liên kết'}</span>
                    <span>📋</span>
                  </button>
                  <button
                    onClick={handleViewCard}
                    className="text-blue-600 hover:text-blue-700 font-medium text-sm flex items-center space-x-1"
                  >
                    <span>Xem thẻ</span>
                    <span>🔗</span>
                  </button>
                </div>
              </div>
            </div>

            {/* QR Code - Real implementation */}
            <div className="mt-6 p-6 bg-gradient-to-br from-gray-50 to-gray-100 border border-gray-200 rounded-xl text-center">
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Mã QR thẻ thành viên</h3>
              <p className="text-sm text-gray-600 mb-4">
                Quét mã này để xem thẻ của bạn hoặc xuất trình cho nhân viên
              </p>
              
              <div className="inline-block bg-white p-4 rounded-lg shadow-md">
                {getCardUrl() && (
                  <QRCode 
                    value={getCardUrl()} 
                    size={180}
                    level="H"
                    className="mx-auto"
                  />
                )}
              </div>
              
              <p className="text-xs text-gray-500 mt-4 break-all px-4">
                {getCardUrl()}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

