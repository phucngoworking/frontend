/**
 * Staff API - Operations for STAFF role
 * All operations are scoped to staff's branch
 */

import {
    User,
    Member,
    MembershipCard,
    CardType,
    PointTransaction,
    PointBalance,
    Branch,
    AuditLog,
    CustomerWithDetails,
} from '../types';
import { getFromStorage, saveToStorage, STORAGE_KEYS } from './storage';
import { generateId, generateCardNumber, generateNfcTagUid } from '../utils/helpers';

/**
 * Initialize branches if not exists
 */
export async function initializeBranches(): Promise<void> {
    const branches = await getFromStorage<Branch>(STORAGE_KEYS.BRANCHES);

    if (branches.length === 0) {
        const defaultBranches: Branch[] = [
            {
                id: generateId(),
                name: 'Chi nhánh Quận 1',
                code: 'Q1',
                address: '123 Nguyễn Huệ, Phường Bến Nghé, Quận 1',
                city: 'TP. Hồ Chí Minh',
                phone: '0281234567',
                isActive: true,
                createdAt: new Date().toISOString(),
            },
            {
                id: generateId(),
                name: 'Chi nhánh Quận 3',
                code: 'Q3',
                address: '456 Võ Văn Tần, Phường 5, Quận 3',
                city: 'TP. Hồ Chí Minh',
                phone: '0281234568',
                isActive: true,
                createdAt: new Date().toISOString(),
            },
            {
                id: generateId(),
                name: 'Chi nhánh Hà Nội',
                code: 'HN',
                address: '789 Hoàn Kiếm, Phường Hàng Trống',
                city: 'Hà Nội',
                phone: '0241234569',
                isActive: true,
                createdAt: new Date().toISOString(),
            },
        ];

        await saveToStorage(STORAGE_KEYS.BRANCHES, defaultBranches);
    }
}

/**
 * Get all branches
 */
export async function getAllBranches(): Promise<Branch[]> {
    return await getFromStorage<Branch>(STORAGE_KEYS.BRANCHES);
}

/**
 * Get branch by ID
 */
export async function getBranchById(branchId: string): Promise<Branch | null> {
    const branches = await getFromStorage<Branch>(STORAGE_KEYS.BRANCHES);
    return branches.find(b => b.id === branchId) || null;
}

/**
 * Add audit log entry
 */
async function addAuditLog(log: Omit<AuditLog, 'id' | 'createdAt'>): Promise<void> {
    const logs = await getFromStorage<AuditLog>(STORAGE_KEYS.AUDIT_LOGS);

    const newLog: AuditLog = {
        ...log,
        id: generateId(),
        createdAt: new Date().toISOString(),
    };

    logs.push(newLog);
    await saveToStorage(STORAGE_KEYS.AUDIT_LOGS, logs);
}

// ==================== CUSTOMER & MEMBER OPERATIONS ====================

/**
 * Search customers by keyword (phone, email, or name)
 */
export async function searchCustomers(keyword: string): Promise<CustomerWithDetails[]> {
    const users = await getFromStorage<User>(STORAGE_KEYS.USERS);
    const members = await getFromStorage<Member>(STORAGE_KEYS.MEMBERS);
    const cards = await getFromStorage<MembershipCard>(STORAGE_KEYS.MEMBERSHIP_CARDS);
    const balances = await getFromStorage<PointBalance>(STORAGE_KEYS.POINT_BALANCES);
    const cardTypes = await getFromStorage<CardType>(STORAGE_KEYS.CARD_TYPES);

    const searchTerm = keyword.toLowerCase().trim();

    // Filter customers
    const matchedUsers = users.filter(u =>
        u.role === 'CUSTOMER' &&
        (u.phone.toLowerCase().includes(searchTerm) ||
            u.email.toLowerCase().includes(searchTerm) ||
            u.fullName.toLowerCase().includes(searchTerm))
    );

    // Build complete customer details
    const results: CustomerWithDetails[] = matchedUsers.map(user => {
        const member = members.find(m => m.userId === user.id);
        const card = member ? cards.find(c => c.memberId === member.id) : undefined;
        const pointBalance = card ? balances.find(b => b.membershipCardId === card.id) : undefined;

        // Hydrate card with card type
        if (card) {
            card.cardType = cardTypes.find(ct => ct.id === card.cardTypeId);
        }

        return {
            user,
            member,
            card,
            pointBalance,
        };
    });

    return results;
}

/**
 * Search customer/card by NFC UID or card alias
 */
