# Kiểm tra Semantica trước và sau khi public

Hiện chưa có URL public hoặc staging. Báo cáo hiện tại chỉ xác nhận bản HTTP thử cục bộ và Chrome headless; chưa xác nhận hosting, IP crawler thật, Jina Reader hoặc Google đã lập chỉ mục.

## Đã chạy tại máy

```powershell
npm ci
npm test
npm run test:public-rules
npm run audit
npm run profile
npm run check:browser
npm run check:public -- --local
```

Playwright tự thử Chrome đang cài, rồi Edge, rồi Chromium của Playwright. Nếu máy chưa có trình duyệt tương thích, chạy `npx playwright install chromium`. Các lệnh kiểm tra chỉ dùng máy chủ tại `127.0.0.1`, tự đóng khi xong. `npm run preview` mở máy chủ xem trang tại cổng 4173 và chỉ phục vụ các tài nguyên website nằm trong danh sách kiểm kê; không mở toàn bộ thư mục làm việc.

`npm run profile` là mô phỏng chi phí vòng vẽ canvas, không đo FPS/GPU. `check:browser` dùng Chrome thật để kiểm tra bố cục, thời điểm hạt chạm/nhãn hiện/vầng sáng, bấm tab nhiều mục, kính menu nằm trong hàng, cuộn khi trỏ vào menu và câu trả lời, bố cục 1440×960, 390×844, 320×568, 844×390 và chế độ giảm chuyển động. Đây chưa phải phép thử trên điện thoại vật lý.

Bằng chứng:

- `reports/browser-ui/summary.json`: kết quả tương tác và ảnh từng kích thước.
- `reports/public-check/summary.json`: trạng thái từng phép thử và liên kết tiêu chuẩn.
- `reports/public-check/audit.log`: đầu ra HTTP/headless thực tế.
- Cùng thư mục có header HTTP, HTML gốc theo từng User-Agent, sitemap, chính sách bot, ARIA snapshot, DOM đã render và ảnh khi JavaScript bật/tắt.

`--local` tạo robots, canonical, sitemap và dữ liệu có cấu trúc trong bộ nhớ bằng URL thử của phiên chạy. Không ghi địa chỉ localhost vào `index.html` và không chứng minh máy chủ public đã được cấu hình đúng.

## Khi có URL chính thức

Thay URL trong ví dụ dưới bằng địa chỉ HTTPS thực tế, bao gồm đường dẫn con nếu website đặt trong một thư mục:

```powershell
npm run audit
npm run prepare:public -- --url https://ten-mien-cua-ban/
```

Lệnh tạo thư mục `dist/` chứa các file website cần dùng, canonical/OG tuyệt đối, JSON-LD `WebSite`/`WebPage`, `robots.txt`, `sitemap.xml`, `llms.txt`, bản đọc `llms-full.md` và `404.html`. Lệnh chỉ chuẩn bị file; không tải lên hosting. Chạy lại sau mỗi lần sửa nội dung hoặc đổi URL. Chỉ đưa nội dung `dist/` lên hosting; không đưa `node_modules/`, `backups/`, `reports/` và bộ bàn giao lên website.

