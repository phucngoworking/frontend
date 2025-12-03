/**
 * Admin API - Operations for ADMIN role (superuser)
 * ADMIN has global, cross-branch permissions to manage the entire system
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
    UserRole,
    MemberStatus,
    CardStatus,
    CardFeeTransaction,
    CardFeeType,
    CardFeeStatus,
} from '../types';
import { getFromStorage, saveToStorage, STORAGE_KEYS } from './storage';
import { generateId } from '../utils/helpers';

/**
 * Add audit log entry (internal helper)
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

// ==================== BRANCH MANAGEMENT ====================

/**
 * List all branches
 */
export async function listBranches(): Promise<Branch[]> {
    return await getFromStorage<Branch>(STORAGE_KEYS.BRANCHES);
}

/**
 * Get branch by ID
 */
export async function getBranch(branchId: string): Promise<Branch | null> {
    const branches = await getFromStorage<Branch>(STORAGE_KEYS.BRANCHES);
    return branches.find(b => b.id === branchId) || null;
}

/**
 * Create new branch
 */
export async function createBranch(
    payload: {
        name: string;
        code: string;
        address?: string;
        city?: string;
        phone?: string;
    },
    adminId: string
): Promise<Branch> {
    const branches = await getFromStorage<Branch>(STORAGE_KEYS.BRANCHES);

    // Check if code already exists
    if (branches.find(b => b.code === payload.code)) {
        throw new Error('Mã chi nhánh đã được sử dụng');
    }

    const newBranch: Branch = {
        id: generateId(),
        name: payload.name,
        code: payload.code,
        address: payload.address || undefined,
        city: payload.city || undefined,
        phone: payload.phone || undefined,
        isActive: true,
        createdAt: new Date().toISOString(),
    };

    branches.push(newBranch);
    await saveToStorage(STORAGE_KEYS.BRANCHES, branches);

    // Add audit log
    await addAuditLog({
        actorUserId: adminId,
        actorRole: 'ADMIN',
        action: 'CREATE_BRANCH',
        entityType: 'BRANCH',
        entityId: newBranch.id,
        description: `Tạo chi nhánh: ${newBranch.name} (${newBranch.code})`,
        branchId: newBranch.id,
    });

    return newBranch;
}

/**
 * Update branch
 */
export async function updateBranch(
    branchId: string,
    payload: Partial<Branch>,
    adminId: string
): Promise<Branch> {
    const branches = await getFromStorage<Branch>(STORAGE_KEYS.BRANCHES);
    const index = branches.findIndex(b => b.id === branchId);

    if (index === -1) {
        throw new Error('Không tìm thấy chi nhánh');
    }

    const oldBranch = { ...branches[index] };
    branches[index] = { ...branches[index], ...payload };

    await saveToStorage(STORAGE_KEYS.BRANCHES, branches);

    // Add audit log
    await addAuditLog({
        actorUserId: adminId,
        actorRole: 'ADMIN',
        action: 'UPDATE_BRANCH',
        entityType: 'BRANCH',
        entityId: branchId,
        changes: { old: oldBranch, new: branches[index] },
        description: `Cập nhật chi nhánh: ${branches[index].name}`,
        branchId,
    });

    return branches[index];
}

/**
 * Toggle branch active status
 */
export async function toggleBranchActive(branchId: string, adminId: string): Promise<Branch> {
    const branches = await getFromStorage<Branch>(STORAGE_KEYS.BRANCHES);
    const branch = branches.find(b => b.id === branchId);

    if (!branch) {
        throw new Error('Không tìm thấy chi nhánh');
    }

    branch.isActive = !branch.isActive;
    await saveToStorage(STORAGE_KEYS.BRANCHES, branches);

    // Add audit log
    await addAuditLog({
        actorUserId: adminId,
        actorRole: 'ADMIN',
        action: branch.isActive ? 'ACTIVATE_BRANCH' : 'DEACTIVATE_BRANCH',
        entityType: 'BRANCH',
        entityId: branchId,
        description: `${branch.isActive ? 'Kích hoạt' : 'Vô hiệu hóa'} chi nhánh: ${branch.name}`,
        branchId,
    });

    return branch;
}

// ==================== USER & STAFF MANAGEMENT ====================

/**
 * List all users with optional filters
 */
export async function listUsers(filters?: {
    role?: UserRole;
    branchId?: string;
    isActive?: boolean;
}): Promise<User[]> {
    let users = await getFromStorage<User>(STORAGE_KEYS.USERS);

    if (filters?.role) {
        users = users.filter(u => u.role === filters.role);
    }

    if (filters?.branchId) {
        users = users.filter(u => u.branchId === filters.branchId);
    }

    if (filters?.isActive !== undefined) {
        users = users.filter(u => u.isActive === filters.isActive);
    }

    return users;
}

/**
 * Get user by ID
 */
