/**
 * Shared Member Card View Component
 * Displays E-Card with consistent styling across Customer, Staff, and Public pages
 */

import { MembershipCard } from '../../../lib/types';
import { formatDate, getCardBgClass } from '../../../lib/utils/helpers';

interface MemberCardViewProps {
  card: MembershipCard;
  userName?: string;
  userPhone?: string;
  showDetails?: boolean; // Whether to show expiry dates
}

export function MemberCardView({ 
  card, 
  userName, 
  userPhone,
  showDetails = true 
}: MemberCardViewProps) {
  
  return (
    <div
      className={`
        ${getCardBgClass(card.cardType?.name)}
        text-white rounded-2xl shadow-2xl p-6 aspect-[1.6/1]
        flex flex-col justify-between
      `}
    >
      {/* Header */}
      <div>
        <p className="text-sm opacity-80 mb-1">ZOZ Loyalty</p>
        <p className="text-2xl font-bold">{card.cardType?.name || 'Default'}</p>
      </div>

      {/* User Info */}
      <div>
        <p className="text-lg font-semibold mb-1">{userName}</p>
        <p className="text-sm opacity-90">{userPhone}</p>
        {card.cardNumber && (
          <p className="text-sm opacity-90 mt-2 font-mono">{card.cardNumber}</p>
        )}
      </div>

      {/* Footer with dates */}
      {showDetails && (
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs opacity-80">Thành viên từ</p>
            <p className="text-sm font-medium">
              {formatDate(card.createdAt).split('/').slice(1).join('/')}
            </p>
          </div>
          {card.expiresAt && (
            <div className="text-right">
              <p className="text-xs opacity-80">Hết hạn</p>
              <p className="text-sm font-medium">
                {formatDate(card.expiresAt).split('/').slice(1).join('/')}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

