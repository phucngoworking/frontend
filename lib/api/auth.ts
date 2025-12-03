/**
 * Authentication API - Fake implementation using localStorage
 * In production, this would call actual FastAPI backend endpoints
 */

import { User, CardType } from '../types';
import { getFromStorage, saveToStorage, STORAGE_KEYS } from './storage';
import { generateId } from '../utils/helpers';
import { initializeBranches } from './staff';

/**
 * Initialize default data on first load
 */
export async function initializeData(): Promise<void> {
    // Initialize branches
    await initializeBranches();

    // Check if card types exist, if not create defaults
    const cardTypes = await getFromStorage<CardType>(STORAGE_KEYS.CARD_TYPES);

    if (cardTypes.length === 0) {
        const defaultCardTypes: CardType[] = [
            {
                id: generateId(),
                name: 'Default',
                description: 'Thẻ thành viên miễn phí',
                tierLevel: 1,
                issueFee: 0,
                annualFee: 0,
                currencyCode: 'VND',
                validityMonths: null,
                isDefault: true,
                isActive: true,
                createdAt: new Date().toISOString(),
            },
            {
                id: generateId(),
                name: 'Gold',
                description: 'Thẻ thành viên Gold với nhiều ưu đãi',
                tierLevel: 2,
                issueFee: 150000,
                annualFee: 50000,
                currencyCode: 'VND',
                validityMonths: 12,
                isDefault: false,
                isActive: true,
                createdAt: new Date().toISOString(),
            },
            {
                id: generateId(),
                name: 'VIP',
                description: 'Thẻ thành viên VIP cao cấp',
                tierLevel: 3,
                issueFee: 250000,
                annualFee: 100000,
                currencyCode: 'VND',
                validityMonths: 12,
                isDefault: false,
                isActive: true,
                createdAt: new Date().toISOString(),
            },
        ];

        await saveToStorage(STORAGE_KEYS.CARD_TYPES, defaultCardTypes);
    }
}

/**
 * Register a new customer
 */
export async function registerCustomer(data: {
    fullName: string;
    // email: string;
    phone: string;
    password: string;
}): Promise<User> {
    const users = await getFromStorage<User>(STORAGE_KEYS.USERS);

    // Check if email or phone already exists
    // if (users.find(u => u.email === data.email)) {
    //     throw new Error('Email đã được sử dụng');
    // }

    if (users.find(u => u.phone === data.phone)) {
        throw new Error('Số điện thoại đã được sử dụng');
    }

    const newUser: User = {
        id: generateId(),
        email: '',
        phone: data.phone,
        fullName: data.fullName,
        role: 'CUSTOMER',
        isActive: true,
        createdAt: new Date().toISOString(),
    };

    // Store password separately (in real app, would be hashed on backend)
    const userWithPassword = { ...newUser, password: data.password };
    users.push(userWithPassword as any);

    await saveToStorage(STORAGE_KEYS.USERS, users);

    return newUser;
}

/**
 * Login user
 */
export async function login(data: {
    emailOrPhone: string;
    password: string;
}): Promise<{ user: User }> {
    const users = await getFromStorage<any>(STORAGE_KEYS.USERS);

    const user = users.find(
        u =>
            (u.email === data.emailOrPhone || u.phone === data.emailOrPhone) &&
            u.password === data.password
    );

    if (!user) {
        throw new Error('Email/Số điện thoại hoặc mật khẩu không đúng');
    }

    if (!user.isActive) {
        throw new Error('Tài khoản đã bị khóa');
    }

    // Store session
    const session = {
        userId: user.id,
        token: generateId(), // Fake token
        createdAt: new Date().toISOString(),
    };

    localStorage.setItem(STORAGE_KEYS.AUTH_SESSION, JSON.stringify(session));

    // Remove password from returned user
    const { password, ...userWithoutPassword } = user;

    return { user: userWithoutPassword };
}

/**
 * Get current user from session
 */
export async function getCurrentUser(): Promise<User | null> {
    if (typeof window === 'undefined') return null;

    const sessionData = localStorage.getItem(STORAGE_KEYS.AUTH_SESSION);
    if (!sessionData) return null;

    try {
        const session = JSON.parse(sessionData);
        const users = await getFromStorage<any>(STORAGE_KEYS.USERS);
        const user = users.find(u => u.id === session.userId);

        if (!user) return null;

        // Remove password from returned user
        const { password, ...userWithoutPassword } = user;
        return userWithoutPassword;
    } catch (error) {
        console.error('Error getting current user:', error);
        return null;
    }
}

/**
 * Logout user
 */
export async function logout(): Promise<void> {
    if (typeof window === 'undefined') return;
    localStorage.removeItem(STORAGE_KEYS.AUTH_SESSION);
}