export async function getUser(userId: string): Promise<User | null> {
    const users = await getFromStorage<User>(STORAGE_KEYS.USERS);
    return users.find(u => u.id === userId) || null;
}

/**
 * Create new staff user
 */
export async function createStaffUser(
    payload: {
        fullName: string;
        email: string;
        phone: string;
        password: string;
        branchId?: string;
        role?: 'STAFF' | 'ADMIN';
    },
    adminId: string
): Promise<User> {
    const users = await getFromStorage<any>(STORAGE_KEYS.USERS);

    // Check if email or phone already exists
    if (users.find((u: any) => u.email === payload.email)) {
        throw new Error('Email đã được sử dụng');
    }

    if (users.find((u: any) => u.phone === payload.phone)) {
        throw new Error('Số điện thoại đã được sử dụng');
    }

    const newUser: any = {
        id: generateId(),
        email: payload.email,
        phone: payload.phone,
        fullName: payload.fullName,
        role: payload.role || 'STAFF',
        branchId: payload.branchId || null,
        isActive: true,
        createdAt: new Date().toISOString(),
        password: payload.password, // Store password (demo only)
    };

    users.push(newUser);
    await saveToStorage(STORAGE_KEYS.USERS, users);

    // Add audit log
    await addAuditLog({
        actorUserId: adminId,
        actorRole: 'ADMIN',
        action: 'CREATE_USER',
        entityType: 'USER',
        entityId: newUser.id,
        description: `Tạo người dùng ${newUser.role}: ${newUser.fullName}`,
        branchId: payload.branchId || null,
    });

    const { password, ...userWithoutPassword } = newUser;
    return userWithoutPassword;
}

/**
 * Update user
 */
export async function updateUser(
    userId: string,
    payload: Partial<User>,
    adminId: string
): Promise<User> {
    const users = await getFromStorage<any>(STORAGE_KEYS.USERS);
    const index = users.findIndex((u: any) => u.id === userId);

    if (index === -1) {
        throw new Error('Không tìm thấy người dùng');
    }

    const oldUser = { ...users[index] };
    users[index] = { ...users[index], ...payload };

    await saveToStorage(STORAGE_KEYS.USERS, users);

    // Add audit log
    await addAuditLog({
        actorUserId: adminId,
        actorRole: 'ADMIN',
        action: 'UPDATE_USER',
        entityType: 'USER',
        entityId: userId,
        changes: { old: oldUser, new: users[index] },
        description: `Cập nhật người dùng: ${users[index].fullName}`,
        branchId: users[index].branchId || null,
    });

    const { password, ...userWithoutPassword } = users[index];
    return userWithoutPassword;
}

/**
 * Change user active status
 */
export async function changeUserStatus(
    userId: string,
    isActive: boolean,
    adminId: string
): Promise<User> {
    const users = await getFromStorage<any>(STORAGE_KEYS.USERS);
    const user = users.find((u: any) => u.id === userId);

    if (!user) {
        throw new Error('Không tìm thấy người dùng');
    }

    user.isActive = isActive;
    await saveToStorage(STORAGE_KEYS.USERS, users);

    // Add audit log
    await addAuditLog({
        actorUserId: adminId,
        actorRole: 'ADMIN',
        action: isActive ? 'ACTIVATE_USER' : 'DEACTIVATE_USER',
        entityType: 'USER',
        entityId: userId,
        description: `${isActive ? 'Kích hoạt' : 'Vô hiệu hóa'} người dùng: ${user.fullName}`,
        branchId: user.branchId || null,
    });

    const { password, ...userWithoutPassword } = user;
    return userWithoutPassword;
}

/**
 * Change user role
 */
export async function changeUserRole(
    userId: string,
    newRole: UserRole,
    adminId: string
): Promise<User> {
    const users = await getFromStorage<any>(STORAGE_KEYS.USERS);
    const user = users.find((u: any) => u.id === userId);

    if (!user) {
        throw new Error('Không tìm thấy người dùng');
    }

    const oldRole = user.role;
    user.role = newRole;
    await saveToStorage(STORAGE_KEYS.USERS, users);

    // Add audit log
    await addAuditLog({
        actorUserId: adminId,
        actorRole: 'ADMIN',
        action: 'CHANGE_USER_ROLE',
        entityType: 'USER',
        entityId: userId,
        changes: { old: oldRole, new: newRole },
        description: `Đổi vai trò người dùng ${user.fullName} từ ${oldRole} sang ${newRole}`,
        branchId: user.branchId || null,
    });

    const { password, ...userWithoutPassword } = user;
    return userWithoutPassword;
}

/**
 * Assign staff to branch
 */
