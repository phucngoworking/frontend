# E-Loyalty Card - Frontend (Next.js 16)

Hệ thống quản lý thẻ thành viên và điểm thưởng - Giao diện người dùng

## 📋 Tổng quan

Ứng dụng Next.js 16 hoàn chỉnh cho hệ thống E-Loyalty Card, bao gồm:

- **Authentication**: Đăng ký, đăng nhập
- **Customer Dashboard**: Tổng quan, quản lý thành viên, thẻ, điểm thưởng
- **E-Card System**: Thẻ thành viên điện tử với QR code
- **Membership Management**: Đăng ký và quản lý thành viên
- **Points System**: Tích điểm và lịch sử giao dịch
- **Activity Logs**: Theo dõi hoạt động

## 🛠️ Tech Stack

- **Framework**: Next.js 16 (App Router, Turbopack)
- **Language**: TypeScript
- **Styling**: Tailwind CSS 4
- **Data Fetching**: SWR
- **State Management**: React Context API
- **Storage**: localStorage (fake API layer)

## 📁 Cấu trúc dự án

```
frontend/
├── src/
│   └── app/
│       ├── auth/
│       │   ├── login/page.tsx           # Đăng nhập
│       │   └── register/page.tsx        # Đăng ký
│       ├── customer/
│       │   ├── layout.tsx               # Layout với sidebar
│       │   ├── page.tsx                 # Dashboard
│       │   ├── profile/page.tsx         # Hồ sơ & thành viên
│       │   ├── membership/page.tsx      # Chương trình thành viên
│       │   ├── card/page.tsx            # Thẻ thành viên
│       │   ├── points/page.tsx          # Điểm thưởng
│       │   └── activity/page.tsx        # Hoạt động
│       ├── staff/page.tsx               # Khu vực nhân viên (placeholder)
│       ├── admin/page.tsx               # Khu vực quản trị (placeholder)
│       ├── layout.tsx                   # Root layout
│       ├── page.tsx                     # Landing page
│       └── globals.css                  # Global styles
├── lib/
│   ├── types.ts                         # TypeScript types
│   ├── auth-context.tsx                 # Authentication context
│   ├── api/
│   │   ├── storage.ts                   # localStorage utilities
│   │   ├── auth.ts                      # Auth API
│   │   └── customer.ts                  # Customer API
│   └── utils/
│       └── helpers.ts                   # Utility functions
├── package.json
├── next.config.ts
├── tsconfig.json
└── README.md
```

## 🚀 Cài đặt và chạy

### 1. Cài đặt dependencies

```bash
cd frontend
npm install
```

### 2. Chạy development server

```bash
npm run dev
```

