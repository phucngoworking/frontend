/**
 * Customer API - Fake implementation for customer operations
 * In production, these would call actual FastAPI backend endpoints
 */

import {
    Member,
    MembershipCard,
    CardType,
    PointBalance,
    PointTransaction,
    ActivityLog,
    Branch,
} from '../types';
import { getFromStorage, saveToStorage, STORAGE_KEYS } from './storage';
import { generateId, generateAlias } from '../utils/helpers';

/**
 * Get member profile by user ID
 */
export async function getMemberProfile(userId: string): Promise<Member | null> {
    const members = await getFromStorage<Member>(STORAGE_KEYS.MEMBERS);
    return members.find(m => m.userId === userId) || null;
}

/**
 * Create or update member profile
 */
export async function createOrUpdateMemberProfile(
    userId: string,
    data: Partial<Member>
): Promise<Member> {
    const members = await getFromStorage<Member>(STORAGE_KEYS.MEMBERS);
    const existingIndex = members.findIndex(m => m.userId === userId);

    if (existingIndex >= 0) {
        // Update existing
        members[existingIndex] = {
            ...members[existingIndex],
            ...data,
        };
        await saveToStorage(STORAGE_KEYS.MEMBERS, members);
        return members[existingIndex];
    } else {
        // Create new
        const newMember: Member = {
            id: generateId(),
            userId,
            dateOfBirth: data.dateOfBirth || null,
            gender: data.gender || null,
            addressLine: data.addressLine || null,
            ward: data.ward || null,
            cityProvince: data.cityProvince || null,
            status: 'PENDING', // Default status
            createdAt: new Date().toISOString(),
        };

        members.push(newMember);
        await saveToStorage(STORAGE_KEYS.MEMBERS, members);
        return newMember;
    }
}

/**
 * Get all card types
 */
export async function getCardTypes(): Promise<CardType[]> {
    return await getFromStorage<CardType>(STORAGE_KEYS.CARD_TYPES);
}

/**
 * Get all active branches (for branch selection when requesting card)
 */
export async function getActiveBranches(): Promise<Branch[]> {
    const branches = await getFromStorage<Branch>(STORAGE_KEYS.BRANCHES);
    return branches.filter(b => b.isActive);
}

/**
 * Get membership card by member ID
 */
export async function getMembershipCard(memberId: string): Promise<MembershipCard | null> {
    const cards = await getFromStorage<MembershipCard>(STORAGE_KEYS.MEMBERSHIP_CARDS);
    const card = cards.find(c => c.memberId === memberId);

    if (!card) return null;

    // Hydrate with card type
    const cardTypes = await getCardTypes();
    const cardType = cardTypes.find(ct => ct.id === card.cardTypeId);

    return {
        ...card,
        cardType,
    };
}

/**
 * Request a membership card with branch selection
 */
export async function requestMembershipCard(
    memberId: string,
    requestedCardTypeId: string,
    branchId: string,
    userId: string
): Promise<MembershipCard> {
    const cards = await getFromStorage<MembershipCard>(STORAGE_KEYS.MEMBERSHIP_CARDS);

    // Check if card already exists for this member
    if (cards.find(c => c.memberId === memberId)) {
        throw new Error('Thành viên đã có thẻ');
    }

    // Get card types
    const cardTypes = await getCardTypes();
    const selectedCardType = cardTypes.find(ct => ct.id === requestedCardTypeId);

    if (!selectedCardType) {
        throw new Error('Loại thẻ không hợp lệ');
    }

    // Get member to generate alias
    const members = await getFromStorage<Member>(STORAGE_KEYS.MEMBERS);
    const member = members.find(m => m.id === memberId);

    const alias = member
        ? generateAlias(member.userId)
        : generateAlias('member');

    const newCard: MembershipCard = {
        id: generateId(),
        memberId,
        cardTypeId: selectedCardType.id,
        issuedBranchId: branchId, // Set the branch that will handle approval
        alias,
        status: 'PENDING_APPROVAL', // Waiting for branch staff approval
        createdAt: new Date().toISOString(),
        createdByUserId: userId,
        cardType: selectedCardType,
    };

    cards.push(newCard);
    await saveToStorage(STORAGE_KEYS.MEMBERSHIP_CARDS, cards);

    // Initialize point balance
    await initializePointBalance(newCard.id, memberId);

    return newCard;
}

/**
 * Initialize point balance for a new card
 */
async function initializePointBalance(
    membershipCardId: string,
    memberId: string
): Promise<void> {
    const balances = await getFromStorage<PointBalance>(STORAGE_KEYS.POINT_BALANCES);

    const newBalance: PointBalance = {
        membershipCardId,
        memberId,
        totalEarned: 0,
        totalRedeemed: 0,
        balance: 0,
        updatedAt: new Date().toISOString(),
    };

    balances.push(newBalance);
    await saveToStorage(STORAGE_KEYS.POINT_BALANCES, balances);
}

/**
 * Get point balance for a card
 */
export async function getPointBalance(cardId: string): Promise<PointBalance | null> {
    const balances = await getFromStorage<PointBalance>(STORAGE_KEYS.POINT_BALANCES);
    return balances.find(b => b.membershipCardId === cardId) || null;
}

/**
 * Get point transactions for a card
 */
export async function getPointTransactions(cardId: string): Promise<PointTransaction[]> {
    const transactions = await getFromStorage<PointTransaction>(STORAGE_KEYS.POINT_TRANSACTIONS);
    return transactions
        .filter(t => t.membershipCardId === cardId)
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

/**
 * Get activity logs for a user
 */
export async function getActivityLogs(userId: string): Promise<ActivityLog[]> {
    const logs = await getFromStorage<ActivityLog>(STORAGE_KEYS.ACTIVITY_LOGS);
    return logs
        .filter(l => l.userId === userId)
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .slice(0, 50); // Return last 50 logs
}

/**
 * Add activity log
 */
export async function addActivityLog(
    userId: string,
    action: string,
    description: string
): Promise<void> {
    const logs = await getFromStorage<ActivityLog>(STORAGE_KEYS.ACTIVITY_LOGS);

    const newLog: ActivityLog = {
        id: generateId(),
        userId,
        action,
        description,
        createdAt: new Date().toISOString(),
    };

    logs.push(newLog);
    await saveToStorage(STORAGE_KEYS.ACTIVITY_LOGS, logs);
}