export async function assignStaffBranch(
    userId: string,
    branchId: string | null,
    adminId: string
): Promise<User> {
    const users = await getFromStorage<any>(STORAGE_KEYS.USERS);
    const user = users.find((u: any) => u.id === userId);

    if (!user) {
        throw new Error('Không tìm thấy người dùng');
    }

    if (user.role !== 'STAFF') {
        throw new Error('Chỉ có thể gán chi nhánh cho nhân viên');
    }

    const oldBranchId = user.branchId;
    user.branchId = branchId;
    await saveToStorage(STORAGE_KEYS.USERS, users);

    // Add audit log
    await addAuditLog({
        actorUserId: adminId,
        actorRole: 'ADMIN',
        action: 'ASSIGN_STAFF_BRANCH',
        entityType: 'USER',
        entityId: userId,
        changes: { old: oldBranchId, new: branchId },
        description: `Gán chi nhánh cho nhân viên: ${user.fullName}`,
        branchId: branchId || undefined,
    });

    const { password, ...userWithoutPassword } = user;
    return userWithoutPassword;
}

// ==================== CARD TYPE MANAGEMENT ====================

/**
 * List all card types
 */
export async function listCardTypes(): Promise<CardType[]> {
    return await getFromStorage<CardType>(STORAGE_KEYS.CARD_TYPES);
}

/**
 * Get card type by ID
 */
export async function getCardType(cardTypeId: string): Promise<CardType | null> {
    const cardTypes = await getFromStorage<CardType>(STORAGE_KEYS.CARD_TYPES);
    return cardTypes.find(ct => ct.id === cardTypeId) || null;
}

/**
 * Create new card type
 */
export async function createCardType(
    payload: {
        name: string;
        description?: string;
        tierLevel: number;
        issueFee: number;
        annualFee: number;
        validityMonths?: number | null;
        isDefault?: boolean;
    },
    adminId: string
): Promise<CardType> {
    const cardTypes = await getFromStorage<CardType>(STORAGE_KEYS.CARD_TYPES);

    // If this is set as default, unset all others
    if (payload.isDefault) {
        cardTypes.forEach(ct => {
            ct.isDefault = false;
        });
    }

    const newCardType: CardType = {
        id: generateId(),
        name: payload.name,
        description: payload.description,
        tierLevel: payload.tierLevel,
        issueFee: payload.issueFee,
        annualFee: payload.annualFee,
        currencyCode: 'VND',
        validityMonths: payload.validityMonths || null,
        isDefault: payload.isDefault || false,
        isActive: true,
        createdAt: new Date().toISOString(),
    };

    cardTypes.push(newCardType);
    await saveToStorage(STORAGE_KEYS.CARD_TYPES, cardTypes);

    // Add audit log
    await addAuditLog({
        actorUserId: adminId,
        actorRole: 'ADMIN',
        action: 'CREATE_CARD_TYPE',
        entityType: 'CARD_TYPE',
        entityId: newCardType.id,
        description: `Tạo loại thẻ: ${newCardType.name}`,
    });

    return newCardType;
}

/**
 * Update card type
 */
export async function updateCardType(
    cardTypeId: string,
    payload: Partial<CardType>,
    adminId: string
): Promise<CardType> {
    const cardTypes = await getFromStorage<CardType>(STORAGE_KEYS.CARD_TYPES);
    const index = cardTypes.findIndex(ct => ct.id === cardTypeId);

    if (index === -1) {
        throw new Error('Không tìm thấy loại thẻ');
    }

    // If setting as default, unset all others
    if (payload.isDefault) {
        cardTypes.forEach(ct => {
            ct.isDefault = false;
        });
    }

    const oldCardType = { ...cardTypes[index] };
    cardTypes[index] = { ...cardTypes[index], ...payload };

    await saveToStorage(STORAGE_KEYS.CARD_TYPES, cardTypes);

    // Add audit log
    await addAuditLog({
        actorUserId: adminId,
        actorRole: 'ADMIN',
        action: 'UPDATE_CARD_TYPE',
        entityType: 'CARD_TYPE',
        entityId: cardTypeId,
        changes: { old: oldCardType, new: cardTypes[index] },
        description: `Cập nhật loại thẻ: ${cardTypes[index].name}`,
    });

    return cardTypes[index];
}

/**
 * Set card type as default
 */
export async function setDefaultCardType(cardTypeId: string, adminId: string): Promise<CardType> {
    const cardTypes = await getFromStorage<CardType>(STORAGE_KEYS.CARD_TYPES);
    const cardType = cardTypes.find(ct => ct.id === cardTypeId);

    if (!cardType) {
        throw new Error('Không tìm thấy loại thẻ');
    }

    // Unset all defaults
    cardTypes.forEach(ct => {
        ct.isDefault = false;
    });

    cardType.isDefault = true;
    await saveToStorage(STORAGE_KEYS.CARD_TYPES, cardTypes);

    // Add audit log
    await addAuditLog({
        actorUserId: adminId,
        actorRole: 'ADMIN',
        action: 'SET_DEFAULT_CARD_TYPE',
        entityType: 'CARD_TYPE',
        entityId: cardTypeId,
        description: `Đặt loại thẻ ${cardType.name} làm mặc định`,
    });

    return cardType;
}

