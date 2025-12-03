'use client';

/**
 * Landing page - redirects to appropriate area based on auth status
 */

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../lib/auth-context';

export default function Home() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading) {
      if (user) {
        // Redirect based on role
        if (user.role === 'CUSTOMER') {
          router.push('/customer');
        } else if (user.role === 'STAFF') {
          router.push('/staff');
        } else if (user.role === 'ADMIN') {
          router.push('/admin');
        }
      } else {
        // Not logged in, redirect to login
        router.push('/auth/login');
      }
    }
  }, [user, loading, router]);

  // Show loading state
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
        <p className="text-gray-600">Đang tải...</p>
      </div>
    </div>
  );
}