export async function findCustomerByNfc(nfcOrAlias: string): Promise<CustomerWithDetails | null> {
    const users = await getFromStorage<User>(STORAGE_KEYS.USERS);
    const members = await getFromStorage<Member>(STORAGE_KEYS.MEMBERS);
    const cards = await getFromStorage<MembershipCard>(STORAGE_KEYS.MEMBERSHIP_CARDS);
    const balances = await getFromStorage<PointBalance>(STORAGE_KEYS.POINT_BALANCES);
    const cardTypes = await getFromStorage<CardType>(STORAGE_KEYS.CARD_TYPES);

    const searchValue = nfcOrAlias.trim();

    // Find card by NFC UID or alias
    const matchedCard = cards.find(c =>
        (c.nfcTagUid && c.nfcTagUid === searchValue) ||
        c.alias === searchValue
    );

    if (!matchedCard) {
        return null;
    }

    // Get member and user
    const member = members.find(m => m.id === matchedCard.memberId);
    if (!member) {
        return null;
    }

    const user = users.find(u => u.id === member.userId);
    if (!user) {
        return null;
    }

    // Get point balance
    const pointBalance = balances.find(b => b.membershipCardId === matchedCard.id);

    // Hydrate card with card type
    matchedCard.cardType = cardTypes.find(ct => ct.id === matchedCard.cardTypeId);

    return {
        user,
        member,
        card: matchedCard,
        pointBalance,
    };
}

/**
 * Create new customer and member at store
 */
export async function createCustomerAndMember(payload: {
    fullName: string;
    email: string;
    phone: string;
    password: string;
    dateOfBirth?: string;
    gender?: string;
    addressLine?: string;
    ward?: string;
    cityProvince?: string;
    staffId: string;
    branchId: string;
}): Promise<{ user: User; member: Member }> {
    const users = await getFromStorage<User>(STORAGE_KEYS.USERS);
    const members = await getFromStorage<Member>(STORAGE_KEYS.MEMBERS);

    // Check if email or phone already exists
    if (users.find(u => u.email === payload.email)) {
        throw new Error('Email đã được sử dụng');
    }

    if (users.find(u => u.phone === payload.phone)) {
        throw new Error('Số điện thoại đã được sử dụng');
    }

    // Create user
    const newUser: any = {
        id: generateId(),
        email: payload.email,
        phone: payload.phone,
        fullName: payload.fullName,
        role: 'CUSTOMER',
        isActive: true,
        createdAt: new Date().toISOString(),
        password: payload.password, // Store password (demo only)
    };

    users.push(newUser);
    await saveToStorage(STORAGE_KEYS.USERS, users);

    // Create member (auto ACTIVE when created by staff)
    const newMember: Member = {
        id: generateId(),
        userId: newUser.id,
        dateOfBirth: payload.dateOfBirth || null,
        gender: payload.gender || null,
        addressLine: payload.addressLine || null,
        ward: payload.ward || null,
        cityProvince: payload.cityProvince || null,
        status: 'ACTIVE', // Auto-approved by staff
        createdAt: new Date().toISOString(),
    };

    members.push(newMember);
    await saveToStorage(STORAGE_KEYS.MEMBERS, members);

    // Add audit log
    await addAuditLog({
        actorUserId: payload.staffId,
        actorRole: 'STAFF',
        action: 'CREATE_CUSTOMER_MEMBER',
        entityType: 'MEMBER',
        entityId: newMember.id,
        description: `Tạo khách hàng và thành viên: ${newUser.fullName}`,
        branchId: payload.branchId,
    });

    const { password, ...userWithoutPassword } = newUser;
    return { user: userWithoutPassword, member: newMember };
}

/**
 * Create customer, member, and card in one flow (wizard)
 * This is used by staff at the counter for streamlined registration
 */
export interface CreateCustomerMemberCardPayload {
    fullName: string;
    phone: string;
    email?: string;
    dateOfBirth?: string | null;
    gender?: string | null;
    addressLine?: string | null;
    ward?: string | null;
    cityProvince?: string | null;
    cardTypeId?: string; // optional, fallback to default card type
    staffId: string;
    branchId: string;
}