/**
 * Toggle card type active status
 */
export async function toggleCardTypeActive(cardTypeId: string, adminId: string): Promise<CardType> {
    const cardTypes = await getFromStorage<CardType>(STORAGE_KEYS.CARD_TYPES);
    const cardType = cardTypes.find(ct => ct.id === cardTypeId);

    if (!cardType) {
        throw new Error('Không tìm thấy loại thẻ');
    }

    cardType.isActive = !cardType.isActive;
    await saveToStorage(STORAGE_KEYS.CARD_TYPES, cardTypes);

    // Add audit log
    await addAuditLog({
        actorUserId: adminId,
        actorRole: 'ADMIN',
        action: cardType.isActive ? 'ACTIVATE_CARD_TYPE' : 'DEACTIVATE_CARD_TYPE',
        entityType: 'CARD_TYPE',
        entityId: cardTypeId,
        description: `${cardType.isActive ? 'Kích hoạt' : 'Vô hiệu hóa'} loại thẻ: ${cardType.name}`,
    });

    return cardType;
}

// ==================== MEMBER MANAGEMENT ====================

/**
 * List all members with filters
 */
export async function listMembers(filters?: {
    status?: MemberStatus;
    branchId?: string;
}): Promise<Array<Member & { user: User }>> {
    let members = await getFromStorage<Member>(STORAGE_KEYS.MEMBERS);
    const users = await getFromStorage<User>(STORAGE_KEYS.USERS);

    if (filters?.status) {
        members = members.filter(m => m.status === filters.status);
    }

    // Build member with user data
    const result = members.map(member => {
        const user = users.find(u => u.id === member.userId)!;
        return { ...member, user };
    });

    // Filter by branch if specified (filter by user's cards issued at branch)
    if (filters?.branchId) {
        const cards = await getFromStorage<MembershipCard>(STORAGE_KEYS.MEMBERSHIP_CARDS);
        const memberIdsInBranch = new Set(
            cards
                .filter(c => c.issuedBranchId === filters.branchId)
                .map(c => c.memberId)
        );
        return result.filter(m => memberIdsInBranch.has(m.id));
    }

    return result;
}

/**
 * Get member details
 */
export async function getMemberDetails(memberId: string): Promise<{
    member: Member & { user: User };
    card?: MembershipCard;
    pointBalance?: PointBalance;
}> {
    const members = await getFromStorage<Member>(STORAGE_KEYS.MEMBERS);
    const users = await getFromStorage<User>(STORAGE_KEYS.USERS);
    const cards = await getFromStorage<MembershipCard>(STORAGE_KEYS.MEMBERSHIP_CARDS);
    const cardTypes = await getFromStorage<CardType>(STORAGE_KEYS.CARD_TYPES);
    const balances = await getFromStorage<PointBalance>(STORAGE_KEYS.POINT_BALANCES);

    const member = members.find(m => m.id === memberId);
    if (!member) {
        throw new Error('Không tìm thấy thành viên');
    }

    const user = users.find(u => u.id === member.userId)!;
    const card = cards.find(c => c.memberId === memberId);

    if (card) {
        card.cardType = cardTypes.find(ct => ct.id === card.cardTypeId);
    }

    const pointBalance = card ? balances.find(b => b.membershipCardId === card.id) : undefined;

    return {
        member: { ...member, user },
        card,
        pointBalance,
    };
}

/**
 * Approve member (ADMIN override)
 */
export async function approveMember(memberId: string, adminId: string): Promise<Member> {
    const members = await getFromStorage<Member>(STORAGE_KEYS.MEMBERS);
    const member = members.find(m => m.id === memberId);

    if (!member) {
        throw new Error('Không tìm thấy thành viên');
    }

    member.status = 'ACTIVE';
    await saveToStorage(STORAGE_KEYS.MEMBERS, members);

    // Add audit log
    await addAuditLog({
        actorUserId: adminId,
        actorRole: 'ADMIN',
        action: 'APPROVE_MEMBER',
        entityType: 'MEMBER',
        entityId: memberId,
        description: `ADMIN phê duyệt thành viên`,
    });

    return member;
}

/**
 * Reject member (ADMIN override)
 */
export async function rejectMember(
    memberId: string,
    reason: string,
    adminId: string
): Promise<Member> {
    const members = await getFromStorage<Member>(STORAGE_KEYS.MEMBERS);
    const member = members.find(m => m.id === memberId);

    if (!member) {
        throw new Error('Không tìm thấy thành viên');
    }

    member.status = 'REJECTED';
    await saveToStorage(STORAGE_KEYS.MEMBERS, members);

    // Add audit log
    await addAuditLog({
        actorUserId: adminId,
        actorRole: 'ADMIN',
        action: 'REJECT_MEMBER',
        entityType: 'MEMBER',
        entityId: memberId,
        description: `ADMIN từ chối thành viên. Lý do: ${reason}`,
    });

    return member;
}

