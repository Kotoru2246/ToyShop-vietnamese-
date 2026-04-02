/* ====================================================
   KidToy Land - Dữ liệu sản phẩm dùng chung
   File này được import bởi products.js và product-detail.js
   ==================================================== */

const products = [
  {
    id: 1,
    name: "Bộ xếp hình LEGO Classic 500 mảnh",
    category: "lap_rap",
    price: 450000,
    date: "2026-03-10",
    popular: true,
    discount: 0,
    stock: 25,
    status: "con_hang",
    image: "https://images.unsplash.com/photo-1596461404969-9ae70f2830c1?w=400&h=300&fit=crop",
    description: "Bộ xếp hình LEGO Classic 500 mảnh giúp bé phát triển tư duy sáng tạo và khả năng logic. Với 500 mảnh ghép đa dạng màu sắc, bé có thể tự do sáng tạo nên vô vàn mô hình từ xe hơi, ngôi nhà đến các loài động vật. Chất liệu nhựa ABS cao cấp, an toàn tuyệt đối cho trẻ từ 4 tuổi trở lên. Phù hợp làm quà tặng sinh nhật, Tết cho bé yêu."
  },
  {
    id: 2,
    name: "Gấu bông Teddy Bear cao cấp 50cm",
    category: "thu_bong",
    price: 320000,
    date: "2026-03-08",
    popular: true,
    discount: 10,
    stock: 15,
    status: "con_hang",
    image: "https://images.unsplash.com/photo-1558618666-fcd25c85f82e?w=400&h=300&fit=crop",
    description: "Gấu bông Teddy Bear cao cấp 50cm với lông mịn siêu mềm, bề mặt sạch sẽ và an toàn cho bé. Bông PP 3D bên trong giúp gấu giữ form đẹp lâu dài. Gấu có thể giặt máy ở chế độ nhẹ. Đây là người bạn đồng hành lý tưởng cho bé trong giấc ngủ và những giờ chơi thú vị."
  },
  {
    id: 3,
    name: "Xe điều khiển từ xa Monster Truck",
    category: "dieu_khien",
    price: 550000,
    date: "2026-03-05",
    popular: false,
    discount: 15,
    stock: 8,
    status: "con_hang",
    image: "https://images.unsplash.com/photo-1566576912321-d58ddd7a6088?w=400&h=300&fit=crop",
    description: "Xe điều khiển từ xa Monster Truck tỉ lệ 1:16 với 4 bánh lớn chống sốc, chạy được trên mọi địa hình. Pin sạc lithium cho thời gian chơi đến 30 phút. Tay cầm điều khiển 2.4GHz cho tín hiệu ổn định, tầm xa 50m. Tốc độ tối đa 15km/h, phù hợp bé từ 6 tuổi trở lên."
  },
  {
    id: 4,
    name: "Bộ đồ chơi bác sĩ nhí 18 chi tiết",
    category: "giao_duc",
    price: 280000,
    date: "2026-02-28",
    popular: false,
    discount: 0,
    stock: 0,
    status: "het_hang",
    image: "https://images.unsplash.com/photo-1515488042361-ee00e0ddd4e4?w=400&h=300&fit=crop",
    description: "Bộ đồ chơi bác sĩ nhí 18 chi tiết giúp bé nhập vai bác sĩ với đầy đủ dụng cụ y tế thu nhỏ: ống nghe, nhiệt kế, kim tiêm, lọ thuốc, kính, bảng ghi chép. Chất liệu nhựa nguyên sinh không độc hại, bo góc an toàn. Giúp bé hiểu về sức khỏe, giảm sợ khi đi khám bệnh."
  },
  {
    id: 5,
    name: "Robot lắp ráp thông minh STEM",
    category: "lap_rap",
    price: 680000,
    date: "2026-03-20",
    popular: true,
    discount: 0,
    stock: 12,
    status: "con_hang",
    image: "https://images.unsplash.com/photo-1587654780291-39c9404d7dd0?w=400&h=300&fit=crop",
    description: "Robot lắp ráp thông minh STEM 3-trong-1 có thể biến hình thành robot, xe tải hoặc máy bay. Bộ 350 chi tiết kèm hướng dẫn từng bước. Giúp bé phát triển tư duy STEM (Khoa học, Công nghệ, Kỹ thuật, Toán học). Chạy bằng motor nhỏ kèm theo, phù hợp bé từ 8 tuổi."
  },
  {
    id: 6,
    name: "Bộ bút màu vẽ 120 chi tiết cao cấp",
    category: "giao_duc",
    price: 195000,
    date: "2026-03-15",
    popular: false,
    discount: 20,
    stock: 5,
    status: "con_hang",
    image: "https://images.unsplash.com/photo-1513542789411-b6a5d4f31634?w=400&h=300&fit=crop",
    description: "Bộ bút màu vẽ 120 chi tiết bao gồm: 36 bút sáp, 24 bút dạ, 24 bút chì màu, 12 màu nước, dụng cụ vẽ và tẩy. Hộp đựng tiện lợi dạng vali, dầy đặn. Mực an toàn không độc, dễ rửa sạch. Quà tặng lý tưởng cho bé yêu thích hội họa, phát triển khả năng nghệ thuật."
  },
  {
    id: 7,
    name: "Bộ đồ chơi nhà bếp mini 25 chi tiết",
    category: "giao_duc",
    price: 420000,
    date: "2026-02-20",
    popular: false,
    discount: 0,
    stock: 20,
    status: "con_hang",
    image: "https://images.unsplash.com/photo-1530982011887-3cc11cc85693?w=400&h=300&fit=crop",
    description: "Bộ đồ chơi nhà bếp mini 25 chi tiết mô phỏng trung thực gian bếp thu nhỏ. Bao gồm bếp nấu, chảo, nồi, dao, thớt, rau củ và thực phẩm giả. Có đèn LED và âm thanh. Giúp bé học nấu ăn, nhận biết thực phẩm và phát triển kỹ năng xã hội qua trò chơi nhập vai."
  },
  {
    id: 8,
    name: "Búp bê thời trang Barbie Dream",
    category: "thu_bong",
    price: 350000,
    date: "2026-03-18",
    popular: true,
    discount: 5,
    stock: 18,
    status: "con_hang",
    image: "https://images.unsplash.com/photo-1551987648-020e7e0da027?w=400&h=300&fit=crop",
    description: "Búp bê thời trang Barbie Dream phiên bản đặc biệt với 3 bộ trang phục sang trọng. Tóc mềm mượt có thể tạo nhiều kiểu. Các khớp tay chân linh hoạt, giúp búp bê tạo nhiều tư thế. Kèm theo phụ kiện: túi xách, giày, kính mắt. Phù hợp bé gái từ 3 tuổi trở lên."
  },
  {
    id: 9,
    name: "Cầu trượt nhà bóng mini trong nhà",
    category: "van_dong",
    price: 1200000,
    date: "2026-03-22",
    popular: true,
    discount: 0,
    stock: 6,
    status: "con_hang",
    image: "https://images.unsplash.com/photo-1558618047-3c8c76ca7d13?w=400&h=300&fit=crop",
    description: "Cầu trượt nhà bóng mini 3 trong 1 gồm cầu trượt, xích đu nhỏ và khung rổ bóng. Chất liệu nhựa HDPE dày dặn, chịu lực tốt lên đến 50kg. Chân đế chống trượt, viền bo an toàn. Lắp đặt dễ dàng không cần ốc vít. Phù hợp bé 1-5 tuổi chơi trong nhà hoặc sân vườn."
  },
  {
    id: 10,
    name: "Xe đạp 3 bánh trẻ em 1-3 tuổi",
    category: "van_dong",
    price: 890000,
    date: "2026-03-01",
    popular: false,
    discount: 0,
    stock: 14,
    status: "con_hang",
    image: "https://images.unsplash.com/photo-1520302630591-fd1120be1687?w=400&h=300&fit=crop",
    description: "Xe đạp 3 bánh cho bé 1-3 tuổi với khung thép chắc chắn và bánh cao su chống trượt. Có tay đẩy cho ba mẹ phía sau, mái che nắng mưa, giỏ đựng đồ. Ghế ngồi êm ái có dây đai an toàn. Bàn đạp có thể gấp gọn khi ba mẹ đẩy. Trọng lượng nhẹ, dễ mang theo."
  },
  {
    id: 11,
    name: "Máy bay điều khiển từ xa 4 cánh",
    category: "dieu_khien",
    price: 750000,
    date: "2026-03-25",
    popular: true,
    discount: 10,
    stock: 10,
    status: "con_hang",
    image: "https://images.unsplash.com/photo-1473968512647-3e447244af8f?w=400&h=300&fit=crop",
    description: "Máy bay điều khiển từ xa 4 cánh mini drone cho bé. Chế độ bay ổn định tự động giữ cao độ, 3 tốc độ bay. Có đèn LED đa sắc, chụp ảnh 720p. Pin sạc USB bay được 12 phút. Tay cầm nhỏ gọn dễ thao tác. Chống va đập tốt, phù hợp bé từ 8 tuổi hoặc người mới tập bay."
  },
  {
    id: 12,
    name: "Thú nhồi bông khủng long bông 60cm",
    category: "thu_bong",
    price: 260000,
    date: "2026-02-14",
    popular: false,
    discount: 0,
    stock: 0,
    status: "het_hang",
    image: "https://images.unsplash.com/photo-1564254028-6a55d95c5dbc?w=400&h=300&fit=crop",
    description: "Thú nhồi bông khủng long bông 60cm thiết kế dễ thương, lông nhung mịn mềm. Nhiều màu sắc tươi sáng cho bé chọn: xanh lá, hồng, tím, vàng. Bông nhồi PP3D đàn hồi tốt, giặt máy được. Đạt tiêu chuẩn an toàn đồ chơi EN71 châu Âu. Quà tặng sinh nhật ý nghĩa cho bé."
  },
  {
    id: 13,
    name: "Bộ ghép hình puzzle 1000 mảnh",
    category: "giao_duc",
    price: 230000,
    date: "2026-03-12",
    popular: false,
    discount: 0,
    stock: 30,
    status: "con_hang",
    image: "https://images.unsplash.com/photo-1611996575749-79a3a250f948?w=400&h=300&fit=crop",
    description: "Bộ ghép hình puzzle 1000 mảnh hình phong cảnh thiên nhiên tươi đẹp. In ấn sắc nét trên bìa cứng cao cấp, mảnh ghép khít chặt không bong tróc. Kích thước hoàn chỉnh 70x50cm. Rèn luyện tính kiên nhẫn, tư duy không gian và sự tập trung cho bé. Phù hợp bé từ 6 tuổi và cả gia đình."
  },
  {
    id: 14,
    name: "Đàn piano điện tử mini cho bé",
    category: "giao_duc",
    price: 385000,
    date: "2026-03-17",
    popular: true,
    discount: 15,
    stock: 7,
    status: "con_hang",
    image: "https://images.unsplash.com/photo-1520523839897-bd0b52f945a0?w=400&h=300&fit=crop",
    description: "Đàn piano điện tử 37 phím cho bé với gần 100 âm thanh, nhạc beat và bài hát demo. Có micro thu âm kèm dây và loa ngoài trong. Chức năng ghi âm và phát lại. Chất liệu nhựa bền đẹp, phím đàn nhạy. Giúp bé làm quen với âm nhạc từ nhỏ. Phù hợp bé từ 3 tuổi."
  },
  {
    id: 15,
    name: "Bóng rổ mini kèm khung treo cửa",
    category: "van_dong",
    price: 175000,
    date: "2026-03-09",
    popular: false,
    discount: 0,
    stock: 50,
    status: "con_hang",
    image: "https://images.unsplash.com/photo-1546519638-68e109498ffc?w=400&h=300&fit=crop",
    description: "Bộ bóng rổ mini gắn cửa phòng cho bé chơi tại nhà. Bảng rổ kích thước 45x30cm, kèm 2 bóng cao su nhỏ và bơm tay. Lắp đặt dễ dàng bằng móc treo cửa, không cần khoan. Giúp bé vận động, rèn luyện phản xạ và sự khéo léo. Phù hợp mọi lứa tuổi từ 3 tuổi."
  },
  {
    id: 16,
    name: "Xe tăng điều khiển từ xa bắn đạn",
    category: "dieu_khien",
    price: 620000,
    date: "2026-03-23",
    popular: true,
    discount: 20,
    stock: 3,
    status: "con_hang",
    image: "https://images.unsplash.com/photo-1558618048-fbd1ca6bb0e3?w=400&h=300&fit=crop",
    description: "Xe tăng điều khiển từ xa tỉ lệ 1:18 có thể bắn đạn mềm an toàn. Xích bánh xoay 360 độ, tháp pháo xoay riêng biệt. Có đèn LED và âm thanh mô phỏng thực tế. Pin sạc USB chơi được 25 phút. Tay cầm 2.4GHz tầm xa 40m. Kèm 20 viên đạn mềm. Phù hợp bé trai từ 6 tuổi."
  },
  {
    id: 17,
    name: "Bộ xây dựng hạt nhựa Nano Block",
    category: "lap_rap",
    price: 310000,
    date: "2026-03-06",
    popular: false,
    discount: 0,
    stock: 22,
    status: "con_hang",
    image: "https://images.unsplash.com/photo-1566576912321-d58ddd7a6088?w=400&h=300&fit=crop",
    description: "Bộ xây dựng Nano Block siêu nhỏ với hơn 800 hạt nhựa kích thước mini. Lắp ghép thành các mô hình độc đáo: lâu đài, tàu vũ trụ, nhân vật hoạt hình. Kèm sách hướng dẫn từng bước chi tiết. Rèn luyện sự khéo léo, tỉ mỉ và tính kiên nhẫn. Dành cho bé từ 8 tuổi và cả người lớn."
  },
  {
    id: 18,
    name: "Gấu bông Doraemon 40cm chính hãng",
    category: "thu_bong",
    price: 430000,
    date: "2026-03-19",
    popular: true,
    discount: 10,
    stock: 11,
    status: "con_hang",
    image: "https://images.unsplash.com/photo-1558618666-fcd25c85f82e?w=400&h=300&fit=crop",
    description: "Gấu bông Doraemon 40cm phiên bản chính hãng bản quyền, lông nhung mềm mịn cao cấp. Thêu mặt tinh xảo, túi thần kỳ có thể mở ra. Bông nhồi 100% PP an toàn, giặt máy không biến dạng. Sản phẩm đạt tiêu chuẩn an toàn đồ chơi quốc tế. Quà tặng hoàn hảo cho fan Doraemon mọi lứa tuổi."
  }
];

