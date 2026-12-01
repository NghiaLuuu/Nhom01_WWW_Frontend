document.addEventListener('DOMContentLoaded', () => {
  const slides = document.querySelectorAll('.slide');
  const totalSlides = slides.length;
  let currentSlide = 0;

  const slideSelect = document.getElementById('slideSelect');
  const slideIndicator = document.getElementById('slideIndicator');
  const btnPrev = document.getElementById('btnPrev');
  const btnNext = document.getElementById('btnNext');
  const btnFullscreen = document.getElementById('btnFullscreen');
  const btnCheatsheet = document.getElementById('btnCheatsheet');
  const cheatsheetDrawer = document.getElementById('cheatsheetDrawer');
  const drawerClose = document.getElementById('drawerClose');
  const scriptContent = document.getElementById('scriptContent');
  const qaContent = document.getElementById('qaContent');
  const drawerSlideNumber = document.getElementById('drawerSlideNumber');
  const slideProgressBar = document.getElementById('slideProgressBar');
  const slideDots = document.getElementById('slideDots');

  // Initialize interactive slide dots
  if (slideDots) {
    slideDots.innerHTML = '';
    for (let i = 0; i < totalSlides; i++) {
      const dot = document.createElement('div');
      dot.className = 'slide-dot' + (i === 0 ? ' active' : '');
      dot.setAttribute('data-index', i);
      dot.title = `Nhảy đến Slide ${i + 1}`;
      dot.addEventListener('click', () => showSlide(i));
      slideDots.appendChild(dot);
    }
  }

  // Speaker notes data for all 8 slides - Friendly, Natural, No Code Jargon
  const cheatsheetData = {
    0: {
      script: `<p><strong>Lời thoại gợi ý khi thuyết trình Slide 1:</strong></p>
      <p><em>"Kính thưa Thầy Cô và các bạn! Hôm nay em xin đại diện nhóm trình bày về phần Trí tuệ Nhân tạo trong hệ thống VEXE."</em></p>
      <p><em>"Điểm đầu tiên em muốn làm rõ là sự kết hợp giữa <strong>LLM</strong> và <strong>RAG</strong> trong trợ lý ảo chatbot:</em></p>
      <p><em>• <strong>LLM</strong> giống như một 'bộ não ngôn ngữ' rất thông minh. Nó hiểu được câu hỏi tự nhiên của khách và biết cách nói chuyện lịch sự, trôi chảy như người thật.</em></p>
      <p><em>• Tuy nhiên, nếu chỉ dùng LLM một mình thì nó có thể bị hiện tượng 'nói bừa' (ảo giác), ví dụ tự bịa ra giá vé hay chuyến xe không có thật.</em></p>
      <p><em>• Vì thế nhóm em áp dụng kỹ thuật <strong>RAG</strong>. Nguyên tắc của RAG rất đơn giản: Giống như một nhân viên tư vấn, <strong>trước khi trả lời khách thì phải mở cơ sở dữ liệu thật ra tra cứu</strong>. Khi tìm thấy chuyến xe có thật, AI sẽ đưa dữ liệu đó cho LLM để tổng hợp thành câu trả lời hoàn chỉnh."</em></p>
      <p><em>"Quy trình 4 bước gồm: Khách hỏi $\\to$ Tra cứu kho vé $\\to$ Đính kèm vé thật $\\to$ AI trả lời tự nhiên và chính xác 100%."</em></p>`,
      qa: `<div class="qa-item">
        <div class="qa-q">Thầy cô hỏi: Tại sao cần RAG mà không huấn luyện (fine-tune) thẳng vào LLM?</div>
        <div class="qa-a"><strong>Trả lời:</strong> Giá vé, lịch xe chạy và số ghế trống thay đổi liên tục từng phút. Ta không thể huấn luyện lại mô hình AI mỗi 5 phút được. RAG cho phép LLM đọc trực tiếp kho dữ liệu động mới nhất mà không tốn chi phí huấn luyện lại.</div>
      </div>`
    },
    1: {
      script: `<p><strong>Lời thoại gợi ý khi thuyết trình Slide 2:</strong></p>
      <p><em>"Sau khi đã có RAG, nhóm em giải quyết tiếp một bài toán quan trọng: <strong>Làm sao để tìm kiếm dữ liệu vector chính xác, không bị lẫn lộn nội dung?</strong>"</em></p>
      <p><em>"Nếu chúng ta gom tất cả mọi thứ: giờ chạy, giá vé, tiện ích xe, bến bãi vào chung một kho vector lớn, thì khi khách hỏi về tiện ích 'xe có wifi không', hệ thống rất dễ tìm nhầm sang các chuyến xe.</em></p>
      <p><em>Để giải quyết, nhóm em chia tri thức thành <strong>3 ngăn độc lập</strong>:</em></p>
      <p><em>1. <strong>Ngăn Chuyến Xe</strong>: Chuyên về giờ xuất bến, ngày đi, giá vé và số chỗ trống.</em></p>
      <p><em>2. <strong>Ngăn Tuyến Đường</strong>: Chuyên về khoảng cách bao nhiêu km, đi mất mấy tiếng, điểm đón trả ở đâu.</em></p>
      <p><em>3. <strong>Ngăn Dòng Xe</strong>: Chuyên về tiện ích như ghế massage, wifi, TV, cổng sạc.</em></p>
      <p><em>Nhờ có bộ phân loại ý định, khách hỏi về vấn đề gì thì AI chỉ tìm đúng trong ngăn đó. Điều này giúp <strong>giảm 70% phạm vi tìm kiếm</strong>, tốc độ phản hồi nhanh gấp 3 lần và triệt tiêu hoàn toàn việc nhầm lẫn thông tin."</em></p>`,
      qa: `<div class="qa-item">
        <div class="qa-q">Thầy cô hỏi: Làm sao hệ thống biết khách đang hỏi về Chuyến xe hay Dòng xe?</div>
        <div class="qa-a"><strong>Trả lời:</strong> Hệ thống có bộ nhận diện từ khóa và ngữ cảnh tiếng Việt (Intent Classifier) chạy trước. Nếu câu hỏi chứa từ 'wifi, massage, loại xe' thì điều hướng sang ngăn Dòng xe; nếu chứa 'giờ chạy, giá vé, còn vé' thì điều hướng sang ngăn Chuyến xe.</div>
      </div>`
    },
    2: {
      script: `<p><strong>Lời thoại gợi ý khi thuyết trình Slide 3:</strong></p>
      <p><em>"Tiếp theo là phần <strong>Tracking - Theo dõi hành vi người dùng theo thời gian thực</strong>."</em></p>
      <p><em>"Để đề xuất được chuyến xe đúng ý khách, hệ thống cần lắng nghe khách đang quan tâm điều gì: họ xem tuyến nào, lọc mức giá nào, chọn xe gì.</em></p>
      <p><em>Tuy nhiên, có một bài toán thực tế là <strong>khách hay mở tab rồi đi làm việc khác</strong>. Nếu khách treo tab 2 tiếng mà ta tính là khách quan tâm 2 tiếng thì dữ liệu sẽ bị sai lệch hoàn toàn.</em></p>
      <p><em>Nhóm em đã xử lý bằng 2 cơ chế rất thực tế:</em></p>
      <p><em>• <strong>Chỉ tính thời gian thực sự tương tác (Active Time)</strong>: Khách rê chuột, cuộn trang thì mới tính thời gian quan tâm. Khi khách chuyển tab hoặc ngừng chạm quá 5 phút, hệ thống lập tức dừng đếm.</em></p>
      <p><em>• <strong>Ghép danh tính tự động</strong>: Khi khách mới vào xem ẩn danh, hệ thống vẫn lưu tạm thói quen. Ngay khi khách bấm Đăng nhập, toàn bộ lịch sử đó tự động gộp vào tài khoản để AI hiểu ngay nhu cầu của khách mà không bắt khách làm lại từ đầu."</em></p>`,
      qa: `<div class="qa-item">
        <div class="qa-q">Thầy cô hỏi: Việc gửi dữ liệu tracking liên tục có làm chậm website không?</div>
        <div class="qa-a"><strong>Trả lời:</strong> Dạ không ạ. Dữ liệu tracking được gửi định kỳ dạng tín hiệu nhịp tim (heartbeat) rất nhẹ (chỉ khoảng 150 bytes) và chạy ngầm bất đồng bộ, hoàn toàn không ảnh hưởng đến trải nghiệm lướt web của người dùng.</div>
      </div>`
    },
    3: {
      script: `<p><strong>Lời thoại gợi ý khi thuyết trình Slide 4:</strong></p>
      <p><em>"Từ những dữ liệu tracking thu thập được, AI sẽ tự động phân loại khách vào <strong>4 nhóm chân dung điển hình</strong>:</em></p>
      <p><em>1. <strong>Khách Mới (Lần đầu)</strong>: Khách lần đầu vào web, thường e ngại và sợ say xe $\to$ AI sẽ đưa ra hướng dẫn đặt vé 3 bước, mẹo chọn ghế chống say xe và voucher giảm giá 25%.</em></p>
      <p><em>2. <strong>Khách Đi Lại Cố Định (Commuter)</strong>: Khách hay đi lại giữa 2 nơi, ví dụ TP.HCM về quê Phú Yên $\to$ AI tập trung đề xuất vé về quê hoặc vé quay lại làm việc.</em></p>
      <p><em>3. <strong>Khách Khám Phá Đa Tuyến</strong>: Khách đi du lịch rất nhiều nơi (như tài khoản demo Lưu Trung Nghĩa với 32 vé qua 13 tỉnh thành) $\to$ AI tự động xếp hạng Top 4 điểm đến khách đi nhiều nhất.</em></p>
      <p><em>4. <strong>Khách Du Lịch Limousine</strong>: Khách thích đi xe cao cấp vào ban đêm (20h-23h) đi Đà Lạt, Nha Trang $\to$ AI ưu tiên xe phòng nằm VIP và giữ chỗ nhanh."</em></p>`,
      qa: `<div class="qa-item">
        <div class="qa-q">Thầy cô hỏi: Nếu một khách vừa đi làm vừa đi phượt thì xếp vào nhóm nào?</div>
        <div class="qa-a"><strong>Trả lời:</strong> Hệ thống tính điểm trọng số theo tần suất gần nhất. Nếu các vé gần đây là về quê thì ưu tiên nhóm Commuter; nếu hành vi tìm kiếm gần đây là xe đêm Đà Lạt thì tăng điểm cho nhóm Limousine du lịch.</div>
      </div>`
    },
    4: {
      script: `<p><strong>Lời thoại gợi ý khi thuyết trình Slide 5:</strong></p>
      <p><em>"Bây giờ em xin giải thích về <strong>Động cơ đề xuất thông minh</strong>. Vì sao nhóm em không dùng các câu lệnh lọc SQL đơn giản?"</em></p>
      <p><em>"Nếu chỉ dùng SQL đơn giản, ta chỉ lọc được những tiêu chí thô sơ như điểm đi, điểm đến. Hệ thống của nhóm em hoạt động theo mô hình <strong>'Kiềng 3 Chân'</strong>:</em></p>
      <p><em>• <strong>Chân 1 - Vị trí hiện tại</strong>: Nhận diện khách đang ở tỉnh nào qua IP/GPS để ưu tiên xe đón gần nhất.</em></p>
      <p><em>• <strong>Chân 2 - Chân dung thói quen</strong>: Nhận biết khách là người đi làm, khách mới hay khách hay đi nhiều nơi.</em></p>
      <p><em>• <strong>Chân 3 - Độ tương đồng ngữ nghĩa Vector</strong>: So khớp đặc tính chuyến xe với gu sở thích của khách.</em></p>
      <p><em>Điểm phù hợp của mỗi chuyến xe là sự kết hợp: 60% từ Thói quen hành vi + 40% từ Độ khớp Vector AI. Đặc biệt, mọi chuyến xe đều có lời giải thích minh bạch vì sao AI gợi ý chuyến đó, giúp khách hàng hoàn toàn yên tâm."</em></p>`,
      qa: `<div class="qa-item">
        <div class="qa-q">Thầy cô hỏi: Điểm khác biệt lớn nhất giữa lọc tìm kiếm thông thường và Đề xuất AI là gì?</div>
        <div class="qa-a"><strong>Trả lời:</strong> Tìm kiếm thông thường bắt người dùng phải tự gõ điểm đi, điểm đến và ngày đi. Còn Đề xuất AI tự động thấu hiểu nhu cầu của khách ngay khi vừa mở trang chủ mà khách không cần gõ bất kỳ chữ nào.</div>
      </div>`
    },
    5: {
      script: `<p><strong>Lời thoại gợi ý khi thuyết trình Slide 6:</strong></p>
      <p><em>"Tiếp theo, em xin trình bày 2 bài toán thực tế đầu tiên đã áp dụng rất thành công:</em></p>
      <p><em><strong>Bài toán 1: Dành cho Khách Hàng Mới (Trải nghiệm lần đầu):</strong></em></p>
      <p><em>Khách mới vào thường có tâm lý sợ say xe và chưa biết thao tác. Hệ thống không chỉ gợi ý vé xe, mà cung cấp trọn gói: Mã giảm giá 25%, cẩm nang 3 bước và đặc biệt là <strong>bí kíp vàng chống say xe 99%</strong>: khuyên khách chọn tầng dưới, dãy ghế số 3 đến số 6 ở giữa thân xe để có độ êm ái cao nhất.</em></p>
      <p><em><strong>Bài toán 2: Khách đi lại cố định giữa 2 thành phố (Thuật toán 50/50):</strong></em></p>
      <p><em>Khách quen có tuyến cố định TP.HCM ⇄ Phú Yên: ở TP.HCM thì gợi ý vé về quê; ở Phú Yên thì gợi ý vé vào TP.HCM.</em></p>
      <p><em>Đặc biệt, <strong>khi khách đang ở một thành phố thứ 3 như Nha Trang</strong>, nếu dồn hết 4 vé về một đầu thì sẽ thiếu sót. Hệ thống thông minh <strong>chia đều 50% vé về Phú Yên và 50% vé đi TP.HCM xen kẽ nhau</strong>, phục vụ hoàn hảo cả 2 chiều di chuyển của khách."</em></p>`,
      qa: `<div class="qa-item">
        <div class="qa-q">Thầy cô hỏi: Thuật toán 50/50 được cài đặt như thế nào?</div>
        <div class="qa-a"><strong>Trả lời:</strong> Hệ thống tách ứng viên thành 2 danh sách độc lập: danh sách đi TP.HCM (Trung tâm) và danh sách về Phú Yên (Quê nhà), sau đó chạy hàm xen kẽ (interleaveBalanced) để nhặt luân phiên từng chuyến xếp cạnh nhau trên màn hình.</div>
      </div>`
    },
    6: {
      script: `<p><strong>Lời thoại gợi ý khi thuyết trình Slide 7:</strong></p>
      <p><em>"Hai bài toán tiếp theo cũng cực kỳ ấn tượng:</em></p>
      <p><em><strong>Bài toán 3: Khách hàng đi lại nhiều nơi (Top 4 Điểm Đến):</strong></em></p>
      <p><em>Một khách hàng thân thiết đã đặt 32 vé qua 13 tỉnh thành (như tài khoản demo Lưu Trung Nghĩa). Nếu chỉ gợi ý 1 tuyến thì quá đơn điệu.</em></p>
      <p><em>Thuật toán AI tự động thống kê và xếp hạng đúng <strong>Top 4 điểm đến đi nhiều nhất</strong>: Đà Lạt (7 lần), Nha Trang (6 lần), Vũng Tàu (5 lần) và Phú Yên (4 lần). 4 thẻ xe được gắn huy hiệu thứ tự từ #1 đến #4 rất rõ ràng.</em></p>
      <p><em>Đặc biệt, khi khách đổi vị trí sang Nha Trang (vốn là Điểm đến #2), AI hiểu khách đang có mặt ở Nha Trang nên tự động đổi thành chuyến: <strong>'Điểm đến #2 (Nha Trang) ➜ Về TP.HCM'</strong>. Dãy 4 card vẫn đầy đủ thứ tự #1, #2, #3, #4 vô cùng liền mạch và hợp lý.</em></p>
      <p><em><strong>Bài toán 4: Minh bạch hóa AI:</strong> Mọi thẻ đều có hộp thoại giải thích lý do bằng tiếng Việt đời thường, người xem hiểu ngay lý do mà không cần giải thích bằng code."</em></p>`,
      qa: `<div class="qa-item">
        <div class="qa-q">Thầy cô hỏi: Nếu khách đi 10 nơi với số lần bằng nhau thì xếp hạng ra sao?</div>
        <div class="qa-a"><strong>Trả lời:</strong> Nếu số lần ghé thăm bằng nhau, hệ thống xét tiếp tiêu chí thời gian đặt vé gần nhất (Recency) và thời lượng lưu trú tại điểm đến đó để chọn ra 4 điểm nổi bật nhất.</div>
      </div>`
    },
    7: {
      script: `<p><strong>Lời thoại gợi ý khi thuyết trình Slide 8:</strong></p>
      <p><em>"Để tổng kết đề tài, hệ thống VEXE mang lại 3 giá trị thiết thực: Khách đặt vé nhanh hơn 3 lần, Trợ lý AI trả lời chính xác kho vé thật, và Quản trị viên nắm bắt được hành vi khách theo thời gian thực.</em></p>
      <p><em>Sau đây, em xin phép <strong>Demo trực tiếp trên hệ thống đang chạy Live</strong> theo 4 bước:</em></p>
      <p><em>• <strong>Bước 1</strong>: Bật chế độ Khách mới để xem Cẩm nang chống say xe và voucher 25%.</em></p>
      <p><em>• <strong>Bước 2</strong>: Đăng nhập tài khoản Trần Minh Tuấn, chọn vị trí Nha Trang để xem Thuật toán 50/50 (2 vé về Phú Yên, 2 vé đi TP.HCM).</em></p>
      <p><em>• <strong>Bước 3</strong>: Đăng nhập tài khoản Lưu Trung Nghĩa để xem Top 4 điểm đến (Đà Lạt #1, Nha Trang #2, Vũng Tàu #3, Phú Yên #4) và kiểm tra 32 vé trong mục Hồ sơ.</em></p>
      <p><em>• <strong>Bước 4</strong>: Mở Chatbot hỏi thử lịch xe để xem AI RAG tra cứu vé thật.</em></p>
      <p><em>Em xin trân trọng cảm ơn Thầy Cô đã lắng nghe!"</em></p>`,
      qa: `<div class="qa-item">
        <div class="qa-q">Thầy cô hỏi: Hướng phát triển tiếp theo của đề tài là gì?</div>
        <div class="qa-a"><strong>Trả lời:</strong> Nhóm em sẽ tích hợp thêm voice chat (ra lệnh bằng giọng nói khi đặt vé) và mở rộng dự báo giá vé thông minh theo mùa lễ Tết dựa trên học máy hồi quy.</div>
      </div>`
    },
    8: {
      script: `<p><strong>Hướng dẫn trình chiếu Kho Video Demo (Slide 9):</strong></p>
      <p><em>"Kính thưa Thầy Cô, ngoài hệ thống Live, nhóm em đã quay sẵn toàn bộ 7 kịch bản kiểm thử UI tự động bằng Playwright bám sát dữ liệu PostgreSQL + Redis + pgvector thật:</em></p>
      <p><em>• Khi Thầy Cô yêu cầu kiểm tra bất kỳ phân hệ nào (từ CRUD cơ bản, POS Quầy, Khóa ghế Redis đến Chatbot Vector RAG hay Thuật toán Tracking), em chỉ cần chọn đúng mục từ Combobox để phát tức thì."</em></p>`,
      qa: `<div class="qa-item">
        <div class="qa-q">Thầy cô hỏi: Video này có phải dựng giả không?</div>
        <div class="qa-a"><strong>Trả lời:</strong> Dạ hoàn toàn là bản ghi trực tiếp trình duyệt Chromium chạy kịch bản UI Automation thật trên PostgreSQL, Redis và pgvector tại <code>dogo-test-automation</code>.</div>
      </div>`
    }
  };

  const VIDEO_CATALOG = {
    'vexe-06-chatbot-vector-rag': {
      badge: '⭐ AI FLAGSHIP #1 • VECTOR RAG',
      title: 'Chatbot Vector AI (pgvector RAG & Security Firewall)',
      summary: 'Video quay liền mạch không cắt, chứng minh Chatbot truy xuất trực tiếp kho vé PostgreSQL qua pgvector thay vì gọi LLM thuần.',
      bullets: [
        'Admin kích hoạt đồng bộ Vector DB: POST /api/chatbot/ingest (pgvector) & đối chiếu bảng /admin/trips.',
        'Hỏi ngôn ngữ tự nhiên viết tắt ("tối mai từ sg đi đà lạt") -> chuẩn hóa TP.HCM -> Đà Lạt khớp đúng giá vé & ghế trống trong DB.',
        'Đặt vé đa bước ngay trong chat: Chọn chuyến -> Mở sơ đồ ghế Live đồng bộ PostgreSQL/Redis.',
        'Kiểm thử Security Firewall: Chặn đứng Prompt Injection đòi liệt kê bảng DB / mật khẩu Admin.',
        'Tra cứu đơn đặt vé thật từ tài khoản PostgreSQL ngay trong khung chat.'
      ]
    },
    'vexe-07-tracking-ai-algorithm': {
      badge: '⭐ AI FLAGSHIP #2 • TRACKING & HYBRID AI',
      title: 'Thuật Toán Tracking Hành Vi & AI Đề Xuất 3 Chân Dung',
      summary: 'Chứng minh hệ thống có thuật toán đo lường & xâu chuỗi danh tính riêng chứ không đếm giờ thô (endTime - startTime).',
      bullets: [
        'Heartbeat chu kỳ 8s tách biệt hoàn toàn Active Seconds (lướt/click) và Idle Seconds (treo/ẩn tab document.hidden).',
        'Identity Stitching: Tự động gộp lịch sử ẩn danh (vexe_anon_id) vào Customer ID qua POST /api/tracking/merge-customer.',
        'Bài toán Khách Mới (-25% + chống say xe) & Thuật toán 50/50 Commuter (Trần Minh Tuấn tại Nha Trang chia đều Phú Yên / TP.HCM).',
        'Top-4 Explorer (Lưu Trung Nghĩa 32 vé/13 tỉnh) tự thích ứng GPS + giải thích XAI từ công thức 0.60×Persona + 0.40×Vector.',
        'Admin Tracking Hub (/admin/tracking): Phân loại ONLINE (≤120s), IDLE (120-300s), OFFLINE (>300s), Session Inspector & Hành trình A-Z.'
      ]
    },
    'vexe-04-booking-redis-qr': {
      badge: '🚌 CORE BUSINESS • REDIS LOCK & QR',
      title: 'Đặt Vé Trực Tuyến, Khóa Ghế Redis 5 Phút & E-Ticket QR',
      summary: 'Luồng đặt vé end-to-end từ tìm kiếm tuyến, sơ đồ ghế 2 tầng, giữ ghế phân tán bằng Redis đến vé điện tử QR.',
      bullets: [
        'Tìm kiếm chuyến xe /search theo tuyến, lọc nhà xe và loại giường.',
        'Chọn ghế trên sơ đồ 2 tầng (Tầng dưới A / Tầng trên B) phân biệt ghế trống - đã đặt - đang giữ.',
        'Khóa ghế tạm thời 5 phút trong Redis TTL tại /checkout chống đặt trùng.',
        'Thanh toán & xem Thẻ lên xe điện tử E-Ticket kèm mã QR chính thức.'
      ]
    },
    'vexe-05-pos-cancel-reports': {
      badge: '🎫 CORE BUSINESS • POS & HỦY VÉ 2 BƯỚC',
      title: 'Bán Vé Quầy POS, Check-in QR, Hủy Vé & Báo Cáo',
      summary: 'Toàn bộ nghiệp vụ quầy vé, kiểm soát cổng lên xe và quy trình hủy vé chống gian lận 2 bước.',
      bullets: [
        'Xuất vé tiền mặt trực tiếp tại quầy POS (/admin/tickets) cập nhật sơ đồ ghế tức thời.',
        'Chuyển tab Soát vé QR Check-in theo quy định khung giờ mở cổng.',
        'Khách gửi yêu cầu hủy vé (/bookings) với tính phí 20%/100% tự động & hàng đợi duyệt Admin (/admin/cancel-requests).',
        'Xem báo cáo doanh thu (/admin/reports) hỗ trợ xuất Excel & PDF.'
      ]
    },
    'vexe-01-public-auth': {
      badge: '🧩 STANDARD CRUD • PUBLIC & AUTH',
      title: 'Cổng Thông Tin Công Khai, Đăng Ký OTP & Hồ Sơ',
      summary: 'Trải nghiệm giao diện khách hàng công khai và luồng xác thực tài khoản thành viên JWT + OTP.',
      bullets: [
        'Trang chủ (/), các trang thông tin tĩnh (/about, /achievements, /faq, /contact).',
        'Giao diện đăng ký thành viên (/register) hỗ trợ xác thực mã OTP 6 số.',
        'Đăng nhập JWT (/login) và quản lý hồ sơ, lịch sử chuyến đi, đổi mật khẩu tại /profile.'
      ]
    },
    'vexe-02-admin-routes-vehicles': {
      badge: '🧩 STANDARD CRUD • TUYẾN & XE',
      title: 'Admin CRUD Tuyến Đường & Đội Xe (Tự Sinh Sơ Đồ Ghế)',
      summary: 'Kiểm thử đầy đủ Thêm / Sửa / Tìm kiếm / Xóa tuyến đường và phương tiện trong Admin Portal.',
      bullets: [
        'Tạo tuyến đường mới, chỉnh sửa thời gian chạy số thập phân (3.5h -> 3.3h) và dọn dữ liệu test.',
        'Tạo xe 45 chỗ -> tự động sinh đủ sơ đồ ghế 2 tầng (A01..A23 / B01..B22) trong VehicleSeatsModal.',
        'Xác nhận xóa sạch bản ghi demo giữ nguyên vẹn CSDL sau kiểm thử.'
      ]
    },
    'vexe-03-admin-trips-users-rbac': {
      badge: '🧩 STANDARD CRUD • CHUYẾN, RBAC & LOG',
      title: 'Điều Phối Chuyến Xe, Ma Trận 27 Quyền RBAC & Audit Logs',
      summary: 'Quản lý lịch xe chạy hàng loạt, phân quyền chi tiết cấp API/UI và truy vết nhật ký thao tác.',
      bullets: [
        'Xem danh sách chuyến xe (/admin/trips), mở Passenger Manifest & tạo/xóa chuyến thử nghiệm.',
        'Mở Ma trận 27 quyền chi tiết CRUD (Xem/Thêm/Sửa/Xóa từng phân hệ) trên /admin/users.',
        'Kiểm tra Nhật ký hệ thống (/admin/audit-logs) ghi nhận mọi thay đổi của quản trị viên.'
      ]
    }
  };

  const btnJumpVideos = document.getElementById('btnJumpVideos');
  const videoSelect = document.getElementById('videoSelect');
  const videoSpeed = document.getElementById('videoSpeed');
  const demoVideoPlayer = document.getElementById('demoVideoPlayer');
  const demoVideoSource = document.getElementById('demoVideoSource');
  const videoGroupBadge = document.getElementById('videoGroupBadge');
  const videoFilenameText = document.getElementById('videoFilenameText');
  const videoDirectLink = document.getElementById('videoDirectLink');
  const videoProofTitle = document.getElementById('videoProofTitle');
  const videoProofSummary = document.getElementById('videoProofSummary');
  const videoProofBullets = document.getElementById('videoProofBullets');
  const btnPrevVideo = document.getElementById('btnPrevVideo');
  const btnNextVideo = document.getElementById('btnNextVideo');

  function loadDemoVideo(videoId) {
    const info = VIDEO_CATALOG[videoId];
    if (!info || !demoVideoPlayer || !demoVideoSource) return;
    const fileUrl = `videos/${videoId}.mp4`;
    demoVideoSource.setAttribute('src', fileUrl);
    demoVideoPlayer.load();
    if (videoSpeed) {
      demoVideoPlayer.playbackRate = parseFloat(videoSpeed.value || '1');
    }
    if (videoSelect) videoSelect.value = videoId;
    if (videoGroupBadge) videoGroupBadge.textContent = info.badge;
    if (videoFilenameText) videoFilenameText.textContent = `${fileUrl} • Silent MP4 (1280×720)`;
    if (videoDirectLink) videoDirectLink.setAttribute('href', fileUrl);
    if (videoProofTitle) {
      videoProofTitle.innerHTML = `<i data-lucide="shield-check" class="icon"></i> ${info.title}`;
    }
    if (videoProofSummary) videoProofSummary.textContent = info.summary;
    if (videoProofBullets) {
      videoProofBullets.innerHTML = info.bullets.map((b) => `<li>${b}</li>`).join('');
    }
    if (window.lucide) window.lucide.createIcons();
  }

  if (btnJumpVideos) {
    btnJumpVideos.addEventListener('click', () => showSlide(8));
  }
  if (videoSelect) {
    videoSelect.addEventListener('change', (e) => loadDemoVideo(e.target.value));
    loadDemoVideo(videoSelect.value);
  }
  if (videoSpeed && demoVideoPlayer) {
    videoSpeed.addEventListener('change', (e) => {
      demoVideoPlayer.playbackRate = parseFloat(e.target.value || '1');
    });
  }
  const shiftVideo = (delta) => {
    if (!videoSelect) return;
    const opts = Array.from(videoSelect.options);
    const idx = opts.findIndex((o) => o.value === videoSelect.value);
    const nextIdx = (idx + delta + opts.length) % opts.length;
    loadDemoVideo(opts[nextIdx].value);
  };
  if (btnPrevVideo) btnPrevVideo.addEventListener('click', () => shiftVideo(-1));
  if (btnNextVideo) btnNextVideo.addEventListener('click', () => shiftVideo(1));

  function showSlide(index) {
    if (index < 0 || index >= totalSlides) return;
    currentSlide = index;

    slides.forEach((slide, i) => {
      slide.classList.toggle('active', i === currentSlide);
    });

    // Update progress bar
    const progressPercent = ((currentSlide + 1) / totalSlides) * 100;
    if (slideProgressBar) {
      slideProgressBar.style.width = `${progressPercent}%`;
    }

    // Update slide dots
    if (slideDots) {
      const dots = slideDots.querySelectorAll('.slide-dot');
      dots.forEach((dot, i) => {
        dot.classList.toggle('active', i === currentSlide);
      });
    }

    // Update select and indicators
    if (slideSelect) slideSelect.value = currentSlide;
    if (slideIndicator) {
      slideIndicator.innerHTML = `<span>SLIDE</span> <strong>${currentSlide + 1}</strong> / ${totalSlides}`;
    }

    // Enable/disable buttons
    btnPrev.disabled = (currentSlide === 0);
    btnNext.disabled = (currentSlide === totalSlides - 1);

    if (currentSlide !== 8 && demoVideoPlayer && !demoVideoPlayer.paused) {
      demoVideoPlayer.pause();
    }

    // Update drawer notes
    updateCheatsheetDrawer();

    // Scroll container to top
    const container = document.querySelector('.deck-container');
    if (container) container.scrollTop = 0;

    if (window.lucide) window.lucide.createIcons();
    renderMath();
  }

  function renderMath() {
    if (window.renderMathInElement) {
      try {
        window.renderMathInElement(document.body, {
          delimiters: [
            {left: '$$', right: '$$', display: true},
            {left: '$', right: '$', display: false}
          ],
          throwOnError: false
        });
      } catch (e) {}
    }
  }

  function updateCheatsheetDrawer() {
    if (drawerSlideNumber) {
      drawerSlideNumber.innerText = `SLIDE ${currentSlide + 1} / ${totalSlides}`;
    }
    const data = cheatsheetData[currentSlide] || { script: '<p>Chưa có lời thoại.</p>', qa: '' };
    if (scriptContent) scriptContent.innerHTML = data.script;
    if (qaContent) qaContent.innerHTML = data.qa;
    if (window.lucide) window.lucide.createIcons();
  }

  // Button clicks
  btnPrev.addEventListener('click', () => showSlide(currentSlide - 1));
  btnNext.addEventListener('click', () => showSlide(currentSlide + 1));

  if (slideSelect) {
    slideSelect.addEventListener('change', (e) => {
      showSlide(parseInt(e.target.value, 10));
    });
  }

  function toggleDrawer() {
    cheatsheetDrawer.classList.toggle('open');
  }

  btnCheatsheet.addEventListener('click', toggleDrawer);
  if (drawerClose) drawerClose.addEventListener('click', () => cheatsheetDrawer.classList.remove('open'));

  // Fullscreen toggle
  btnFullscreen.addEventListener('click', () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
      btnFullscreen.innerHTML = `⛶ Thoát Toàn Màn Hình`;
    } else {
      document.exitFullscreen().catch(() => {});
      btnFullscreen.innerHTML = `⛶ Toàn Màn Hình (F)`;
    }
  });

  // Keyboard navigation
  document.addEventListener('keydown', (e) => {
    if (['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target.tagName)) return;

    switch (e.key) {
      case 'ArrowRight':
      case 'ArrowDown':
      case ' ':
      case 'PageDown':
        e.preventDefault();
        showSlide(currentSlide + 1);
        break;
      case 'ArrowLeft':
      case 'ArrowUp':
      case 'PageUp':
        e.preventDefault();
        showSlide(currentSlide - 1);
        break;
      case 'Home':
        e.preventDefault();
        showSlide(0);
        break;
      case 'End':
        e.preventDefault();
        showSlide(totalSlides - 1);
        break;
      case 'n':
      case 'N':
        e.preventDefault();
        toggleDrawer();
        break;
      case 'f':
      case 'F':
        e.preventDefault();
        btnFullscreen.click();
        break;
      case 'Escape':
        cheatsheetDrawer.classList.remove('open');
        break;
      default:
        if (e.key >= '1' && e.key <= '9') {
          const num = parseInt(e.key, 10) - 1;
          if (num < totalSlides) showSlide(num);
        }
        break;
    }
  });

  // Expose window.deck for programmatic control & testing
  window.deck = {
    goTo: showSlide,
    next: () => showSlide(currentSlide + 1),
    prev: () => showSlide(currentSlide - 1),
    toggleDrawer,
    getCurrent: () => currentSlide
  };

  // Initialize first slide
  showSlide(0);
});
