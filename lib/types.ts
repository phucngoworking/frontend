/**
 * TypeScript type definitions for E-Loyalty Card system
 * These types align loosely with the backend schema but simplified for frontend use
 */

export type UserRole = 'ADMIN' | 'STAFF' | 'CUSTOMER';

export interface User {
    id: string;
    email: string;
    phone: string;
    fullName: string;
    role: UserRole;
    branchId?: string | null; // only for STAFF
    isActive: boolean;
    createdAt: string;
}

export type MemberStatus = 'PENDING' | 'ACTIVE' | 'SUSPENDED' | 'REJECTED';

export interface Member {
    id: string;
    userId: string;
    dateOfBirth?: string | null;
    gender?: string | null;
    addressLine?: string | null;
    ward?: string | null;
    cityProvince?: string | null;
    status: MemberStatus;
    createdAt: string;
}

export type CardStatus =
    | 'PENDING_APPROVAL'
    | 'ACTIVE'
    | 'SUSPENDED'
    | 'EXPIRED'
    | 'CANCELLED';

export interface CardType {
    id: string;
    name: string; // 'Default', 'Gold', 'VIP'
    description?: string;
    tierLevel: number;
    issueFee: number;
    annualFee: number;
    currencyCode: string; // 'VND'
    validityMonths?: number | null;
    isDefault: boolean;
    isActive: boolean;
    createdAt: string;
}

export interface MembershipCard {
    id: string;
    memberId: string;
    cardTypeId: string;
    issuedBranchId?: string | null;
    cardNumber?: string | null;
    alias: string;
    nfcTagUid?: string | null;
    status: CardStatus;
    issuedAt?: string | null;
    expiresAt?: string | null;
    lastRenewedAt?: string | null;
    createdAt: string;
    createdByUserId?: string | null;

    // hydrated fields for UI:
    cardType?: CardType;
    member?: Member;
}

export type PointDirection = 'EARN' | 'REDEEM';

export interface PointTransaction {
    id: string;
    membershipCardId: string;
    memberId: string;
    branchId?: string | null;
    direction: PointDirection;
    sourceType: string; // 'PURCHASE','MANUAL_ADJUST','REFUND',...
    sourceRef?: string | null;
    amount?: number | null;
    points: number; // positive or negative
    description?: string | null;
    createdByUserId?: string | null;
    createdAt: string;
}

export interface PointBalance {
    membershipCardId: string;
    memberId: string;
    totalEarned: number;
    totalRedeemed: number;
    balance: number;
    updatedAt: string;
}

export interface ActivityLog {
    id: string;
    userId: string;
    action: string;
    description: string;
    createdAt: string;
}

export interface Branch {
    id: string;
    name: string;
    code: string;
    address?: string;
    city?: string;
    phone?: string;
    isActive: boolean;
    createdAt: string;
}

export interface AuditLog {
    id: string;
    actorUserId: string;
    actorRole: UserRole;
    action: string;
    entityType: string; // 'MEMBER', 'CARD', 'POINTS', 'USER'
    entityId: string;
    changes?: any;
    description: string;
    branchId?: string | null;
    createdAt: string;
}

// Card Fee types matching backend schema
export type CardFeeType = 'ISSUE' | 'ANNUAL' | 'UPGRADE' | 'REPLACEMENT' | 'OTHER';
export type CardFeeStatus = 'PENDING' | 'PAID' | 'WAIVED' | 'CANCELLED';

export interface CardFeeTransaction {
    id: string;
    membershipCardId: string;
    branchId?: string | null;
    type: CardFeeType;
    amount: number;
    currencyCode: string;
    dueDate?: string | null;
    paidAt?: string | null;
    status: CardFeeStatus;
    description?: string | null;
    createdByUserId?: string | null;
    createdAt: string;

    // hydrated fields for UI:
    membershipCard?: MembershipCard;
    branch?: Branch;
}

// Extended types for staff operations
export interface CustomerWithDetails {
    user: User;
    member?: Member;
    card?: MembershipCard;
    pointBalance?: PointBalance;
}

// Order types for Sapo integration
export type OrderStatus = 'pending' | 'confirmed' | 'paid' | 'completed' | 'cancelled' | 'refunded';

export interface OrderLineItem {
    id: string;
    name: string;
    quantity: number;
    price: number;
    subtotal: number;
}

export interface OrderCustomer {
    name: string;
    phone: string;
    email?: string;
}

export interface Order {
    order_code: string;
    status: OrderStatus;
    total_amount: number;
    created_at: string;
    branch_name?: string;
    customer: OrderCustomer;
    line_items?: OrderLineItem[];
}

