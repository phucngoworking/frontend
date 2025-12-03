'use client';

/**
 * Public E-Card Page
 * Accessible via /c/[alias] for QR code scanning
 * No authentication required
 */

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { getPublicCardByAlias } from '../../../../lib/api/public';
import { MembershipCard } from '../../../../lib/types';
import { MemberCardView } from '../../../components/card/MemberCardView';
import { getStatusText, getStatusColor, formatDate, copyToClipboard } from '../../../../lib/utils/helpers';

export default function PublicCardPage() {
  const params = useParams();
  const alias = params.alias as string;
  
  const [card, setCard] = useState<MembershipCard | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copySuccess, setCopySuccess] = useState(false);

  useEffect(() => {
    async function loadCard() {
      try {
        const cardData = await getPublicCardByAlias(alias);
        
        if (!cardData) {
          setError('Thẻ không tồn tại hoặc không còn hiệu lực');
        } else {
          setCard(cardData);
        }
      } catch (err) {
        console.error('Error loading card:', err);
        setError('Không thể tải thông tin thẻ');
      } finally {
        setLoading(false);
      }
    }

    if (alias) {
      loadCard();
    }
  }, [alias]);

  async function handleCopyLink() {
    const url = window.location.href;
    const success = await copyToClipboard(url);
    
    if (success) {
      setCopySuccess(true);
      setTimeout(() => setCopySuccess(false), 2000);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 to-slate-100">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-green-600 mx-auto mb-4"></div>
          <p className="text-gray-600 text-lg">Đang tải thẻ thành viên...</p>
        </div>
      </div>
    );
  }

  if (error || !card) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 to-slate-100 p-4">
        <div className="bg-white rounded-2xl shadow-xl p-8 max-w-md w-full text-center">
          <div className="mb-6">
            <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="text-4xl">❌</span>
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Thẻ không hợp lệ</h2>
            <p className="text-gray-600">
              {error || 'Thẻ không tồn tại hoặc không còn hiệu lực.'}
            </p>
          </div>
          <a
            href="/"
            className="inline-block bg-green-600 hover:bg-green-700 text-white px-6 py-3 rounded-lg font-semibold transition"
          >
            Về trang chủ
          </a>
        </div>
      </div>
    );
  }

  // Extract user info from hydrated card
  const userName = (card.member as any)?.user?.fullName || 'Thành viên';
  const userPhone = (card.member as any)?.user?.phone || '';

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-4xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-bold text-gray-900">E-Loyalty Card</h1>
              <p className="text-sm text-gray-600">Thẻ thành viên điện tử</p>
            </div>
            <div className="flex items-center space-x-2">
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
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-4 py-8">
        {/* Card Display */}
        <div className="bg-white rounded-2xl shadow-xl p-8 mb-6">
          <div className="max-w-md mx-auto mb-8">
            <MemberCardView
              card={card}
              userName={userName}
              userPhone={userPhone}
              showDetails={true}
            />
          </div>

          {/* Card Details */}
          <div className="border-t pt-6 space-y-4">
            <div className="flex items-center justify-between py-3 border-b">
              <span className="text-gray-600">Loại thẻ</span>
              <span className="font-semibold text-gray-900">{card.cardType?.name || 'Default'}</span>
            </div>

            <div className="flex items-center justify-between py-3 border-b">
              <span className="text-gray-600">Ngày phát hành</span>
              <span className="font-medium text-gray-900">{formatDate(card.createdAt)}</span>
            </div>

            {card.expiresAt && (
              <div className="flex items-center justify-between py-3 border-b">
                <span className="text-gray-600">Ngày hết hạn</span>
                <span className="font-medium text-gray-900">{formatDate(card.expiresAt)}</span>
              </div>
            )}

            <div className="flex items-center justify-between py-3">
              <span className="text-gray-600">Mã thẻ</span>
              <code className="text-sm bg-gray-100 px-3 py-1 rounded font-mono text-gray-800">
                {card.cardNumber}
              </code>
            </div>
          </div>
        </div>

        {/* Instructions */}
        <div className="bg-gradient-to-r from-green-50 to-blue-50 rounded-xl p-6 border border-green-200">
          <div className="flex items-start space-x-4">
            <span className="text-3xl">💳</span>
            <div className="flex-1">
              <h3 className="font-semibold text-gray-900 mb-2">
                Quét mã này để nhân viên xác nhận thẻ thành viên của bạn
              </h3>
              <p className="text-sm text-gray-600 mb-4">
                Xuất trình thẻ này tại quầy hoặc chia sẻ liên kết để tích/sử dụng điểm thưởng.
              </p>
              <button
                onClick={handleCopyLink}
                className="inline-flex items-center space-x-2 bg-white hover:bg-gray-50 text-gray-900 px-4 py-2 rounded-lg font-medium transition border border-gray-300 shadow-sm"
              >
                <span>{copySuccess ? '✅ Đã sao chép!' : '📋 Sao chép liên kết thẻ'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Footer info */}
        <div className="mt-6 text-center text-sm text-gray-500">
          <p>Thẻ này chỉ dùng cho mục đích xác minh thành viên</p>
        </div>
      </main>
    </div>
  );
}