export async function createCustomerMemberAndCard(
    payload: CreateCustomerMemberCardPayload
): Promise<CustomerWithDetails> {
    const users = await getFromStorage<User>(STORAGE_KEYS.USERS);
    const members = await getFromStorage<Member>(STORAGE_KEYS.MEMBERS);
    const cards = await getFromStorage<MembershipCard>(STORAGE_KEYS.MEMBERSHIP_CARDS);
    const cardTypes = await getFromStorage<CardType>(STORAGE_KEYS.CARD_TYPES);
    const balances = await getFromStorage<PointBalance>(STORAGE_KEYS.POINT_BALANCES);

    // 1. Validate uniqueness of phone and email
    if (users.find(u => u.phone === payload.phone)) {
        throw new Error('Số điện thoại đã tồn tại trong hệ thống. Vui lòng sử dụng chức năng tìm kiếm.');
    }

    if (payload.email && users.find(u => u.email === payload.email)) {
        throw new Error('Email đã được sử dụng');
    }

    // 2. Create User
    const newUser: any = {
        id: generateId(),
        email: payload.email || `${payload.phone}@temp.local`, // Fallback email if not provided
        phone: payload.phone,
        fullName: payload.fullName,
        role: 'CUSTOMER',
        branchId: null,
        isActive: true,
        createdAt: new Date().toISOString(),
        password: 'default123', // Demo password
    };

    users.push(newUser);
    await saveToStorage(STORAGE_KEYS.USERS, users);

    // 3. Create Member (auto ACTIVE when created by staff)
    const newMember: Member = {
        id: generateId(),
        userId: newUser.id,
        dateOfBirth: payload.dateOfBirth || null,
        gender: payload.gender || null,
        addressLine: payload.addressLine || null,
        ward: payload.ward || null,
        cityProvince: payload.cityProvince || null,
        status: 'ACTIVE', // Auto-approved by staff
        createdAt: new Date().toISOString(),
    };

    members.push(newMember);
    await saveToStorage(STORAGE_KEYS.MEMBERS, members);

    // 4. Determine card type (use provided or find default)
    let cardType: CardType | undefined;
    if (payload.cardTypeId) {
        cardType = cardTypes.find(ct => ct.id === payload.cardTypeId);
    }
    if (!cardType) {
        cardType = cardTypes.find(ct => ct.isDefault);
    }
    if (!cardType) {
        throw new Error('Không tìm thấy loại thẻ hợp lệ');
    }

    // 5. Generate unique alias for card
    const { generateAlias } = await import('../utils/helpers');
    let alias = generateAlias(payload.fullName);

    // Ensure alias is unique
    let counter = 1;
    while (cards.find(c => c.alias === alias)) {
        alias = `${generateAlias(payload.fullName)}-${counter}`;
        counter++;
    }

    // 6. Calculate expiry date if validity period exists
    let expiresAt: string | null = null;
    if (cardType.validityMonths) {
        const now = new Date();
        now.setMonth(now.getMonth() + cardType.validityMonths);
        expiresAt = now.toISOString();
    }

    // 7. Create MembershipCard
    const newCard: MembershipCard = {
        id: generateId(),
        memberId: newMember.id,
        cardTypeId: cardType.id,
        issuedBranchId: payload.branchId,
        cardNumber: null, // Not assigned yet
        alias,
        nfcTagUid: null, // E-Card initially has no NFC
        status: 'ACTIVE', // Staff can issue directly as ACTIVE
        issuedAt: new Date().toISOString(),
        expiresAt,
        createdAt: new Date().toISOString(),
        createdByUserId: payload.staffId,
        cardType,
    };

    cards.push(newCard);
    await saveToStorage(STORAGE_KEYS.MEMBERSHIP_CARDS, cards);

    // 8. Initialize point balance
    const newBalance: PointBalance = {
        membershipCardId: newCard.id,
        memberId: newMember.id,
        totalEarned: 0,
        totalRedeemed: 0,
        balance: 0,
        updatedAt: new Date().toISOString(),
    };

    balances.push(newBalance);
    await saveToStorage(STORAGE_KEYS.POINT_BALANCES, balances);

    // 9. Add audit log
    await addAuditLog({
        actorUserId: payload.staffId,
        actorRole: 'STAFF',
        action: 'STAFF_CREATE_CUSTOMER_MEMBER_CARD',
        entityType: 'MEMBER',
        entityId: newMember.id,
        description: `Tạo khách hàng, thành viên và thẻ: ${newUser.fullName}`,
        branchId: payload.branchId,
    });

    // 10. Return CustomerWithDetails
    const { password, ...userWithoutPassword } = newUser;
    return {
        user: userWithoutPassword,
        member: newMember,
        card: newCard,
        pointBalance: newBalance,
    };
}

/**
 * Update member profile
 */
export async function updateMember(
    memberId: string,
    payload: Partial<Member>,
    staffId: string,
    branchId: string
): Promise<Member> {
    const members = await getFromStorage<Member>(STORAGE_KEYS.MEMBERS);
    const index = members.findIndex(m => m.id === memberId);

    if (index === -1) {
        throw new Error('Không tìm thấy thành viên');
    }

    const oldMember = { ...members[index] };
    members[index] = { ...members[index], ...payload };

    await saveToStorage(STORAGE_KEYS.MEMBERS, members);

    // Add audit log
    await addAuditLog({
        actorUserId: staffId,
        actorRole: 'STAFF',
        action: 'UPDATE_MEMBER',
        entityType: 'MEMBER',
        entityId: memberId,
        changes: { old: oldMember, new: members[index] },
        description: `Cập nhật hồ sơ thành viên`,
        branchId,
    });

    return members[index];
}

/**
 * Approve member (PENDING -> ACTIVE)
 */
export async function approveMember(
    memberId: string,
    staffId: string,
    branchId: string
): Promise<Member> {
    const members = await getFromStorage<Member>(STORAGE_KEYS.MEMBERS);
    const member = members.find(m => m.id === memberId);

    if (!member) {
        throw new Error('Không tìm thấy thành viên');
    }

    if (member.status !== 'PENDING') {
        throw new Error('Chỉ có thể phê duyệt thành viên đang chờ duyệt');
    }

    member.status = 'ACTIVE';
    await saveToStorage(STORAGE_KEYS.MEMBERS, members);

    // Add audit log
    await addAuditLog({
        actorUserId: staffId,
        actorRole: 'STAFF',
        action: 'APPROVE_MEMBER',
        entityType: 'MEMBER',
        entityId: memberId,
        description: `Phê duyệt thành viên`,
        branchId,
    });

    return member;
}