// ==================== HÀM TIỆN ÍCH DÙNG CHUNG ====================

/** Trả về tên danh mục tiếng Việt */
function getCategoryLabel(cat) {
  var map = {
    giao_duc:   "📚 Giáo dục",
    van_dong:   "⚽ Vận động",
    lap_rap:    "🧩 Lắp ráp",
    dieu_khien: "🚗 Điều khiển",
    thu_bong:   "🐻 Thú bông"
  };
  return map[cat] || cat;
}

/** Trả về nhãn trạng thái tiếng Việt */
function getStatusLabel(status) {
  var map = {
    con_hang:  "✅ Còn hàng",
    het_hang:  "❌ Hết hàng",
    sap_het:   "⚠️ Sắp hết",
    dang_giao: "🚚 Đang giao"
  };
  return map[status] || status;
}

/**
 * Tính trạng thái kho từ số lượng tồn
 * stock = 0   → "het_hang" (đỏ)
 * stock < 10  → "sap_het"  (vàng)
 * stock >= 10 → "con_hang" (xanh)
 */
function getStockStatus(stock) {
  if (stock === 0) return "het_hang";
  if (stock < 10)  return "sap_het";
  return "con_hang";
}

/** Trả về nhãn kèm icon từ số lượng tồn kho */
function getStockStatusLabel(stock) {
  return getStatusLabel(getStockStatus(stock));
}

/** Format giá tiền VND */
function formatPrice(price) {
  return price.toLocaleString("vi-VN") + "₫";
}
