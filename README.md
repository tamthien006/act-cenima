# 🎬 Hệ thống Quản lý Vé Xem Phim

Dự án hệ thống quản lý vé xem phim bao gồm Backend API, Web Admin, và Mobile App cho phép người dùng đặt vé, quản lý rạp phim, và xử lý thanh toán.

## 📋 Tổng quan dự án

Đây là dự án nhóm sinh viên xây dựng hệ thống đặt vé xem phim hoàn chỉnh với các chức năng:
- Đặt vé online
- Quản lý rạp/phòng chiếu
- Hệ thống thanh toán (đang phát triển)
- Quản lý thành viên và tích điểm
- Admin dashboard

## 👨‍💻 Vai trò của tôi

- Phát triển Backend bằng Node.js + Express.
- Xây dựng API và Model MongoDB.
- Phát triển một số màn hình Android bằng Java.
- Kết nối API với ứng dụng Android bằng Retrofit.
- Tham gia sửa lỗi và hoàn thiện các chức năng của hệ thống.

## 🏗️ Cấu trúc hệ thống

```
act-cenima/
├── server.js              # Entry point của backend
├── config/               # Cấu hình database, swagger
├── controllers/          # Xử lý logic business
├── models/              # Mongoose schemas
├── routes/              # API endpoints
├── middleware/          # Auth, error handling
├── admin-staff/         # Web admin (React)
├── app/                 # Mobile app (Android)
└── web/                 # Web client
```

## 🚀 Chức năng chính

### 1. Quản lý Người dùng & Auth
- Đăng ký/đăng nhập với JWT
- Phân quyền: User, Staff, Admin
- Quản lý profile người dùng
- Lịch sử đặt vé

### 2. Quản lý Phim & Lịch chiếu
- CRUD phim (Movie)
- Quản lý rạp chiếu (Cinema)
- Quản lý phòng chiếu (Room)
- Lịch chiếu (Schedule) với suất chiếu cụ thể
- Tìm kiếm phim theo tên, thể loại

### 3. Đặt Vé
- Chọn suất chiếu
- Chọn ghế (tránh trùng ghế)
- Áp dụng voucher/khuyến mãi
- Thêm combo (bắp nước)
- Tính giá tự động

### 4. Thanh toán
- Thanh toán tiền mặt
- Thanh toán thủ công
- Đang nghiên cứu tích hợp VNPAY Sandbox

### 5. Quản lý Thành viên
- Tiers thành viên (Silver, Gold, Platinum)
- Tích điểm khi đặt vé
- Đổi điểm lấy ưu đãi
- Log lịch sử tích điểm

### 6. Voucher & Khuyến mãi
- Tạo voucher code
- Điều kiện áp dụng (min amount, loại phim)
- Hạn sử dụng
- Số lần sử dụng giới hạn

### 7. Review & Đánh giá
- User đánh giá phim
- Rating 1-5 sao
- Comment review

### 8. Hỗ trợ khách hàng
- FAQ (Câu hỏi thường gặp)
- AI Chatbot (OpenAI integration)
- Support request ticket

### 9. Admin Dashboard
- Thống kê doanh thu
- Thống kê số vé bán
- Quản lý staff
- Quản lý membership tiers

## 🔧 Tech Stack

### Backend
- **Node.js** + **Express.js**
- **MongoDB** + **Mongoose**
- **JWT** cho authentication
- **Bcrypt** cho password hashing
- **Swagger** cho API documentation

### Frontend
- **React** (Admin web)
- **Android** (Mobile app)

### Libraries chính
- `express-validator` - Validate input
- `helmet` - Security headers
- `cors` - Cross-origin resource sharing
- `morgan` - HTTP logger
- `qrcode` - Generate QR code cho vé
- `openai` - AI chatbot
- `date-fns` - Xử lý ngày tháng

## 📡 API Endpoints chính

### Auth
- `POST /api/v1/auth/register` - Đăng ký
- `POST /api/v1/auth/login` - Đăng nhập
- `GET /api/v1/auth/me` - Lấy thông tin user

### Movies
- `GET /api/v1/movies` - Lấy danh sách phim
- `GET /api/v1/movies/:id` - Chi tiết phim
- `POST /api/v1/movies` - Tạo phim (admin)

### Tickets
- `POST /api/v1/tickets/book` - Đặt vé
- `GET /api/v1/tickets/me` - Lấy vé của user
- `POST /api/v1/tickets/checkin` - Check-in vé (staff)
- `PUT /api/v1/tickets/:id/cancel` - Hủy vé

### Payments
- `POST /api/v1/payments` - Tạo thanh toán
- `GET /api/v1/payments/:id` - Chi tiết thanh toán
- `POST /api/v1/payments/vnpay` - Thanh toán VNPAY (đang phát triển)

### Membership
- `GET /api/v1/membership/me` - Thông tin thành viên
- `POST /api/v1/membership/redeem` - Đổi điểm

## 💳 Thanh toán (Đang phát triển)

### Hiện tại
- Cash (tiền mặt tại quầy)
- Card (thẻ)
- Manual (nhập thủ công)

### Sẽ tích hợp
- **VNPAY**: Gateway thanh toán quốc tế Việt Nam
  - Redirect user đến trang VNPAY
  - Callback sau khi thanh toán
  - Verify signature
  