/**
 * Reject member (PENDING -> REJECTED)
 */
export async function rejectMember(
    memberId: string,
    reason: string,
    staffId: string,
    branchId: string
): Promise<Member> {
    const members = await getFromStorage<Member>(STORAGE_KEYS.MEMBERS);
    const member = members.find(m => m.id === memberId);

    if (!member) {
        throw new Error('Không tìm thấy thành viên');
    }

    if (member.status !== 'PENDING') {
        throw new Error('Chỉ có thể từ chối thành viên đang chờ duyệt');
    }

    member.status = 'REJECTED';
    await saveToStorage(STORAGE_KEYS.MEMBERS, members);

    // Add audit log
    await addAuditLog({
        actorUserId: staffId,
        actorRole: 'STAFF',
        action: 'REJECT_MEMBER',
        entityType: 'MEMBER',
        entityId: memberId,
        description: `Từ chối thành viên. Lý do: ${reason}`,
        branchId,
    });

    return member;
}

/**
 * Suspend member
 */
export async function suspendMember(
    memberId: string,
    reason: string,
    staffId: string,
    branchId: string
): Promise<Member> {
    const members = await getFromStorage<Member>(STORAGE_KEYS.MEMBERS);
    const member = members.find(m => m.id === memberId);

    if (!member) {
        throw new Error('Không tìm thấy thành viên');
    }

    member.status = 'SUSPENDED';
    await saveToStorage(STORAGE_KEYS.MEMBERS, members);

    // Add audit log
    await addAuditLog({
        actorUserId: staffId,
        actorRole: 'STAFF',
        action: 'SUSPEND_MEMBER',
        entityType: 'MEMBER',
        entityId: memberId,
        description: `Tạm khóa thành viên. Lý do: ${reason}`,
        branchId,
    });

    return member;
}

/**
 * Get all pending members (for approval page)
 */
export async function getPendingMembers(): Promise<Array<Member & { user: User }>> {
    const members = await getFromStorage<Member>(STORAGE_KEYS.MEMBERS);
    const users = await getFromStorage<User>(STORAGE_KEYS.USERS);

    const pendingMembers = members.filter(m => m.status === 'PENDING');

    return pendingMembers.map(member => {
        const user = users.find(u => u.id === member.userId)!;
        return { ...member, user };
    });
}

// ==================== CARD OPERATIONS ====================

/**
 * Issue new membership card
 */
export async function issueCard(payload: {
    memberId: string;
    cardTypeId: string;
    alias: string;
    nfcTagUid?: string;
    cardNumber?: string;
    staffId: string;
    branchId: string;
}): Promise<MembershipCard> {
    const cards = await getFromStorage<MembershipCard>(STORAGE_KEYS.MEMBERSHIP_CARDS);
    const cardTypes = await getFromStorage<CardType>(STORAGE_KEYS.CARD_TYPES);
    const balances = await getFromStorage<PointBalance>(STORAGE_KEYS.POINT_BALANCES);

    // Check if card already exists
    if (cards.find(c => c.memberId === payload.memberId)) {
        throw new Error('Thành viên đã có thẻ');
    }

    // Check if alias is unique
    if (cards.find(c => c.alias === payload.alias)) {
        throw new Error('Alias đã được sử dụng');
    }

    const cardType = cardTypes.find(ct => ct.id === payload.cardTypeId);
    if (!cardType) {
        throw new Error('Loại thẻ không hợp lệ');
    }

    // Calculate expiry date if validity period exists
    let expiresAt: string | null = null;
    if (cardType.validityMonths) {
        const now = new Date();
        now.setMonth(now.getMonth() + cardType.validityMonths);
        expiresAt = now.toISOString();
    }

    const newCard: MembershipCard = {
        id: generateId(),
        memberId: payload.memberId,
        cardTypeId: payload.cardTypeId,
        issuedBranchId: payload.branchId,
        cardNumber: payload.cardNumber || null,
        alias: payload.alias,
        nfcTagUid: payload.nfcTagUid || null,
        status: 'ACTIVE', // Staff can issue directly as ACTIVE
        issuedAt: new Date().toISOString(),
        expiresAt,
        createdAt: new Date().toISOString(),
        createdByUserId: payload.staffId,
        cardType,
    };

    cards.push(newCard);
    await saveToStorage(STORAGE_KEYS.MEMBERSHIP_CARDS, cards);

    // Initialize point balance
    const newBalance: PointBalance = {
        membershipCardId: newCard.id,
        memberId: payload.memberId,
        totalEarned: 0,
        totalRedeemed: 0,
        balance: 0,
        updatedAt: new Date().toISOString(),
    };

    balances.push(newBalance);
    await saveToStorage(STORAGE_KEYS.POINT_BALANCES, balances);

    // Add audit log
    await addAuditLog({
        actorUserId: payload.staffId,
        actorRole: 'STAFF',
        action: 'ISSUE_CARD',
        entityType: 'CARD',
        entityId: newCard.id,
        description: `Phát hành thẻ ${cardType.name}`,
        branchId: payload.branchId,
    });

    return newCard;
}

