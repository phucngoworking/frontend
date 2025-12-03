/**
 * Public API - For public-facing E-Card pages (no auth required)
 */

import { MembershipCard, User, Member, CardType } from '../types';
import { getFromStorage, STORAGE_KEYS } from './storage';

/**
 * Get public card by alias
 * Returns the card with hydrated user, member, and cardType data
 * Only returns ACTIVE cards for security
 */
export async function getPublicCardByAlias(
    alias: string
): Promise<MembershipCard | null> {
    const cards = await getFromStorage<MembershipCard>(STORAGE_KEYS.MEMBERSHIP_CARDS);
    const members = await getFromStorage<Member>(STORAGE_KEYS.MEMBERS);
    const users = await getFromStorage<User>(STORAGE_KEYS.USERS);
    const cardTypes = await getFromStorage<CardType>(STORAGE_KEYS.CARD_TYPES);

    // Find card by alias
    const card = cards.find(c => c.alias === alias);

    // Only return ACTIVE cards
    if (!card || card.status !== 'ACTIVE') {
        return null;
    }

    // Hydrate with member
    const member = members.find(m => m.id === card.memberId);
    if (!member) {
        return null;
    }

    // Hydrate with user
    const user = users.find(u => u.id === member.userId);
    if (!user) {
        return null;
    }

    // Hydrate with card type
    const cardType = cardTypes.find(ct => ct.id === card.cardTypeId);

    return {
        ...card,
        cardType,
        member: {
            ...member,
            user,
        } as any, // Type assertion needed to add user to Member object
    };
}

