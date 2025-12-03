/**
 * Utility helper functions
 */

/**
 * Generate a random ID
 */
export function generateId(): string {
    return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * Generate a unique ULID-like string for NFC tags
 * Format: Base32-encoded timestamp + random
 */
export function generateULID(): string {
    const timestamp = Date.now();
    const randomPart = Math.random().toString(36).substr(2, 16).toUpperCase();
    const timestampBase32 = timestamp.toString(36).toUpperCase().padStart(10, '0');
    return `${timestampBase32}${randomPart}`.substr(0, 26);
}

/**
 * Generate NFC Tag UID with format: NFC-<ULID>
 * Example: NFC-01J9Q2EZC4MAJ6SW8E6M9H
 */
export function generateNfcTagUid(): string {
    return `NFC-${generateULID()}`;
}

/**
 * Generate card number with format: ZOZ + 8-digit sequential number
 * Example: ZOZ00012345
 * 
 * @param existingCards - Array of existing cards to ensure uniqueness
 * @returns Unique card number
 */
export function generateCardNumber(existingCards: Array<{ cardNumber?: string | null }>): string {
    // Extract existing card numbers and find the highest number
    const existingNumbers = existingCards
        .map(card => card.cardNumber)
        .filter(num => num && num.startsWith('ZOZ'))
        .map(num => {
            const match = num?.match(/ZOZ(\d+)/);
            return match ? parseInt(match[1], 10) : 0;
        })
        .filter(num => !isNaN(num));

    // Find the next available number
    const maxNumber = existingNumbers.length > 0 ? Math.max(...existingNumbers) : 0;
    const nextNumber = maxNumber + 1;

    // Format with 8 digits padding
    const paddedNumber = nextNumber.toString().padStart(8, '0');

    return `ZOZ${paddedNumber}`;
}

/**
 * Format Vietnamese currency
 */
export function formatCurrency(amount: number): string {
    return new Intl.NumberFormat('vi-VN', {
        style: 'currency',
        currency: 'VND',
    }).format(amount);
}

/**
 * Format date to Vietnamese format
 */
export function formatDate(dateString: string): string {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('vi-VN', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
    }).format(date);
}

/**
 * Format datetime to Vietnamese format
 */
export function formatDateTime(dateString: string): string {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('vi-VN', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
    }).format(date);
}

/**
 * Generate alias from Vietnamese text
 */
export function generateAlias(text: string): string {
    // Convert Vietnamese characters to ASCII
    const from = "àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ";
    const to = "aaaaaaaaaaaaaaaaaeeeeeeeeeeeiiiiioooooooooooooooooouuuuuuuuuuuyyyyyd";

    let str = text.toLowerCase().trim();

    for (let i = 0; i < from.length; i++) {
        str = str.replace(new RegExp(from[i], 'g'), to[i]);
    }

    // Replace spaces and special characters with hyphens
    str = str
        .replace(/[^a-z0-9\s-]/g, '')
        .replace(/\s+/g, '-')
        .replace(/-+/g, '-')
        .replace(/^-|-$/g, '');

    // Add random suffix
    const suffix = Math.floor(Math.random() * 1000);
    return `${str}-${suffix}`;
}

/**
 * Validate alias format
 */
export function isValidAlias(alias: string): boolean {
    return /^[a-z0-9-]+$/.test(alias);
}

/**
 * Validate email format
 */
export function isValidEmail(email: string): boolean {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

/**
 * Validate Vietnamese phone number
 */
export function isValidPhone(phone: string): boolean {
    return /^(0|\+84)[0-9]{9}$/.test(phone.replace(/\s/g, ''));
}

/**
 * Copy text to clipboard
 */
export async function copyToClipboard(text: string): Promise<boolean> {
    try {
        await navigator.clipboard.writeText(text);
        return true;
    } catch (error) {
        console.error('Failed to copy:', error);
        return false;
    }
}

/**
 * Get status badge color
 */
export function getStatusColor(status: string): string {
    const colors: Record<string, string> = {
        ACTIVE: 'green',
        PENDING: 'yellow',
        PENDING_APPROVAL: 'yellow',
        SUSPENDED: 'red',
        REJECTED: 'red',
        EXPIRED: 'gray',
        CANCELLED: 'gray',
    };
    return colors[status] || 'gray';
}

/**
 * Get Vietnamese status text
 */
export function getStatusText(status: string): string {
    const texts: Record<string, string> = {
        ACTIVE: 'Hoạt động',
        PENDING: 'Chờ duyệt',
        PENDING_APPROVAL: 'Chờ phê duyệt',
        SUSPENDED: 'Tạm khóa',
        REJECTED: 'Từ chối',
        EXPIRED: 'Hết hạn',
        CANCELLED: 'Đã hủy',
        EARN: 'Tích điểm',
        REDEEM: 'Sử dụng điểm',
        PURCHASE: 'Mua hàng',
        MANUAL_ADJUST: 'Điều chỉnh',
        REFUND: 'Hoàn tiền',
    };
    return texts[status] || status;
}

/**
 * Get card background gradient class based on card tier
 * Supports: VIP/Black, Diamond, Platinum, Gold, Silver, Default
 */
export function getCardBgClass(cardTypeName?: string): string {
    if (!cardTypeName) return 'bg-gradient-to-br from-gray-500 to-gray-700';

    const name = cardTypeName.toLowerCase();

    // VIP - Highest tier: Mysterious black-gray like premium credit cards
    if (name === 'vip' || name === 'black') {
        return 'bg-gradient-to-br from-gray-900 via-gray-800 to-black';
    }

    // Diamond - Brilliant white-blue shimmer
    if (name === 'diamond') {
        return 'bg-gradient-to-br from-cyan-400 via-blue-300 to-indigo-400';
    }

    // Platinum - Sleek silver-gray metallic
    if (name === 'platinum') {
        return 'bg-gradient-to-br from-gray-300 via-gray-400 to-gray-500';
    }

    // Gold - Rich golden shine
    if (name === 'gold') {
        return 'bg-gradient-to-br from-yellow-400 via-yellow-500 to-yellow-600';
    }

    // Silver - Bright silver metallic
    if (name === 'silver') {
        return 'bg-gradient-to-br from-gray-200 via-gray-300 to-gray-400';
    }

    // Default - Standard gray
    return 'bg-gradient-to-br from-gray-500 to-gray-700';
}