/**
 * Upgrade card tier
 */
export async function upgradeCard(
    cardId: string,
    newCardTypeId: string,
    staffId: string,
    branchId: string
): Promise<MembershipCard> {
    const cards = await getFromStorage<MembershipCard>(STORAGE_KEYS.MEMBERSHIP_CARDS);
    const cardTypes = await getFromStorage<CardType>(STORAGE_KEYS.CARD_TYPES);

    const card = cards.find(c => c.id === cardId);
    if (!card) {
        throw new Error('Không tìm thấy thẻ');
    }

    const newCardType = cardTypes.find(ct => ct.id === newCardTypeId);
    if (!newCardType) {
        throw new Error('Loại thẻ không hợp lệ');
    }

    const oldCardType = cardTypes.find(ct => ct.id === card.cardTypeId);

    // Update card type
    card.cardTypeId = newCardTypeId;
    card.cardType = newCardType;

    await saveToStorage(STORAGE_KEYS.MEMBERSHIP_CARDS, cards);

    // Add audit log
    await addAuditLog({
        actorUserId: staffId,
        actorRole: 'STAFF',
        action: 'UPGRADE_CARD',
        entityType: 'CARD',
        entityId: cardId,
        description: `Nâng cấp thẻ từ ${oldCardType?.name} lên ${newCardType.name}`,
        branchId,
    });

    return card;
}

/**
 * Renew card (extend expiry date)
 */
export async function renewCard(
    cardId: string,
    staffId: string,
    branchId: string
): Promise<MembershipCard> {
    const cards = await getFromStorage<MembershipCard>(STORAGE_KEYS.MEMBERSHIP_CARDS);
    const cardTypes = await getFromStorage<CardType>(STORAGE_KEYS.CARD_TYPES);

    const card = cards.find(c => c.id === cardId);
    if (!card) {
        throw new Error('Không tìm thấy thẻ');
    }

    const cardType = cardTypes.find(ct => ct.id === card.cardTypeId);
    if (!cardType || !cardType.validityMonths) {
        throw new Error('Thẻ không có thời hạn sử dụng');
    }

    // Extend expiry date
    const now = new Date();
    now.setMonth(now.getMonth() + cardType.validityMonths);
    card.expiresAt = now.toISOString();
    card.lastRenewedAt = new Date().toISOString();

    await saveToStorage(STORAGE_KEYS.MEMBERSHIP_CARDS, cards);

    // Add audit log
    await addAuditLog({
        actorUserId: staffId,
        actorRole: 'STAFF',
        action: 'RENEW_CARD',
        entityType: 'CARD',
        entityId: cardId,
        description: `Gia hạn thẻ`,
        branchId,
    });

    return card;
}

/**
 * Suspend card
 */
export async function suspendCard(
    cardId: string,
    reason: string,
    staffId: string,
    branchId: string
): Promise<MembershipCard> {
    const cards = await getFromStorage<MembershipCard>(STORAGE_KEYS.MEMBERSHIP_CARDS);
    const card = cards.find(c => c.id === cardId);

    if (!card) {
        throw new Error('Không tìm thấy thẻ');
    }

    card.status = 'SUSPENDED';
    await saveToStorage(STORAGE_KEYS.MEMBERSHIP_CARDS, cards);

    // Add audit log
    await addAuditLog({
        actorUserId: staffId,
        actorRole: 'STAFF',
        action: 'SUSPEND_CARD',
        entityType: 'CARD',
        entityId: cardId,
        description: `Tạm khóa thẻ. Lý do: ${reason}`,
        branchId,
    });

    return card;
}

/**
 * Cancel card
 */
export async function cancelCard(
    cardId: string,
    reason: string,
    staffId: string,
    branchId: string
): Promise<MembershipCard> {
    const cards = await getFromStorage<MembershipCard>(STORAGE_KEYS.MEMBERSHIP_CARDS);
    const card = cards.find(c => c.id === cardId);

    if (!card) {
        throw new Error('Không tìm thấy thẻ');
    }

    card.status = 'CANCELLED';
    await saveToStorage(STORAGE_KEYS.MEMBERSHIP_CARDS, cards);

    // Add audit log
    await addAuditLog({
        actorUserId: staffId,
        actorRole: 'STAFF',
        action: 'CANCEL_CARD',
        entityType: 'CARD',
        entityId: cardId,
        description: `Hủy thẻ. Lý do: ${reason}`,
        branchId,
    });

    return card;
}

/**
 * List pending card requests for a branch
 */