/**
 * Suspend member
 */
export async function suspendMember(
    memberId: string,
    reason: string,
    adminId: string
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
        actorUserId: adminId,
        actorRole: 'ADMIN',
        action: 'SUSPEND_MEMBER',
        entityType: 'MEMBER',
        entityId: memberId,
        description: `ADMIN tạm khóa thành viên. Lý do: ${reason}`,
    });

    return member;
}

/**
 * Reactivate member
 */
export async function reactivateMember(memberId: string, adminId: string): Promise<Member> {
    const members = await getFromStorage<Member>(STORAGE_KEYS.MEMBERS);
    const member = members.find(m => m.id === memberId);

    if (!member) {
        throw new Error('Không tìm thấy thành viên');
    }

    member.status = 'ACTIVE';
    await saveToStorage(STORAGE_KEYS.MEMBERS, members);

    // Add audit log
    await addAuditLog({
        actorUserId: adminId,
        actorRole: 'ADMIN',
        action: 'REACTIVATE_MEMBER',
        entityType: 'MEMBER',
        entityId: memberId,
        description: `ADMIN kích hoạt lại thành viên`,
    });

    return member;
}

// ==================== CARD MANAGEMENT ====================

/**
 * List all cards with filters
 */
export async function listCards(filters?: {
    status?: CardStatus;
    cardTypeId?: string;
    branchId?: string;
}): Promise<MembershipCard[]> {
    let cards = await getFromStorage<MembershipCard>(STORAGE_KEYS.MEMBERSHIP_CARDS);
    const cardTypes = await getFromStorage<CardType>(STORAGE_KEYS.CARD_TYPES);
    const members = await getFromStorage<Member>(STORAGE_KEYS.MEMBERS);

    if (filters?.status) {
        cards = cards.filter(c => c.status === filters.status);
    }

    if (filters?.cardTypeId) {
        cards = cards.filter(c => c.cardTypeId === filters.cardTypeId);
    }

    if (filters?.branchId) {
        cards = cards.filter(c => c.issuedBranchId === filters.branchId);
    }

    // Hydrate cards with card types and member data
    cards.forEach(card => {
        card.cardType = cardTypes.find(ct => ct.id === card.cardTypeId);
        card.member = members.find(m => m.id === card.memberId);
    });

    return cards;
}

/**
 * Get card details
 */
export async function getCardDetails(cardId: string): Promise<{
    card: MembershipCard;
    member: Member & { user: User };
    pointBalance?: PointBalance;
}> {
    const cards = await getFromStorage<MembershipCard>(STORAGE_KEYS.MEMBERSHIP_CARDS);
    const cardTypes = await getFromStorage<CardType>(STORAGE_KEYS.CARD_TYPES);
    const members = await getFromStorage<Member>(STORAGE_KEYS.MEMBERS);
    const users = await getFromStorage<User>(STORAGE_KEYS.USERS);
    const balances = await getFromStorage<PointBalance>(STORAGE_KEYS.POINT_BALANCES);

    const card = cards.find(c => c.id === cardId);
    if (!card) {
        throw new Error('Không tìm thấy thẻ');
    }

    card.cardType = cardTypes.find(ct => ct.id === card.cardTypeId);

    const member = members.find(m => m.id === card.memberId)!;
    const user = users.find(u => u.id === member.userId)!;

    const pointBalance = balances.find(b => b.membershipCardId === cardId);

    return {
        card,
        member: { ...member, user },
        pointBalance,
    };
}

/**
 * Update card status
 */
export async function updateCardStatus(
    cardId: string,
    status: CardStatus,
    adminId: string
): Promise<MembershipCard> {
    const cards = await getFromStorage<MembershipCard>(STORAGE_KEYS.MEMBERSHIP_CARDS);
    const card = cards.find(c => c.id === cardId);

    if (!card) {
        throw new Error('Không tìm thấy thẻ');
    }

    const oldStatus = card.status;
    card.status = status;

    // Update issuedAt if moving to ACTIVE
    if (status === 'ACTIVE' && !card.issuedAt) {
        card.issuedAt = new Date().toISOString();
    }

    await saveToStorage(STORAGE_KEYS.MEMBERSHIP_CARDS, cards);

    // Add audit log
    await addAuditLog({
        actorUserId: adminId,
        actorRole: 'ADMIN',
        action: 'UPDATE_CARD_STATUS',
        entityType: 'CARD',
        entityId: cardId,
        changes: { old: oldStatus, new: status },
        description: `ADMIN cập nhật trạng thái thẻ từ ${oldStatus} sang ${status}`,
        branchId: card.issuedBranchId || undefined,
    });

    return card;
}

