const crypto = require('crypto');

/**
 * Tool test HMAC-SHA512 cho VNPAY
 *
 * Cách dùng:
 * 1. Chạy backend, lấy log `[VNPAY][CREATE] signData = ...`
 * 2. Copy toàn bộ chuỗi signData dán vào biến SIGN_DATA bên dưới
 * 3. Điền VNP_HASH_SECRET đúng như trong file .env của bạn
 * 4. Chạy lệnh:  node sha512.js
 * 5. So sánh HASH in ra với vnp_SecureHash trong URL
 */

// TODO: DÁN signData bạn log được vào đây (giữ nguyên y chang)
const SIGN_DATA = `vnp_Amount=1234500&vnp_Command=pay&vnp_CreateDate=20251202212741&vnp_CurrCode=VND&vnp_ExpireDate=20251203212741&vnp_IpAddr=192.168.0.106&vnp_Locale=vn&vnp_OrderInfo=Thanh+toan+ve+phim+-+ticket+692ef75bfff51043b3293d69&vnp_OrderType=billpayment&vnp_ReturnUrl=http%3A%2F%2F192.168.0.108%3A5000%2Fapi%2Fv1%2Fpayments%2Fvnpay%2Freturn&vnp_TmnCode=TIVE04GE&vnp_TxnRef=ORD-1764685661451-293d69&vnp_Version=2.1.0`;

// TODO: ĐIỀN VNP_HASH_SECRET (giống hệt trong .env)
const SECRET = '9TF2XQHCMI7TBQYJA4K4XXWUYROUWOO1';

if (!SIGN_DATA || SIGN_DATA.includes('signData = vnp_Amount=1234500&vnp_Command=pay&vnp_CreateDate=20251202212741&vnp_CurrCode=VND&vnp_ExpireDate=20251203212741&vnp_IpAddr=192.168.0.106&vnp_Locale=vn&vnp_OrderInfo=Thanh+toan+ve+phim+-+ticket+692ef75bfff51043b3293d69&vnp_OrderType=billpayment&vnp_ReturnUrl=http%3A%2F%2F192.168.0.108%3A5000%2Fapi%2Fv1%2Fpayments%2Fvnpay%2Freturn&vnp_TmnCode=TIVE04GE&vnp_TxnRef=ORD-1764685661451-293d69&vnp_Version=2.1.0')) {
  console.error('Vui lòng dán đầy đủ SIGN_DATA từ log vào biến SIGN_DATA trong file sha512.js');
  process.exit(1);
}

if (!SECRET || SECRET === '9TF2XQHCMI7TBQYJA4K4XXWUYROUWOO1') {
  console.warn('⚠ Đang dùng SECRET mặc định trong file. Hãy chắc chắn đây là đúng VNP_HASH_SECRET trong .env');
}

const hmac = crypto.createHmac('sha512', SECRET);
const hash = hmac.update(SIGN_DATA, 'utf8').digest('hex');

console.log('SIGN_DATA =');
console.log(SIGN_DATA);
console.log('\nHASH (HMAC-SHA512) =');
console.log(hash);
