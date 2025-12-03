/**
 * Initialize demo staff users for testing
 * Call this function from the login page or dev tools
 */

import { User } from '../types';
import { getFromStorage, saveToStorage, STORAGE_KEYS } from './storage';
import { generateId } from '../utils/helpers';
import { initializeBranches, getAllBranches } from './staff';

/**
 * Create demo staff users and admin
 */
export async function createDemoStaffUsers(): Promise<void> {
    // Initialize branches first
    await initializeBranches();

    const branches = await getAllBranches();
    if (branches.length === 0) {
        throw new Error('No branches found');
    }

    const users = await getFromStorage<any>(STORAGE_KEYS.USERS);

    // Create ADMIN user if doesn't exist
    const adminEmail = 'admin@eloyalty.com';
    const adminExists = users.find((u: any) => u.email === adminEmail);
    if (!adminExists) {
        const adminUser: any = {
            id: generateId(),
            email: adminEmail,
            phone: '0900000000',
            fullName: 'Quản trị viên hệ thống',
            role: 'ADMIN',
            branchId: null,
            isActive: true,
            createdAt: new Date().toISOString(),
            password: 'admin123', // Demo password
        };
        users.push(adminUser);
    }

    // Create staff users for each branch if they don't exist
    const staffEmails = ['staff1@eloyalty.com', 'staff2@eloyalty.com', 'staff3@eloyalty.com'];

    const demoStaffUsers: any[] = branches.map((branch, index) => ({
        id: generateId(),
        email: staffEmails[index],
        phone: `090000000${index + 1}`,
        fullName: `Nhân viên ${branch.name}`,
        role: 'STAFF',
        branchId: branch.id,
        isActive: true,
        createdAt: new Date().toISOString(),
        password: 'staff123', // Demo password
    }));

    // Check if staff already exists
    for (const staff of demoStaffUsers) {
        const exists = users.find((u: any) => u.email === staff.email);
        if (!exists) {
            users.push(staff);
        }
    }

    await saveToStorage(STORAGE_KEYS.USERS, users);

    console.log('✅ Demo users created:');
    console.log('👑 ADMIN: admin@eloyalty.com / admin123 (Toàn hệ thống)');
    console.log('📧 STAFF: staff1@eloyalty.com / staff123 (Chi nhánh Quận 1)');
    console.log('📧 STAFF: staff2@eloyalty.com / staff123 (Chi nhánh Quận 3)');
    console.log('📧 STAFF: staff3@eloyalty.com / staff123 (Chi nhánh Hà Nội)');
}

/**
 * Quick access function for dev console
 * Usage: In browser console, run: window.createDemoStaff()
 */
if (typeof window !== 'undefined') {
    (window as any).createDemoStaff = createDemoStaffUsers;
}

