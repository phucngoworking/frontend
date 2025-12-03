/**
 * Storage utilities for localStorage operations
 * All data is stored in localStorage with JSON serialization
 */

// Storage keys
export const STORAGE_KEYS = {
    USERS: 'eloyalty_users',
    MEMBERS: 'eloyalty_members',
    CARD_TYPES: 'eloyalty_card_types',
    MEMBERSHIP_CARDS: 'eloyalty_membership_cards',
    POINT_TRANSACTIONS: 'eloyalty_point_transactions',
    POINT_BALANCES: 'eloyalty_point_balances',
    AUTH_SESSION: 'eloyalty_auth_session',
    ACTIVITY_LOGS: 'eloyalty_activity_logs',
    BRANCHES: 'eloyalty_branches',
    AUDIT_LOGS: 'eloyalty_audit_logs',
    CARD_FEE_TRANSACTIONS: 'eloyalty_card_fee_transactions',
} as const;

/**
 * Simulate async delay for API calls
 */
const delay = (ms: number = 150) => new Promise(resolve => setTimeout(resolve, ms));

/**
 * Generic localStorage read with type safety
 */
export async function getFromStorage<T>(key: string): Promise<T[]> {
    await delay();

    if (typeof window === 'undefined') return [];

    try {
        const data = localStorage.getItem(key);
        return data ? JSON.parse(data) : [];
    } catch (error) {
        console.error(`Error reading from localStorage key: ${key}`, error);
        return [];
    }
}

/**
 * Generic localStorage write
 */
export async function saveToStorage<T>(key: string, data: T[]): Promise<void> {
    await delay();

    if (typeof window === 'undefined') return;

    try {
        localStorage.setItem(key, JSON.stringify(data));
    } catch (error) {
        console.error(`Error writing to localStorage key: ${key}`, error);
        throw new Error('Không thể lưu dữ liệu');
    }
}

/**
 * Clear specific storage key
 */
export async function clearStorage(key: string): Promise<void> {
    if (typeof window === 'undefined') return;
    localStorage.removeItem(key);
}

/**
 * Clear all storage
 */
export async function clearAllStorage(): Promise<void> {
    if (typeof window === 'undefined') return;
    Object.values(STORAGE_KEYS).forEach(key => {
        localStorage.removeItem(key);
    });
}