- **MOMO**: Ví điện tử
  - QR code payment
  - App-to-app payment
  - Callback handling

## 🔐 Security
- Password hashing với bcrypt
- JWT token authentication
- Rate limiting (100 req/hour)
- Input validation với express-validator
- MongoDB injection prevention
- XSS protection
- CORS enabled

## 🗄️ Database Schema chính

### User
```javascript
{
  name: String,
  email: String,
  password: String (hashed),
  phone: String,
  role: 'user' | 'staff' | 'admin',
  membershipTier: ObjectId,
  points: Number
}
```

### Movie
```javascript
{
  title: String,
  description: String,
  duration: Number (phút),
  genre: [String],
  poster: String,
  rating: Number
}
```

### Ticket
```javascript
{
  user: ObjectId,
  schedule: ObjectId,
  seats: [String],
  totalAmount: Number,
  status: 'pending' | 'confirmed' | 'cancelled',
  paymentStatus: 'pending' | 'completed',
  qrCode: String
}
```

### Payment
```javascript
{
  ticketId: ObjectId,
  userId: ObjectId,
  amount: Number,
  method: 'cash' | 'card' | 'vnpay' | 'momo',
  status: 'pending' | 'success' | 'failed',
  transactionId: String
}
```

## 🚀 Cách chạy dự án

### Backend
```bash
# Cài đặt dependencies
npm install

# Cấu hình environment variables
# Copy .env.example sang .env và điền thông tin

# Chạy development server
npm run dev

# Server sẽ chạy trên port 4000
```

### Admin Web
```bash
cd admin-staff
npm install
npm run dev
```

### Mobile App
```bash
# Mở project trong Android Studio
# Sync Gradle
# Run trên emulator hoặc device
```

## 📱 Mobile App Configuration

API base URL: `http://10.0.2.2:4000/api/v1` (cho Android emulator)

## 🔮 Tính năng sắp tới

1. **Thanh toán online hoàn chỉnh**
   - Tích hợp VNPAY SDK
   - Tích hợp MOMO API
   - Webhook handling

2. **Push notifications**
   - Thông báo suất chiếu sắp tới
   - Thông báo khuyến mãi

3. **Real-time seat selection**
   - WebSocket để sync ghế
   - Lock ghế tạm thời

4. **Advanced analytics**
   - Heatmap ghế phổ biến
   - Phân tích hành vi user

5. **Multi-language support**
   - Tiếng Việt, English

## 👥 Team

Dự án được thực hiện bởi nhóm sinh viên:
- Backend API
- Admin Dashboard  
- Mobile Application

# 🚀 Hướng dẫn cài đặt và sử dụng

## 1. Clone repository

```bash
git clone https://github.com/your-username/act-cenima.git
cd act-cenima
```

---

## 2. Cài đặt Backend

```bash
npm install
```

Tạo file `.env` và cấu hình các biến môi trường:

```env
PORT=4000
MONGODB_URI=mongodb://127.0.0.1:27017/act-cinema
JWT_SECRET=your_secret_key
```

Khởi động server:

```bash
npm run dev
```

Backend sẽ chạy tại:

```
http://localhost:4000
```

Swagger API:

```
http://localhost:4000/api-docs
```

---

## 3. Chạy MongoDB

Đảm bảo MongoDB Community Server đã được cài đặt và đang chạy.

Kiểm tra bằng MongoDB Compass hoặc:

```bash
mongod
```

---

## 4. Chạy Admin Web

```bash
cd admin-staff
npm install
npm run dev
```

Sau khi chạy thành công:

```
http://localhost:5173
```

---

## 5. Chạy Mobile App

- Mở thư mục `app/` bằng Android Studio.
- Sync Gradle.
- Cấu hình API Base URL:

```java
http://10.0.2.2:4000/api/v1
```

(10.0.2.2 dùng cho Android Emulator.)

Sau đó chạy ứng dụng trên Emulator hoặc thiết bị thật.

---

# 📱 Hướng dẫn sử dụng

### Người dùng

1. Đăng ký tài khoản.
2. Đăng nhập.
3. Chọn phim.
4. Chọn suất chiếu.
5. Chọn ghế.
6. Thêm combo (nếu có).
7. Áp dụng voucher.
8. Xác nhận đặt vé.
9. Thanh toán (hoặc chọn thanh toán tại quầy nếu chưa tích hợp online).
10. Xem vé trong mục **Vé của tôi**.
11. Đưa mã QR cho nhân viên khi check-in.

---

### Quản trị viên

1. Đăng nhập Admin.
2. Quản lý phim.
3. Quản lý lịch chiếu.
4. Quản lý phòng chiếu.
5. Quản lý voucher.
6. Quản lý thành viên.
7. Theo dõi doanh thu.
8. Kiểm tra danh sách vé.
9. Check-in vé bằng QR.

---

# 📝 Ghi chú

- Dự án sử dụng MongoDB.
- Thanh toán VNPAY đang trong quá trình hoàn thiện.
- Không commit file `.env`.
- Nếu sử dụng Android Emulator, API phải là:

```text
http://10.0.2.2:4000/api/v1
```

- Nếu chạy trên điện thoại thật, thay bằng IP của máy tính:

```text
http://192.168.x.x:4000/api/v1
```