Mở trình duyệt tại [http://localhost:3000](http://localhost:3000)

### 3. Build cho production

```bash
npm run build
npm start
```

## 📱 Hướng dẫn sử dụng

### Đăng ký tài khoản mới

1. Truy cập `/auth/register`
2. Điền thông tin:
   - Họ và tên
   - Email
   - Số điện thoại
   - Mật khẩu
3. Đồng ý với điều khoản
4. Click "Đăng ký"

### Đăng nhập

1. Truy cập `/auth/login`
2. Nhập email hoặc số điện thoại + mật khẩu
3. Click "Đăng nhập"

### Quy trình khách hàng (Customer Flow)

#### Bước 1: Đăng ký thành viên

1. Sau khi đăng nhập, vào **"Hồ sơ & Thành viên"**
2. Click **"Đăng ký thành viên ngay"**
3. Điền thông tin:
   - Ngày sinh
   - Giới tính
   - Địa chỉ chi tiết
   - Quận/Huyện, Tỉnh/Thành phố
4. Click **"Gửi yêu cầu thành viên"**
5. Trạng thái: **PENDING** (chờ phê duyệt)

> **Lưu ý**: Trong môi trường demo, bạn có thể tự chuyển trạng thái sang ACTIVE bằng cách sửa trong localStorage

#### Bước 2: Đăng ký thẻ thành viên

1. Sau khi trạng thái thành viên là **ACTIVE**, vào **"Thẻ thành viên"**
2. Chọn hạng thẻ:
   - **Default**: Miễn phí
   - **Gold**: 150,000đ phát hành + 50,000đ/năm
   - **VIP**: 250,000đ phát hành + 100,000đ/năm
3. Click **"Gửi yêu cầu phát hành thẻ"**
4. Thẻ được tạo với trạng thái **PENDING_APPROVAL** (hoặc **ACTIVE** tùy cấu hình)

#### Bước 3: Xem thẻ và điểm thưởng

- **Thẻ thành viên**: Hiển thị E-Card với thông tin đầy đủ, QR code, và liên kết chia sẻ
- **Điểm thưởng**: Xem số dư điểm và lịch sử giao dịch

## 🎨 Features

### ✅ Authentication

- Đăng ký tài khoản mới (role: CUSTOMER)
- Đăng nhập với email hoặc số điện thoại
- Session management với localStorage
- Auto-redirect dựa trên role

### ✅ Customer Dashboard

- Tổng quan trạng thái thành viên
- Tổng quan thẻ thành viên
- Tổng quan điểm thưởng
- Quick actions

### ✅ Profile & Member Management

- Cập nhật thông tin tài khoản
- Đăng ký thành viên mới
- Cập nhật hồ sơ thành viên
- Hiển thị trạng thái thành viên

### ✅ Membership Card (E-Card)

- Đăng ký thẻ với nhiều hạng
- Hiển thị E-Card với design đẹp
- QR Code (placeholder)
- Copy liên kết thẻ
- Thông tin chi tiết thẻ

### ✅ Points System

- Hiển thị số dư điểm hiện tại
- Tổng điểm đã tích/đã sử dụng
- Lịch sử giao dịch điểm
- Bộ lọc theo thời gian

### ✅ Activity Logs

- Danh sách hoạt động gần đây
- Mô tả chi tiết từng hoạt động

### ✅ Responsive Design

- Mobile-first approach
- Sidebar navigation (desktop) / Hamburger menu (mobile)
- Responsive tables và cards

## 🔐 Fake API Layer

Ứng dụng sử dụng **localStorage** để mô phỏng backend API:

### Storage Keys

- `eloyalty_users`: Danh sách người dùng
- `eloyalty_members`: Danh sách thành viên
- `eloyalty_card_types`: Các loại thẻ
- `eloyalty_membership_cards`: Thẻ thành viên
- `eloyalty_point_transactions`: Giao dịch điểm
- `eloyalty_point_balances`: Số dư điểm
- `eloyalty_auth_session`: Session đăng nhập
- `eloyalty_activity_logs`: Nhật ký hoạt động

### Khởi tạo dữ liệu mặc định

Khi chạy lần đầu, hệ thống tự động tạo 3 loại thẻ:

1. **Default**: Miễn phí
2. **Gold**: 150,000đ / 50,000đ
3. **VIP**: 250,000đ / 100,000đ

### Simulated API Delay

Tất cả API calls có delay 150ms để mô phỏng network latency.

## 🧪 Testing Manual

### Test Flow - Customer Journey

1. **Đăng ký tài khoản**
   - Email: `test@example.com`
   - Phone: `0912345678`
   - Password: `test123`

2. **Đăng ký thành viên**
   - Điền đầy đủ thông tin
   - Kiểm tra trạng thái PENDING

3. **Chuyển trạng thái thành ACTIVE** (manual trong localStorage):
   ```javascript
   // Mở Console trong DevTools
   const members = JSON.parse(localStorage.getItem('eloyalty_members'));
   members[0].status = 'ACTIVE';
   localStorage.setItem('eloyalty_members', JSON.stringify(members));
   // Reload page
   ```

4. **Đăng ký thẻ**
   - Chọn hạng thẻ
   - Gửi yêu cầu
   - Xem E-Card

5. **Kiểm tra điểm thưởng**
   - Mặc định: 0 điểm
   - Có thể thêm transaction thủ công trong localStorage

## 🔧 Configuration

### Environment Variables

Hiện tại không cần env variables. Mọi cấu hình nằm trong code.

Trong production, bạn có thể thêm:

```env
NEXT_PUBLIC_API_URL=https://api.eloyaltycard.com
```

### Tailwind CSS

Cấu hình trong `globals.css` với custom CSS variables:

```css
:root {
  --primary: #10b981;
  --primary-dark: #059669;
  --secondary: #6366f1;
  --danger: #ef4444;
  --border: #e5e7eb;
  /* ... */
}
```

## 📝 TypeScript Types

Tất cả types được định nghĩa trong `lib/types.ts`:

- `User`, `UserRole`
- `Member`, `MemberStatus`
- `MembershipCard`, `CardStatus`
- `CardType`
- `PointTransaction`, `PointDirection`
- `PointBalance`
- `ActivityLog`

## 🎯 Planned Features (Future)

- [ ] Real backend integration with FastAPI
- [ ] Actual QR code generation
- [ ] Image upload for avatars
- [] Email/SMS notifications
- [ ] Advanced analytics
- [ ] Staff & Admin UI
- [ ] Multi-language support
- [ ] Dark mode
- [ ] Print card to PDF
- [ ] Export data

## ⚠️ Important Notes

### Security (Demo Only)

- ❌ Passwords stored in plain text
- ❌ No HTTPS enforcement
- ❌ No CSRF protection
- ❌ No rate limiting
- ❌ localStorage not encrypted

**Trong production**:
- ✅ Hash passwords with bcrypt/Argon2
- ✅ Use JWT or session tokens
- ✅ HTTPS only
- ✅ Implement CSRF protection
- ✅ Rate limiting
- ✅ Proper backend API

### Data Persistence

- Dữ liệu lưu trong localStorage
- Dữ liệu **mất** khi clear browser data
- Không sync giữa các devices
- Không có backup tự động

## 🐛 Troubleshooting

### Network interface error khi chạy `npm run dev`

```
Unhandled Rejection: NodeError [SystemError]: A system error occurred: uv_interface_addresses...
```

**Giải pháp**: Error này không ảnh hưởng đến functionality. Server vẫn chạy bình thường tại `http://localhost:3000`

### Không thể đăng nhập sau khi đăng ký

**Giải pháp**: Kiểm tra Console để xem lỗi. Nếu cần, clear localStorage và thử lại.

### Dữ liệu bị mất sau khi reload

**Giải pháp**: Nếu dùng Incognito/Private mode, localStorage sẽ bị xóa. Sử dụng normal mode.

### Thành viên không thể đăng ký thẻ

**Giải pháp**: Đảm bảo trạng thái thành viên là `ACTIVE`. Có thể chuyển thủ công trong localStorage.

## 📚 Resources

- [Next.js Documentation](https://nextjs.org/docs)
- [Tailwind CSS](https://tailwindcss.com/docs)
- [SWR](https://swr.vercel.app/)
- [TypeScript](https://www.typescriptlang.org/docs/)

## 👨‍💻 Development Notes

### Code Style

- **UI Text**: Tiếng Việt
- **Code Comments**: English
- **Component Names**: PascalCase
- **File Names**: kebab-case
- **CSS Classes**: Tailwind utilities

### Best Practices Followed

- ✅ TypeScript strict mode
- ✅ Client/Server component separation
- ✅ Reusable components
- ✅ Responsive design
- ✅ Accessible UI
- ✅ Error handling
- ✅ Loading states
- ✅ Form validation

## 📄 License

Dự án này được tạo ra cho mục đích học tập và demo.

---

**Built with ❤️ using Next.js 16 + TypeScript + Tailwind CSS**