export async function listPendingCardsForBranch(branchId: string): Promise<Array<MembershipCard & { member?: { userId: string; user?: User } }>> {
    const cards = await getFromStorage<MembershipCard>(STORAGE_KEYS.MEMBERSHIP_CARDS);
    const cardTypes = await getFromStorage<CardType>(STORAGE_KEYS.CARD_TYPES);
    const members = await getFromStorage<Member>(STORAGE_KEYS.MEMBERS);
    const users = await getFromStorage<User>(STORAGE_KEYS.USERS);

    // Filter pending cards for this branch
    const pendingCards = cards.filter(
        c => c.status === 'PENDING_APPROVAL' && c.issuedBranchId === branchId
    );

    // Hydrate with card type, member, and user info
    const hydratedCards = pendingCards.map(card => {
        const cardType = cardTypes.find(ct => ct.id === card.cardTypeId);
        const member = members.find(m => m.id === card.memberId);
        const user = member ? users.find(u => u.id === member.userId) : undefined;

        return {
            ...card,
            cardType,
            member: member ? { ...member, user } : undefined,
        };
    });

    return hydratedCards;
}

/**
 * Approve and issue a pending card request
 * Auto-generates card_number and nfc_tag_uid
 */
export async function approveCardRequest(payload: {
    cardId: string;
    staffId: string;
    branchId: string;
}): Promise<MembershipCard> {
    const cards = await getFromStorage<MembershipCard>(STORAGE_KEYS.MEMBERSHIP_CARDS);
    const cardTypes = await getFromStorage<CardType>(STORAGE_KEYS.CARD_TYPES);

    const card = cards.find(c => c.id === payload.cardId);
    if (!card) {
        throw new Error('Không tìm thấy yêu cầu thẻ');
    }

    if (card.status !== 'PENDING_APPROVAL') {
        throw new Error('Chỉ có thể phê duyệt thẻ đang chờ phê duyệt');
    }

    if (card.issuedBranchId !== payload.branchId) {
        throw new Error('Bạn chỉ có thể phê duyệt thẻ của chi nhánh mình');
    }

    const cardType = cardTypes.find(ct => ct.id === card.cardTypeId);
    if (!cardType) {
        throw new Error('Loại thẻ không hợp lệ');
    }

    // Calculate expiry date if validity period exists
    let expiresAt: string | null = null;
    if (cardType.validityMonths) {
        const now = new Date();
        now.setMonth(now.getMonth() + cardType.validityMonths);
        expiresAt = now.toISOString();
    }

    // Auto-generate card_number with format: ZOZ00012345
    const cardNumber = generateCardNumber(cards);

    // Auto-generate nfc_tag_uid with format: NFC-<ULID>
    const nfcTagUid = generateNfcTagUid();

    // Ensure uniqueness (in case of collision, regenerate)
    let attempts = 0;
    let finalNfcTagUid = nfcTagUid;
    while (cards.some(c => c.nfcTagUid === finalNfcTagUid) && attempts < 10) {
        finalNfcTagUid = generateNfcTagUid();
        attempts++;
    }

    // Update card status to ACTIVE
    card.status = 'ACTIVE';
    card.issuedAt = new Date().toISOString();
    card.expiresAt = expiresAt;

    // Auto-generated fields (now required)
    card.cardNumber = cardNumber;
    card.nfcTagUid = finalNfcTagUid;

    await saveToStorage(STORAGE_KEYS.MEMBERSHIP_CARDS, cards);

    // Add audit log
    await addAuditLog({
        actorUserId: payload.staffId,
        actorRole: 'STAFF',
        action: 'APPROVE_CARD_REQUEST',
        entityType: 'CARD',
        entityId: card.id,
        description: `Phê duyệt và phát hành thẻ ${cardType.name} - Số thẻ: ${cardNumber}`,
        branchId: payload.branchId,
    });

    // Hydrate before returning
    card.cardType = cardType;
    return card;
}

/**
 * Cancel a pending card request
 */
export async function cancelCardRequest(
    cardId: string,
    reason: string,
    staffId: string,
    branchId: string
): Promise<MembershipCard> {
    const cards = await getFromStorage<MembershipCard>(STORAGE_KEYS.MEMBERSHIP_CARDS);

    const card = cards.find(c => c.id === cardId);
    if (!card) {
        throw new Error('Không tìm thấy yêu cầu thẻ');
    }

    if (card.status !== 'PENDING_APPROVAL') {
        throw new Error('Chỉ có thể hủy thẻ đang chờ phê duyệt');
    }

    if (card.issuedBranchId !== branchId) {
        throw new Error('Bạn chỉ có thể hủy thẻ của chi nhánh mình');
    }

    card.status = 'CANCELLED';
    await saveToStorage(STORAGE_KEYS.MEMBERSHIP_CARDS, cards);

    // Add audit log
    await addAuditLog({
        actorUserId: staffId,
        actorRole: 'STAFF',
        action: 'CANCEL_CARD_REQUEST',
        entityType: 'CARD',
        entityId: cardId,
        description: `Hủy yêu cầu phát hành thẻ. Lý do: ${reason}`,
        branchId,
    });

    return card;
}