Mặc định robots cho phép truy cập công khai. Nếu chủ trang muốn từ chối các token phục vụ huấn luyện GPTBot, ClaudeBot và Google-Extended, có thể thêm `--training deny` khi chuẩn bị. Bot tìm kiếm Googlebot, OAI-SearchBot và PerplexityBot vẫn được phép. Đây là yêu cầu qua robots, không phải cơ chế xác thực hoặc bảo đảm mọi bên tuân thủ. OAI-SearchBot và GPTBot có mục đích độc lập; ChatGPT-User là truy cập do người dùng khởi tạo và không nên suy diễn hành vi của nó chỉ từ robots. Xem [tài liệu bot OpenAI](https://developers.openai.com/api/docs/bots).

Hosting phải phục vụ `/robots.txt` ở gốc tên miền, kể cả khi trang nằm ở đường dẫn con. Nếu dùng GitHub Pages dạng `/ten-repo/`, cần kiểm tra/cấu hình robots tại gốc domain riêng phù hợp; một file robots nằm trong thư mục repo không thay thế robots gốc. Hosting cũng phải trả mã 404 thật cho đường dẫn không tồn tại; việc có `404.html` trong gói không tự bảo đảm cấu hình này.

Sau khi tải lên, chạy lại với URL thật:

```powershell
npm run check:public -- --url https://ten-mien-cua-ban/ --out reports/public-live
```

Nếu muốn cho Jina Reader lấy trang public, chạy thêm `--external-readers`; thao tác này gửi URL public tới dịch vụ Jina. Không dùng được cho địa chỉ localhost. Với Crawl4AI, cài môi trường Python theo [hướng dẫn chính thức](https://github.com/unclecode/crawl4ai), sau đó thêm `--crawl4ai`. Nếu thiếu thư viện/trình duyệt Python, báo cáo ghi SKIP và giữ log; không đổi thành PASS.

## Cách đọc kết quả

PASS nghĩa là phép thử cụ thể đã đạt. FAIL cần sửa rồi chạy lại. SKIP là chưa chạy được/chưa yêu cầu chạy; NOT_VERIFIED là chưa có bằng chứng xác nhận. `pass: true` trong báo cáo chỉ nghĩa không có phép thử thất bại, không có nghĩa website đã được Google lập chỉ mục.

Các User-Agent bot chỉ được giả lập trong yêu cầu HTTP và Chrome. Phép thử không giả danh IP crawler thật, không vượt WAF/challenge và không chứng minh bot đã đến. Quy tắc robots được kiểm tra cho các product token được liệt kê; bộ phân tích đi kèm không thay thế toàn bộ thư viện Google robotstxt.

Sau public, dùng URL Inspection/Search Console và log truy cập của hosting để xác minh crawl/index thực tế. Các metadata và nội dung quan trọng đã có sẵn trong HTML; hiệu ứng intro vẫn giữ cho người xem. Xem [Google JavaScript SEO](https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics), [RFC 9309](https://www.rfc-editor.org/rfc/rfc9309.html), [Playwright ARIA snapshot](https://playwright.dev/docs/aria-snapshots). `llms.txt` là [một đề xuất](https://github.com/AnswerDotAI/llms-txt), không bảo đảm AI nào sẽ sử dụng hoặc giới thiệu Semantica.


## Kiểm tra chuyển cảnh cảm ứng

`npm run check:intro` chạy Chrome với touch native. Với WebKit, cài `npx playwright install webkit` rồi chạy `npm run check:webkit`. Bài WebKit kiểm tra layout/tap/phím thật và handler touch tổng hợp, chưa thay thế Safari trên iPhone/iPad vật lý. Bằng chứng trong `reports/mobile-intro/` và `reports/webkit-intro/`.


## Khởi động và CSS local

Chạy `npm run build:css` sau khi sửa lớp Tailwind. Bản public cần cả `vendor/tailwind.min.css`; `prepare:public` đã tự build và audit. `npm run check:startup` kiểm tra Chrome/WebKit khi font ngoài còn bị giữ, thứ tự greeting trước workspace, thao tác Skip/vuốt sớm và mobile không có tab/hạt sáng. Timings chỉ mô tả máy thử, không chứng minh thời gian tải trên thiết bị vật lý.


`npm run check:intro-entrance` kiểm tra fade cụm sáng, một lần xuất hiện, bộ đệm vẽ/cached gradient, Bỏ qua sớm và reduced motion trên Chrome/WebKit mobile/desktop. Ảnh và dữ liệu nằm trong `reports/intro-entrance/`; số lệnh vẽ không phải FPS/GPU.

Kiểm tra hover tách nét chữ trước public: `npm run check:ideographs`. Giữ `vendor/ideograph-magnet.js` và các giấy phép `vendor/intro-fonts-licenses/` trong bản build; `npm run audit` tự đưa vào danh sách phát hành. Font cảnh 1 đã nằm trong HTML.
