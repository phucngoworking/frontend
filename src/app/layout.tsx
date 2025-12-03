import type { Metadata } from "next";
import "./globals.css";
import { AuthProvider } from "../../lib/auth-context";
import { ToastProvider } from "../../lib/ui/toast-provider";

export const metadata: Metadata = {
  title: "ZOZ Loyalty - Hệ thống thẻ thành viên và điểm thưởng",
  description: "Hệ thống quản lý thẻ thành viên và điểm thưởng",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi">
      <body className="antialiased">
        <AuthProvider>
          {children}
        </AuthProvider>
        <ToastProvider />
      </body>
    </html>
  );
}