/**
 * List cards by branch
 */
export async function listCardsByBranch(branchId: string): Promise<MembershipCard[]> {
    const cards = await getFromStorage<MembershipCard>(STORAGE_KEYS.MEMBERSHIP_CARDS);
    const cardTypes = await getFromStorage<CardType>(STORAGE_KEYS.CARD_TYPES);

    const branchCards = cards.filter(c => c.issuedBranchId === branchId);

    // Hydrate with card types
    branchCards.forEach(card => {
        card.cardType = cardTypes.find(ct => ct.id === card.cardTypeId);
    });

    return branchCards;
}

// ==================== POINTS OPERATIONS ====================

/**
 * Earn points (customer purchase)
 */
export async function earnPoints(payload: {
    cardId: string;
    amount: number;
    points: number;
    sourceRef?: string;
    description?: string;
    staffId: string;
    branchId: string;
}): Promise<PointTransaction> {
    const transactions = await getFromStorage<PointTransaction>(STORAGE_KEYS.POINT_TRANSACTIONS);
    const balances = await getFromStorage<PointBalance>(STORAGE_KEYS.POINT_BALANCES);
    const cards = await getFromStorage<MembershipCard>(STORAGE_KEYS.MEMBERSHIP_CARDS);

    const card = cards.find(c => c.id === payload.cardId);
    if (!card) {
        throw new Error('Không tìm thấy thẻ');
    }

    if (card.status !== 'ACTIVE') {
        throw new Error('Thẻ không còn hoạt động');
    }

    // Create transaction
    const transaction: PointTransaction = {
        id: generateId(),
        membershipCardId: payload.cardId,
        memberId: card.memberId,
        branchId: payload.branchId,
        direction: 'EARN',
        sourceType: 'PURCHASE',
        sourceRef: payload.sourceRef || null,
        amount: payload.amount,
        points: payload.points,
        description: payload.description || `Mua hàng ${payload.amount.toLocaleString('vi-VN')}đ`,
        createdByUserId: payload.staffId,
        createdAt: new Date().toISOString(),
    };

    transactions.push(transaction);
    await saveToStorage(STORAGE_KEYS.POINT_TRANSACTIONS, transactions);

    // Update balance
    const balance = balances.find(b => b.membershipCardId === payload.cardId);
    if (balance) {
        balance.totalEarned += payload.points;
        balance.balance += payload.points;
        balance.updatedAt = new Date().toISOString();
        await saveToStorage(STORAGE_KEYS.POINT_BALANCES, balances);
    }

    // Add audit log
    await addAuditLog({
        actorUserId: payload.staffId,
        actorRole: 'STAFF',
        action: 'EARN_POINTS',
        entityType: 'POINTS',
        entityId: transaction.id,
        description: `Tích ${payload.points} điểm cho đơn hàng ${payload.amount.toLocaleString('vi-VN')}đ`,
        branchId: payload.branchId,
    });

    return transaction;
}

/**
 * Redeem points (customer uses points)
 */
export async function redeemPoints(payload: {
    cardId: string;
    points: number;
    sourceRef?: string;
    description?: string;
    staffId: string;
    branchId: string;
}): Promise<PointTransaction> {
    const transactions = await getFromStorage<PointTransaction>(STORAGE_KEYS.POINT_TRANSACTIONS);
    const balances = await getFromStorage<PointBalance>(STORAGE_KEYS.POINT_BALANCES);
    const cards = await getFromStorage<MembershipCard>(STORAGE_KEYS.MEMBERSHIP_CARDS);

    const card = cards.find(c => c.id === payload.cardId);
    if (!card) {
        throw new Error('Không tìm thấy thẻ');
    }

    if (card.status !== 'ACTIVE') {
        throw new Error('Thẻ không còn hoạt động');
    }

    // Check balance
    const balance = balances.find(b => b.membershipCardId === payload.cardId);
    if (!balance || balance.balance < payload.points) {
        throw new Error('Số dư điểm không đủ');
    }

    // Create transaction
    const transaction: PointTransaction = {
        id: generateId(),
        membershipCardId: payload.cardId,
        memberId: card.memberId,
        branchId: payload.branchId,
        direction: 'REDEEM',
        sourceType: 'MANUAL_ADJUST',
        sourceRef: payload.sourceRef || null,
        amount: null,
        points: -payload.points, // Negative for redeem
        description: payload.description || `Sử dụng ${payload.points} điểm`,
        createdByUserId: payload.staffId,
        createdAt: new Date().toISOString(),
    };

    transactions.push(transaction);
    await saveToStorage(STORAGE_KEYS.POINT_TRANSACTIONS, transactions);

    // Update balance
    balance.totalRedeemed += payload.points;
    balance.balance -= payload.points;
    balance.updatedAt = new Date().toISOString();
    await saveToStorage(STORAGE_KEYS.POINT_BALANCES, balances);

    // Add audit log
    await addAuditLog({
        actorUserId: payload.staffId,
        actorRole: 'STAFF',
        action: 'REDEEM_POINTS',
        entityType: 'POINTS',
        entityId: transaction.id,
        description: `Khách hàng sử dụng ${payload.points} điểm`,
        branchId: payload.branchId,
    });

    return transaction;
}