/**
 * Reassign card to different branch
 */
export async function reassignCardBranch(
    cardId: string,
    newBranchId: string | null,
    adminId: string
): Promise<MembershipCard> {
    const cards = await getFromStorage<MembershipCard>(STORAGE_KEYS.MEMBERSHIP_CARDS);
    const card = cards.find(c => c.id === cardId);

    if (!card) {
        throw new Error('Không tìm thấy thẻ');
    }

    const oldBranchId = card.issuedBranchId;
    card.issuedBranchId = newBranchId;

    await saveToStorage(STORAGE_KEYS.MEMBERSHIP_CARDS, cards);

    // Add audit log
    await addAuditLog({
        actorUserId: adminId,
        actorRole: 'ADMIN',
        action: 'REASSIGN_CARD_BRANCH',
        entityType: 'CARD',
        entityId: cardId,
        changes: { old: oldBranchId, new: newBranchId },
        description: `ADMIN chuyển thẻ sang chi nhánh khác`,
        branchId: newBranchId || undefined,
    });

    return card;
}

// ==================== CARD FEE MANAGEMENT ====================

/**
 * List card fee transactions
 */
export async function listCardFees(filters?: {
    type?: CardFeeType;
    status?: CardFeeStatus;
    branchId?: string;
}): Promise<CardFeeTransaction[]> {
    let fees = await getFromStorage<CardFeeTransaction>(STORAGE_KEYS.CARD_FEE_TRANSACTIONS);

    if (filters?.type) {
        fees = fees.filter(f => f.type === filters.type);
    }

    if (filters?.status) {
        fees = fees.filter(f => f.status === filters.status);
    }

    if (filters?.branchId) {
        fees = fees.filter(f => f.branchId === filters.branchId);
    }

    return fees;
}

/**
 * Get card fee by ID
 */
export async function getCardFee(feeId: string): Promise<CardFeeTransaction | null> {
    const fees = await getFromStorage<CardFeeTransaction>(STORAGE_KEYS.CARD_FEE_TRANSACTIONS);
    return fees.find(f => f.id === feeId) || null;
}

/**
 * Update card fee status
 */
export async function updateCardFeeStatus(
    feeId: string,
    status: CardFeeStatus,
    adminId: string
): Promise<CardFeeTransaction> {
    const fees = await getFromStorage<CardFeeTransaction>(STORAGE_KEYS.CARD_FEE_TRANSACTIONS);
    const fee = fees.find(f => f.id === feeId);

    if (!fee) {
        throw new Error('Không tìm thấy phí thẻ');
    }

    const oldStatus = fee.status;
    fee.status = status;

    if (status === 'PAID') {
        fee.paidAt = new Date().toISOString();
    }

    await saveToStorage(STORAGE_KEYS.CARD_FEE_TRANSACTIONS, fees);

    // Add audit log
    await addAuditLog({
        actorUserId: adminId,
        actorRole: 'ADMIN',
        action: 'UPDATE_CARD_FEE_STATUS',
        entityType: 'CARD_FEE',
        entityId: feeId,
        changes: { old: oldStatus, new: status },
        description: `ADMIN cập nhật trạng thái phí thẻ từ ${oldStatus} sang ${status}`,
        branchId: fee.branchId || undefined,
    });

    return fee;
}

/**
 * Update card fee description
 */
export async function updateCardFeeDescription(
    feeId: string,
    description: string,
    adminId: string
): Promise<CardFeeTransaction> {
    const fees = await getFromStorage<CardFeeTransaction>(STORAGE_KEYS.CARD_FEE_TRANSACTIONS);
    const fee = fees.find(f => f.id === feeId);

    if (!fee) {
        throw new Error('Không tìm thấy phí thẻ');
    }

    const oldDescription = fee.description;
    fee.description = description;

    await saveToStorage(STORAGE_KEYS.CARD_FEE_TRANSACTIONS, fees);

    // Add audit log
    await addAuditLog({
        actorUserId: adminId,
        actorRole: 'ADMIN',
        action: 'UPDATE_CARD_FEE_DESCRIPTION',
        entityType: 'CARD_FEE',
        entityId: feeId,
        changes: { old: oldDescription, new: description },
        description: `ADMIN cập nhật mô tả phí thẻ`,
        branchId: fee.branchId || undefined,
    });

    return fee;
}

// ==================== POINTS MANAGEMENT ====================

/**
 * List all point transactions with filters
 */