/**
 * List point transactions by branch
 */
export async function listPointTransactionsByBranch(
    branchId: string,
    limit: number = 100
): Promise<PointTransaction[]> {
    const transactions = await getFromStorage<PointTransaction>(STORAGE_KEYS.POINT_TRANSACTIONS);

    return transactions
        .filter(t => t.branchId === branchId)
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .slice(0, limit);
}

// ==================== AUDIT & STATS ====================

/**
 * Get audit logs for a staff member
 */
export async function getStaffAuditLogs(staffId: string): Promise<AuditLog[]> {
    const logs = await getFromStorage<AuditLog>(STORAGE_KEYS.AUDIT_LOGS);

    return logs
        .filter(log => log.actorUserId === staffId)
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .slice(0, 50);
}

/**
 * Get branch statistics
 */
export async function getBranchStats(branchId: string): Promise<{
    totalActiveMembers: number;
    totalActiveCards: number;
    totalPointsEarnedThisMonth: number;
    totalPointsRedeemedThisMonth: number;
    pendingApprovals: number;
}> {
    const members = await getFromStorage<Member>(STORAGE_KEYS.MEMBERS);
    const cards = await getFromStorage<MembershipCard>(STORAGE_KEYS.MEMBERSHIP_CARDS);
    const transactions = await getFromStorage<PointTransaction>(STORAGE_KEYS.POINT_TRANSACTIONS);

    // Active members count
    const totalActiveMembers = members.filter(m => m.status === 'ACTIVE').length;

    // Active cards in branch
    const totalActiveCards = cards.filter(
        c => c.issuedBranchId === branchId && c.status === 'ACTIVE'
    ).length;

    // Pending approvals
    const pendingApprovals = members.filter(m => m.status === 'PENDING').length;

    // Points this month
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const thisMonthTransactions = transactions.filter(
        t => t.branchId === branchId && new Date(t.createdAt) >= startOfMonth
    );

    const totalPointsEarnedThisMonth = thisMonthTransactions
        .filter(t => t.direction === 'EARN')
        .reduce((sum, t) => sum + t.points, 0);

    const totalPointsRedeemedThisMonth = thisMonthTransactions
        .filter(t => t.direction === 'REDEEM')
        .reduce((sum, t) => sum + Math.abs(t.points), 0);

    return {
        totalActiveMembers,
        totalActiveCards,
        totalPointsEarnedThisMonth,
        totalPointsRedeemedThisMonth,
        pendingApprovals,
    };
}

// ==================== ORDER LOOKUP (SAPO INTEGRATION) ====================

/**
 * Fetch order by order code from backend (which integrates with Sapo)
 * This is used for order verification before earning/redeeming points
 */
export async function fetchOrderByCode(orderCode: string): Promise<import('../types').Order> {
    // Mock implementation - In production, this would call your backend API
    // Backend would integrate with Sapo API to fetch real order data

    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 800));

    // Mock data - replace with actual API call
    // Example: const response = await fetch(`/api/orders/${orderCode}`);

    // Simulate some orders
    const mockOrders: Record<string, import('../types').Order> = {
        'DH001': {
            order_code: 'DH001',
            status: 'completed',
            total_amount: 500000,
            created_at: new Date().toISOString(),
            branch_name: 'Chi nhánh Quận 1',
            customer: {
                name: 'Nguyễn Văn A',
                phone: '0901234567',
            },
            line_items: [
                { id: '1', name: 'Sản phẩm A', quantity: 2, price: 150000, subtotal: 300000 },
                { id: '2', name: 'Sản phẩm B', quantity: 1, price: 200000, subtotal: 200000 },
            ],
        },
        'DH002': {
            order_code: 'DH002',
            status: 'paid',
            total_amount: 1200000,
            created_at: new Date(Date.now() - 3600000).toISOString(),
            branch_name: 'Chi nhánh Quận 3',
            customer: {
                name: 'Trần Thị B',
                phone: '0912345678',
            },
            line_items: [
                { id: '3', name: 'Sản phẩm C', quantity: 3, price: 400000, subtotal: 1200000 },
            ],
        },
        'DH003': {
            order_code: 'DH003',
            status: 'pending',
            total_amount: 750000,
            created_at: new Date(Date.now() - 7200000).toISOString(),
            branch_name: 'Chi nhánh Quận 1',
            customer: {
                name: 'Lê Văn C',
                phone: '0923456789',
            },
            line_items: [
                { id: '4', name: 'Sản phẩm D', quantity: 1, price: 750000, subtotal: 750000 },
            ],
        },
    };

    const order = mockOrders[orderCode];
    if (!order) {
        throw new Error(`Không tìm thấy đơn hàng với mã ${orderCode}`);
    }

    return order;
}