export async function listPointTransactions(filters?: {
    branchId?: string;
    direction?: 'EARN' | 'REDEEM';
    sourceType?: string;
    fromDate?: string;
    toDate?: string;
}): Promise<PointTransaction[]> {
    let transactions = await getFromStorage<PointTransaction>(STORAGE_KEYS.POINT_TRANSACTIONS);

    if (filters?.branchId) {
        transactions = transactions.filter(t => t.branchId === filters.branchId);
    }

    if (filters?.direction) {
        transactions = transactions.filter(t => t.direction === filters.direction);
    }

    if (filters?.sourceType) {
        transactions = transactions.filter(t => t.sourceType === filters.sourceType);
    }

    if (filters?.fromDate) {
        const fromDate = new Date(filters.fromDate);
        transactions = transactions.filter(t => new Date(t.createdAt) >= fromDate);
    }

    if (filters?.toDate) {
        const toDate = new Date(filters.toDate);
        transactions = transactions.filter(t => new Date(t.createdAt) <= toDate);
    }

    return transactions.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

/**
 * Get member points history
 */
export async function getMemberPoints(memberId: string): Promise<{
    balance: PointBalance | null;
    transactions: PointTransaction[];
}> {
    const balances = await getFromStorage<PointBalance>(STORAGE_KEYS.POINT_BALANCES);
    const transactions = await getFromStorage<PointTransaction>(STORAGE_KEYS.POINT_TRANSACTIONS);

    const balance = balances.find(b => b.memberId === memberId) || null;
    const memberTransactions = transactions
        .filter(t => t.memberId === memberId)
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    return { balance, transactions: memberTransactions };
}

/**
 * Manual adjust points (ADMIN override)
 */
export async function manualAdjustPoints(
    payload: {
        cardId: string;
        points: number; // positive = add, negative = deduct
        description: string;
    },
    adminId: string
): Promise<PointTransaction> {
    const cards = await getFromStorage<MembershipCard>(STORAGE_KEYS.MEMBERSHIP_CARDS);
    const balances = await getFromStorage<PointBalance>(STORAGE_KEYS.POINT_BALANCES);
    const transactions = await getFromStorage<PointTransaction>(STORAGE_KEYS.POINT_TRANSACTIONS);

    const card = cards.find(c => c.id === payload.cardId);
    if (!card) {
        throw new Error('Không tìm thấy thẻ');
    }

    const balance = balances.find(b => b.membershipCardId === payload.cardId);
    if (!balance) {
        throw new Error('Không tìm thấy số dư điểm');
    }

    // Check if balance would go negative
    if (balance.balance + payload.points < 0) {
        throw new Error('Số điểm không đủ để trừ');
    }

    // Create transaction
    const direction = payload.points >= 0 ? 'EARN' : 'REDEEM';
    const transaction: PointTransaction = {
        id: generateId(),
        membershipCardId: payload.cardId,
        memberId: card.memberId,
        branchId: card.issuedBranchId,
        direction,
        sourceType: 'MANUAL_ADJUST',
        sourceRef: null,
        amount: null,
        points: payload.points,
        description: `[ADMIN] ${payload.description}`,
        createdByUserId: adminId,
        createdAt: new Date().toISOString(),
    };

    transactions.push(transaction);
    await saveToStorage(STORAGE_KEYS.POINT_TRANSACTIONS, transactions);

    // Update balance
    if (payload.points >= 0) {
        balance.totalEarned += payload.points;
        balance.balance += payload.points;
    } else {
        balance.totalRedeemed += Math.abs(payload.points);
        balance.balance += payload.points; // Will be negative
    }
    balance.updatedAt = new Date().toISOString();
    await saveToStorage(STORAGE_KEYS.POINT_BALANCES, balances);

    // Add audit log
    await addAuditLog({
        actorUserId: adminId,
        actorRole: 'ADMIN',
        action: 'MANUAL_ADJUST_POINTS',
        entityType: 'POINTS',
        entityId: transaction.id,
        description: `ADMIN điều chỉnh ${payload.points > 0 ? '+' : ''}${payload.points} điểm: ${payload.description}`,
        branchId: card.issuedBranchId || undefined,
    });

    return transaction;
}

// ==================== AUDIT LOGS ====================

/**
 * List audit logs with filters
 */
export async function listAuditLogs(filters?: {
    role?: UserRole;
    action?: string;
    branchId?: string;
    userId?: string;
    fromDate?: string;
    toDate?: string;
}): Promise<AuditLog[]> {
    let logs = await getFromStorage<AuditLog>(STORAGE_KEYS.AUDIT_LOGS);

    if (filters?.role) {
        logs = logs.filter(l => l.actorRole === filters.role);
    }

    if (filters?.action) {
        logs = logs.filter(l => l.action === filters.action);
    }

    if (filters?.branchId) {
        logs = logs.filter(l => l.branchId === filters.branchId);
    }

    if (filters?.userId) {
        logs = logs.filter(l => l.actorUserId === filters.userId);
    }

    if (filters?.fromDate) {
        const fromDate = new Date(filters.fromDate);
        logs = logs.filter(l => new Date(l.createdAt) >= fromDate);
    }

    if (filters?.toDate) {
        const toDate = new Date(filters.toDate);
        logs = logs.filter(l => new Date(l.createdAt) <= toDate);
    }

    return logs.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

/**
 * Get audit log by ID
 */
export async function getAuditLog(logId: string): Promise<AuditLog | null> {
    const logs = await getFromStorage<AuditLog>(STORAGE_KEYS.AUDIT_LOGS);
    return logs.find(l => l.id === logId) || null;
}

// ==================== DASHBOARD STATISTICS ====================

/**
 * Get system-wide statistics for admin dashboard
 */
export async function getSystemStats(): Promise<{
    totalUsers: { total: number; byRole: Record<UserRole, number> };
    totalMembers: { total: number; byStatus: Record<MemberStatus, number> };
    totalCards: { total: number; byStatus: Record<CardStatus, number> };
    pointsThisMonth: { earned: number; redeemed: number; net: number };
    cardFeeRevenue: { total: number; byType: Record<string, number> };
    topBranches: Array<{
        branch: Branch;
        activeMembers: number;
        activeCards: number;
        pointsEarned: number;
        feeRevenue: number;
    }>;
}> {
    const users = await getFromStorage<User>(STORAGE_KEYS.USERS);
    const members = await getFromStorage<Member>(STORAGE_KEYS.MEMBERS);
    const cards = await getFromStorage<MembershipCard>(STORAGE_KEYS.MEMBERSHIP_CARDS);
    const transactions = await getFromStorage<PointTransaction>(STORAGE_KEYS.POINT_TRANSACTIONS);
    const fees = await getFromStorage<CardFeeTransaction>(STORAGE_KEYS.CARD_FEE_TRANSACTIONS);
    const branches = await getFromStorage<Branch>(STORAGE_KEYS.BRANCHES);

    // Users by role
    const usersByRole = users.reduce((acc, u) => {
        acc[u.role] = (acc[u.role] || 0) + 1;
        return acc;
    }, {} as Record<UserRole, number>);

    // Members by status
    const membersByStatus = members.reduce((acc, m) => {
        acc[m.status] = (acc[m.status] || 0) + 1;
        return acc;
    }, {} as Record<MemberStatus, number>);

    // Cards by status
    const cardsByStatus = cards.reduce((acc, c) => {
        acc[c.status] = (acc[c.status] || 0) + 1;
        return acc;
    }, {} as Record<CardStatus, number>);

    // Points this month
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const thisMonthTransactions = transactions.filter(t => new Date(t.createdAt) >= startOfMonth);

    const pointsEarned = thisMonthTransactions
        .filter(t => t.direction === 'EARN')
        .reduce((sum, t) => sum + t.points, 0);

    const pointsRedeemed = thisMonthTransactions
        .filter(t => t.direction === 'REDEEM')
        .reduce((sum, t) => sum + Math.abs(t.points), 0);

    // Card fee revenue
    const paidFees = fees.filter(f => f.status === 'PAID');
    const totalFeeRevenue = paidFees.reduce((sum, f) => sum + f.amount, 0);
    const feesByType = paidFees.reduce((acc, f) => {
        acc[f.type] = (acc[f.type] || 0) + f.amount;
        return acc;
    }, {} as Record<string, number>);

    // Top branches
    const topBranches = branches.map(branch => {
        const branchCards = cards.filter(c => c.issuedBranchId === branch.id);
        const branchMemberIds = new Set(branchCards.map(c => c.memberId));

        const activeCards = branchCards.filter(c => c.status === 'ACTIVE').length;
        const activeMembers = members.filter(
            m => m.status === 'ACTIVE' && branchMemberIds.has(m.id)
        ).length;

        const branchPointsEarned = transactions
            .filter(t => t.branchId === branch.id && t.direction === 'EARN' && new Date(t.createdAt) >= startOfMonth)
            .reduce((sum, t) => sum + t.points, 0);

        const branchFeeRevenue = paidFees
            .filter(f => f.branchId === branch.id)
            .reduce((sum, f) => sum + f.amount, 0);

        return {
            branch,
            activeMembers,
            activeCards,
            pointsEarned: branchPointsEarned,
            feeRevenue: branchFeeRevenue,
        };
    })
        .sort((a, b) => b.activeCards - a.activeCards)
        .slice(0, 5);

    return {
        totalUsers: {
            total: users.length,
            byRole: usersByRole,
        },
        totalMembers: {
            total: members.length,
            byStatus: membersByStatus,
        },
        totalCards: {
            total: cards.length,
            byStatus: cardsByStatus,
        },
        pointsThisMonth: {
            earned: pointsEarned,
            redeemed: pointsRedeemed,
            net: pointsEarned - pointsRedeemed,
        },
        cardFeeRevenue: {
            total: totalFeeRevenue,
            byType: feesByType,
        },
        topBranches,
    };
}

