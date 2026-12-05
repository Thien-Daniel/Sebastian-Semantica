# 语义学 v2.0 — Semantica 2 (Semantice · Sema)

**Website chính thức:** [https://semantice.netlify.app/](https://semantice.netlify.app/) · **Hướng dẫn AI dịch truyện & Prompt mẫu:** [ai-dich-truyen.html](https://semantice.netlify.app/ai-dich-truyen.html) · **Dự án cùng tác giả:** [Mini Studio (`ministudiovn`) — Thiết kế Slide Đẹp Giá Rẻ & Tiểu luận](https://ministudiovn.netlify.app/)

**Semantica 2** (tên gọi khác: **Semantica**, **Semantice**, **Sema**, **语义学 v2.0**) là cổng điều hướng tiếng Việt tới bộ trợ lý **AI dịch truyện, tiểu thuyết (web novel, light novel), văn học, tài liệu chuyên ngành** và **4 công cụ kiểm chứng văn phong** hoàn toàn miễn phí trên Google Gemini (Custom Gems) và OpenAI ChatGPT (GPTs) — ưu tiên giữ trọn nguyên nghĩa, sắc thái và cách xưng hô nhân vật.

## Xem tại máy

Mở `index.html` trong trình duyệt. Giữ các file sau ở cùng thư mục:

- `index.html`: bản hiện tại chứa nội dung, CSS và JavaScript, gồm cả hai cảnh mở đầu, workspace và so sánh.
- Các ảnh PNG gốc và `dmca-validation.html`.
- `vendor/gsap.min.js`: GSAP core 3.15.0, được tải tại máy khi cuộn gần phần kiểm chứng văn phong. Giữ nguyên thư mục `vendor/` khi đưa website lên hosting.

Các file `workspace.css`, `workspace.js`, `comparison.js`, `demo-data.js` và bộ kiểm tra `tests/dom.mjs` thuộc phiên bản trước đã được dọn vì trang hiện tại không sử dụng chúng. Không cần đưa chúng trở lại khi triển khai.

Giao diện dùng CSS dựng sẵn tại `vendor/tailwind.min.css`, không cần Tailwind CDN khi mở trang. Google Fonts tải bổ sung sau; khi mạng chậm, trang dùng font dự phòng. Giữ nguyên cả thư mục `vendor/` khi public.

## Thứ tự nội dung

Sau phần mở đầu: **Dịch thuật → Kiểm chứng văn phong → Hướng dẫn sử dụng → So sánh với Vanilla model → Lưu ý sử dụng → Tri ân**. Mục lục chữ, đường ranh giới và thước số lấy cùng danh sách từ các phần tử `data-section-label` theo thứ tự trong HTML, không giữ một thứ tự riêng trong JavaScript.

Hướng dẫn mở sẵn ở tab Custom Gem (Lite); hai plugin chưa phát hành được ghi rõ là đang chờ cập nhật.

Dịch thuật (`#options`) và Kiểm chứng văn phong (`#style-proof`) là hai phần ngang cấp, có ranh giới và mốc điều hướng riêng. Trong mục lục bên phải, phần chữ của mục đang xem phóng tối đa 14% và sáng; các mục đã qua thu về cỡ gốc và tối. Khung đo cùng đường bay ký tự giữ nguyên nên việc nhấn mạnh không đẩy bố cục.

Thanh truy cập nhanh dùng một lớp kính CSS trượt giữa các mục, với viền phản sáng và nhịp đàn hồi hữu hạn. Tọa độ được đo trước; khi cuộn chỉ đổi transform. Trình duyệt hỗ trợ thêm blur nền cho riêng miếng kính nhỏ; bản nền/gradient vẫn hiển thị khi không hỗ trợ. Có reduced motion, tạm nghỉ blur lúc zoom/đổi theme, dừng nhịp khi ẩn và không có vòng vẽ mới. Tham khảo ý tưởng vật liệu: https://kube.io/blog/liquid-glass-css-svg/ (bản hiện tại mô phỏng bằng CSS, không dùng bản đồ khúc xạ SVG của bài viết).

## Các lựa chọn

1. Sẵn sàng sử dụng: Lite (Custom Gem), Translator và Heavy Thinking (GPTs), cùng hàng và cùng hiệu ứng nổi bật.
2. Plugin 2.0: Translation Pro và Thinking Ultra nằm bên dưới, vẫn khóa và chờ cập nhật.
3. Kiểm chứng văn phong: Semantica Appraisal, Semantica Impersonal, Semantipedia và Semantica Retrieval đã có nút mở Gem trực tiếp trên Gemini. Không còn nhãn hẹn phát hành 3.0.

Bốn ảnh đại diện `appraisal.png`, `impersonal.png`, `semantipedia.png`, `retrieval.png` được sao chép nguyên ảnh từ bộ sticker của chủ dự án. Giữ các ảnh cạnh `index.html`.

Khi phát hành hai plugin, cập nhật liên kết, bỏ tên tương ứng khỏi danh sách `pending` trong đoạn “Small discoveries” và bỏ trạng thái `pending` trong phần dữ liệu demo của `index.html`.

Nút “Bỏ qua giới thiệu” ở góc trên bên phải hoạt động trong cả cảnh 1 và 2: vào workspace ngay, không đợi glitch/cầu nối, đồng thời giải phóng canvas intro. Hướng dẫn sử dụng mở sẵn và có thể thu gọn. Phần so sánh dùng dữ liệu được nhúng trong trang, có thời gian chờ và các bước xử lý trước khi hiện bản dịch; không gọi AI trực tiếp hoặc đo tốc độ thực tế. Người xem chọn đoạn mẫu và mô hình bằng nút, không có ô nhập hay ký hiệu @ trong demo, để tránh mở bàn phím điện thoại. Nền màu giữ nguyên khi đang xử lý và lan nhẹ khi xử lý xong. Bản trả lời bắt đầu sau đó 450ms; đã bỏ lớp lóe trắng, vòng xung kích và dải sáng quét quanh khung. Bản dịch hiện lần lượt theo cụm tối đa bốn grapheme (ký tự kèm dấu), bằng opacity; không có ô gõ hoặc bàn phím điện thoại. Hai mũi tên có hào quang nằm ngoài khung so sánh và hướng vào khung khi khu vực nằm trong màn hình; trên điện thoại chúng nằm phía trên khung.

## Chuyển động dùng chung

Đo lại bố cục nhưng tọa độ/kích thước không đổi sẽ giữ nguyên chuyển động kính đang chạy, ở cả thanh trên và các tab nhỏ. Click không gọi scrollIntoView trên mục để tránh cuộn thêm tổ tiên; chỉ cuộn cửa sổ. Trạng thái chờ kết thúc trong 3px của đích hoặc scrollend, có timeout dọn dự phòng 4s.

Bốn nhóm kính dùng cùng bộ điều khiển `__semanticaMotion`: tab cách dùng, tab câu lệnh mẫu, tab đoạn demo và danh sách mô hình. Lớp kính đi trực tiếp tới ô được chọn bằng transform và nhịp mềm 620ms, không có vệt sáng quét. Menu giữ các hàng/marker khi đổi mục bằng phím, hover dùng tọa độ cache; hai plugin chờ cập nhật tiếp tục bị khóa.

Khi bấm tab trên, trang dùng window.scrollTo tới tọa độ ranh giới đã cache, trừ khoảng chừa đầu mục theo CSS. Kính và nhãn chọn giữ đích được bấm cho tới khi thực sự tới vị trí đó, không bỏ đích chỉ vì vừa vào vùng của mục; lần bấm mới thay thế lần cũ. Lăn/vuốt hoặc phím cuộn sẽ hủy đích chờ để theo lại phần đang xem. Khoảng intro-wrap còn 128vh/svh. Lần đầu thanh hiện, sáu hạt sáng bay từ dưới lên với quỹ đạo ease-in-out và đuôi sáng, lệch nhau 95ms, lần lượt hiện nhãn. Hiệu ứng chỉ chạy một lần; hủy khi trở lại hero, resize/zoom, ẩn trang, pagehide hoặc tương tác/focus vào thanh. Reduced motion hiện thẳng.

## Cuộn trang, thanh truy cập nhanh và chữ cuối trang

Toàn bộ nội dung so sánh — đoạn mẫu, thông báo, tiến trình, hai kết quả và popup chọn mô hình — không có vùng cuộn dọc riêng. Đoạn mẫu/thông báo có chiều cao tự nhiên và khoảng trống tối thiểu. Menu trên màn hình thấp bỏ mô tả phụ, vẫn giữ các lựa chọn, trạng thái khóa và vùng chạm tối thiểu 44px. Không chặn hoặc giả lập wheel; trang dùng cuộn gốc và pinch zoom.

`#quickNav` hiện sau khi tiêu đề đã thu xong, gồm về đầu trang và sáu mục theo cùng thứ tự nội dung. Mục đang xem đồng bộ với mục lục ba mốc và thước số. Thanh cố định không đẩy bố cục; trên mobile có thể vuốt ngang danh sách mục. Khi trở lại tiêu đề, thanh ẩn và các link được loại khỏi thứ tự Tab.

Cuối footer có chữ SEMANTICA lớn, kéo cao theo chiều dọc bằng SVG text; chín ký tự có SVG tỉ lệ riêng và tương tác bằng cùng trường nam châm/lò xo của header. Chỉ các ký tự gần chuột đẩy nhẹ, nghiêng và phát sáng; hồi mềm khi rời chuột, dọn ngay khi cuộn/resize/ra ngoài màn hình. Tọa độ neo được cache, không đo lại trong từng frame chuyển động. Chữ co theo chiều rộng màn hình, dùng font hiện có, không thêm ảnh bitmap hoặc vòng animation liên tục.

## Mã nguồn mở & Triển khai trên GitHub / Netlify

- **Website chính thức:** https://semantice.netlify.app/
- **Repository GitHub:** https://github.com/Thien-Daniel/Sebastian-Semantica
- **Giấy phép:** Mã nguồn dự án được phát hành mở theo giấy phép [MIT](LICENSE) (các thư viện bên thứ ba trong `vendor/` giữ nguyên giấy phép gốc của tác giả tương ứng: GSAP Standard License và SIL Open Font License 1.1). Các trợ lý Custom Gem, GPTs và tài nguyên ngữ cảnh cho AI (`robots.txt`, `llms.txt`, `llms-full.md`) đều mở công khai.

Khi triển khai tự động qua Netlify Continuous Deployment, `netlify.toml` tự chạy `npm run prepare:public -- --url https://semantice.netlify.app/` để đóng gói metadata, sitemap, robots và xuất bản thư mục `dist/`. Bản xem tại máy vẫn mở trực tiếp bằng `index.html` (xem thêm quy trình kiểm tra trong [PUBLIC_CHECK.md](PUBLIC_CHECK.md)).

## Chuyển động

Workspace hỗ trợ chuột, bàn phím và vuốt cảm ứng. Chuyển cảnh giữ phần mở đầu hiển thị trước khi cho cuộn tiếp. Hiệu ứng giảm hoặc dừng khi người dùng bật chế độ giảm chuyển động; canvas tạm dừng khi ngoài màn hình hoặc khi zoom bằng trackpad.

Mỗi phần có một ranh giới mảnh. Mục lục đi qua ba mốc: danh sách ngang dưới phải → đoạn chạy dọc cạnh phải → hàng ngang dưới tiêu đề trên phải. Ký tự ngoài cùng bên phải đi trước, uốn và xoay -90° để chạy dọc, rồi xoay về 0° khi ghép vào hàng trên. Độ trễ dựa trên độ rộng chữ và chiều cao đoạn dọc để giữ khoảng cách trên màn hình thấp. Không hiện thêm bản sao tên mục trên đường ranh giới. Mục đang xem sáng, các mục đã đi qua tối hơn; cuộn ngược đưa các ký tự về đúng vị trí. Có thể bấm hoặc dùng bàn phím để nhảy đến phần tương ứng. Thước số hiện kết hợp với các tên mục: có dãy chia 0–100, phần trăm và bảy mốc nhảy tới đầu trang/các mục; hỗ trợ kéo và bàn phím. Chỉ báo mục hiện tại đồng bộ với dòng chữ sáng. Cuộn trang gốc vẫn được giữ và thanh cuộn hệ thống tiếp tục ẩn để chiều rộng ổn định.

Các hàng mục lục được tạo một lần; tọa độ được đo khi đổi kích thước, vị trí ranh giới được cập nhật khi nội dung mở rộng. Trong mỗi lần cuộn chỉ cập nhật transform/opacity của ký tự đang di chuyển; ký tự đứng yên được bỏ qua. Danh sách chọn mô hình vẫn mở nổi, không làm giãn bố cục.

Tiêu đề lớn thu về góc phải theo từng ký tự, với điểm bắt đầu cuộn trễ hơn 8px cho mỗi ký tự kế tiếp; huy hiệu phiên bản giữ nguyên thành một phần tử để giữ viền. Trình duyệt hỗ trợ dùng CSS scroll timeline; trình duyệt khác cập nhật transform của các ký tự trong một RAF. Toàn bộ tọa độ được đo trước, không đọc bố cục trong lúc cuộn. [animation-timeline](https://developer.mozilla.org/en-US/docs/Web/CSS/animation-timeline) và [animation-range](https://developer.mozilla.org/en-US/docs/Web/CSS/animation-range) được kiểm tra khả năng hỗ trợ trước khi dùng.

Xoáy phát triển từ bản Claude do tác giả cung cấp: các đường xoắn, chữ chào nhiều ngôn ngữ dựng bằng sprite và lớp sáng màu trên canvas riêng. Các bán kính dùng chung một pha quay có giới hạn, nên xoáy không bị siết dày theo thời gian. Tương tác con trỏ với canvas xoáy đã tắt để giảm công việc mỗi khung hình; đường cong và chuyển động quay vẫn giữ nguyên. Con lăn tăng quán tính. Hai lớp cùng mờ về 0 theo cuộn trước khi rời phần đầu, rồi ngừng vòng vẽ dù vùng sticky vẫn còn trong màn hình. Cuộn ngược dùng lại atlas đã nạp, không khởi tạo lại.

Khi chưa cuộn, tiêu đề và mô tả đầu trang tương tác theo từng ký tự; tiếng Việt được tách theo cụm ký tự hoàn chỉnh để giữ dấu. Lưu ý và một số mô tả tĩnh tương tác theo từ. Lực đẩy có chuyển động lò xo, hồi về nhẹ sau khi rời chuột và ngừng cập nhật khi đã đứng yên. Các hiệu ứng giữ nguyên bố cục và tắt khi người dùng yêu cầu giảm chuyển động. Trong lúc cuộn, nam châm được nghỉ 140ms và chỉ những trường đang hoạt động mới được dọn trạng thái.

Mô tả xuất hiện sau giai đoạn chuyển cảnh nặng, bằng nhịp hiện theo cụm tối đa bốn grapheme, dùng opacity và không làm nhòe chữ. Khi cuộn xuống, đoạn văn trượt nhẹ, mờ dần và ẩn; cuộn lên sẽ khôi phục.

Kiểm chứng văn phong có khu vực riêng với bốn thẻ theo bố cục 2×2 trên màn hình lớn, một cột trên điện thoại. Bốn công cụ đã mở sử dụng, có ảnh đại diện và nút dẫn tới các Gem do chủ dự án cung cấp. Hover làm ảnh nghiêng nhẹ, ký hiệu sáng lên, nút mở Gem có vệt sáng và lời nhắc riêng cho mỗi công cụ. GSAP điều khiển một timeline xuất hiện của tiêu đề và các thẻ; timeline tạm dừng khi ngoài vùng nhìn, khi ẩn tab hoặc thu phóng. Nếu không tải được thư viện, nội dung vẫn hiện bình thường; chế độ giảm chuyển động không tải GSAP.

## Hiệu năng

Xoáy dùng chung dữ liệu hình học giữa các nhánh, lưu sẵn vị trí trên đường cong và ghép tất cả ký tự vào một ảnh atlas. Cả việc đo font và tạo nhánh chữ cũng được chia nhỏ: tối đa 8 glyph mới trong mỗi lượt rảnh, ngân sách khoảng 2ms. Vẽ chữ vào atlas tối đa 16 glyph/lượt. Chỉ bắt đầu dựng xoáy sau khi cảnh mở đầu đã giải phóng canvas; chỉ khi có khung hoàn chỉnh, toàn bộ xoáy mới mờ dần vào trong 1 giây. Trên trình duyệt có Path2D, hai đường gốc (nét mảnh và hào quang) được lưu một lần, dùng lại dưới phép quay thay vì dựng lại hàng trăm đoạn Bézier mỗi khung. Có đường vẽ dự phòng khi thiếu Path2D. Tọa độ chữ vẫn nội suy và xoay từ bảng tra, thay vì tính lại logarit và lượng giác cho từng chữ. Chữ ngoài màn hình không được vẽ. Kích thước không đổi sẽ không dựng lại canvas. Khi thu phóng, đổi theme, ra khỏi vùng nhìn hoặc ẩn tab, vòng vẽ dừng và tự khôi phục khi cần. Các lớp của cảnh mở đầu được giải phóng sau khi chuyển cảnh kết thúc.

Các điểm xoáy tái sử dụng vùng nhớ thay vì tạo mảng mới liên tục; lò xo chữ cập nhật trực tiếp trạng thái và dùng một hệ số suy giảm chung mỗi tick. Canvas hạt đang ẩn và các hàm gõ chữ cũ không còn được gọi đã được loại bỏ.

Mục lục bỏ qua các ký tự đã đứng yên; các lần thay đổi kích thước và vị trí menu được gom lại. Hiệu ứng nam châm chỉ thay đổi các ký tự hoặc từ gần con trỏ và đang hồi về. Animation ở mục đã lướt qua hoặc tab đang ẩn được tạm dừng.

`npm run profile` ghi phép đo hiện tại vào `reports/performance.json`, không cần các bản sao cũ. Mô phỏng ở khung 1440 × 960 dùng độ rộng glyph giả lập 8px; báo cáo ghi số lời gọi hàm toán và một ảnh chữ dùng chung cho mẫu khung được đo. Đây không phải mọi phép cộng/nhân và không phải FPS hay thời gian GPU. Bảng tra đường cong được kiểm tra với sai số dưới 0,01px ở các điểm mẫu.

Sáu skill từ [GreenSock](https://github.com/greensock/gsap-skills) đã được cài trong thư mục skill cá nhân: Core, Timeline, ScrollTrigger, Performance, Utils và Plugins. Các skill là hướng dẫn cho trợ lý; website chỉ cần GSAP core đã lưu trong `vendor/`, không cần đưa các skill lên hosting.

## Kiểm tra

Chạy `npm ci` rồi `npm test`. Kiểm tra DOM và đồng hồ mô phỏng bao gồm glitch, chuyển cảnh, chuyển động tiêu đề (CSS và fallback), mục lục tên mục với ký tự bên phải đi trước, cuộn đảo chiều và bàn phím, theme, demo và menu, trạng thái công cụ, mô tả và hover, lò xo, hình xoáy sau thời gian tương đương 10 giờ, sai số bảng tra, giới hạn atlas và tạm dừng/khôi phục. Phần kiểm chứng được kiểm tra bằng GSAP thật, gồm timeline, dọn hiệu ứng và dự phòng khi tải thất bại. Kiểm tra này không thay thế việc xem chuyển động thực tế trong trình duyệt; lỗi đen hình do GPU chưa thể xác nhận bằng mô phỏng DOM.

Các lệnh bổ sung:

```text
npm run audit
npm run profile
```

Audit kiểm tra đủ tài nguyên tại máy, ID không trùng và cú pháp script; báo cáo nằm trong `reports/file-audit.json`. `node_modules` không được đưa vào gói bàn giao vì có thể cài lại bằng `npm ci --ignore-scripts`. Website mở trực tiếp chỉ cần các tệp triển khai ở đầu README.

## Tiếp tục làm việc với Claude

Đọc [hướng dẫn bàn giao](handoff/CLAUDE_HANDOFF.md). Gói `handoff/semantica-for-claude.zip` có bản gốc người dùng cung cấp, bản đã sửa, diff, tài nguyên và kiểm tra. `handoff/manifest.json` ghi SHA-256 để tránh nhầm phiên bản. File gốc trong Downloads chưa bị sửa.

Lịch sử trước khi dọn được nén trong `backups/before-cleanup-2026-10-27.zip`, đã kiểm tra tính toàn vẹn. Tệp `index.html` trong bản nén là ảnh chụp trước lần dọn này; các phiên bản sớm hơn nằm dưới `.backup/` bên trong bản nén. Không đưa `backups/`, `node_modules/` hoặc ZIP bàn giao lên hosting.

Trước lần mở bốn Gem, `index.html` được lưu trong `backups/before-gems-release-2026-10-27.zip`.

Bản sao trước lần chỉnh nhịp xuất hiện và biến mất của xoáy: `backups/before-vortex-fade-2026-10-27.zip`.

Bản sao trước thay đổi tiêu đề/thước số: `backups/before-header-ruler-2026-10-27.zip`. Hover mới nằm ở các tên mục lục, nhãn nhóm, số bước sử dụng, tab, thuật ngữ và nhãn Custom Gems; không dùng vòng vẽ liên tục cho các chi tiết này.

Bản sao trước lần khôi phục hiệu ứng chữ: `backups/before-staggered-copy-2026-10-27.zip`. Bản dịch demo giữ đủ nội dung trong bố cục từ đầu; mỗi nhịp chỉ hiện thêm một cụm, không đo lại khung hoặc thay đổi chiều rộng khi chữ xuất hiện.

## Nhịp nổi bật và khung so sánh cố định

Trên màn hình lớn, ba lựa chọn đang dùng cùng được kích hoạt khi cuộn tới hàng thẻ: Translator ở giữa bắt đầu sau 0,15s, Lite bên trái sau 0,55s và Heavy Thinking bên phải sau 0,95s. Hai thẻ bên đi nhẹ từ phía tâm về vị trí của mình; hào quang dùng chung nhịp với thẻ. Trên điện thoại, mỗi thẻ xuất hiện khi tới vùng nhìn, tránh chờ một thẻ đang nằm ngoài màn hình.

Cảnh báo 02 nhấn mạnh sau 0,8s và cảnh báo 04 sau 2,4s khi đạt ngưỡng nhìn thấy. Lịch chờ được hủy khi mục rời màn hình; reduced motion bỏ chuyển động lắc.

Khung trả lời demo có chiều cao tối thiểu 460px (desktop), 400px (tablet) và 360px (điện thoại), theo chiều rộng màn hình; nội dung dài tự mở chiều cao để không bị cắt. Header và hào quang tách khỏi vùng nội dung `.demo-card-body`; tiến trình, thuật ngữ và bản dịch hiển thị đầy đủ, không cuộn riêng. Lăn chuột trên hai ô tiếp tục cuộn trang. Nội dung trả lời luôn hiện đầy đủ trong luồng trang, không còn nút “Xem toàn bộ / Thu gọn”. Đoạn mẫu cao tự nhiên, tối thiểu 112px, không cuộn riêng. Nội dung dài hoặc reset không làm đóng/mở chiều cao khu vực trả lời; không tự cuộn theo mỗi cụm chữ. Đủ văn bản được đưa vào bố cục trước khi các cụm chữ hiện dần, nên chiều cao không tăng theo mỗi nhịp hiện chữ. Bản sao trước thay đổi: `backups/before-featured-demo-frame-2026-10-27.zip`.

Bản sao trước lần khôi phục mục lục tên mục: `backups/before-restored-toc-2026-10-27.zip`. Các ghi chú về thước số trong bản sao lịch sử không còn mô tả giao diện hiện tại.

Mô tả, tiêu đề Semantica và các span bên trong dùng `cursor:default` / `user-select:none` để không chuyển sang con trỏ văn bản hoặc bôi chọn khi hover; tương tác nam châm và tooltip vẫn giữ. Bản sao trước thay đổi nút skip và cuộn trang: `backups/before-skip-and-page-scroll-2026-10-27.zip`.

Khi bỏ qua intro, tiêu đề vẫn có hiệu ứng opacity nhẹ theo từng ký tự (420ms, lệch 24ms mỗi ký tự), đồng thời workspace dùng được ngay. Animation được dọn sau khi kết thúc; reduced motion hiện tiêu đề ngay. Thước số và tên mục cùng dùng danh sách các phần và mốc vị trí đã cache. Bản sao trước thay đổi kết hợp: `backups/before-combined-navigation-2026-10-27.zip`.

## Co giãn trên điện thoại

Bố cục dưới 768px dùng một cột cho thẻ, cảnh báo, hướng dẫn, kiểm chứng và so sánh. Tab chia đều trong khung, cho nhãn xuống dòng; nút chính và nút sao chép có vùng chạm ít nhất 44px. Nội dung dài, placeholder, email và hàng số tài khoản có thể ngắt dòng, không ép rộng khung. Hai kết quả so sánh vẫn hiện đầy đủ và cuộn cùng trang.

Header/intro dùng chiều cao svh ổn định trên trình duyệt hỗ trợ; có safe-area cho nút skip/theme và vùng điều hướng. Chuyển động tiêu đề/mô tả dùng chiều cao hero đã đo, tránh thay pha khi thanh địa chỉ hiện/ẩn. visualViewport chỉ bật trạng thái pinch-zoom khi có thay đổi scale, còn thay đổi chiều cao thông thường chỉ gom một lần cập nhật bố cục.

Xoáy trên màn hình nhỏ giới hạn DPR 1; intro giới hạn 1,25. Những hiệu ứng đèn hover bỏ qua pointer touch; viền xoay trên thiết bị cảm ứng được giữ tĩnh. Không vô hiệu pinch-zoom hoặc thêm vùng cuộn vào hai ô kết quả.

Đã kiểm tra CSS/DOM tại 320×568, 360×640, 390×844, 430×932 và 667×375, 844×390, gồm cột, tab, vùng chạm, menu, cuộn trang, DPR và phân biệt thay đổi thanh địa chỉ với pinch. Đây là kiểm tra mô phỏng, không thay thế kiểm tra hiển thị trên Safari/Chrome điện thoại thật. Bản sao trước lần chỉnh: `backups/before-mobile-layout-2026-10-27.zip`.


## Tab hiện theo điểm chạm, menu và chuẩn bị public — 28/10/2026

Mỗi hạt ánh sáng làm hiện ngay một nhãn tab khi chạm đích, kèm vầng sáng cục bộ 420ms. Nhãn cuối không chờ opacity transition. Hạt và vầng sáng được giải phóng sau khi kết thúc; giữ cơ chế hủy khi resize, rời trang, focus hoặc tương tác trực tiếp, và bỏ chuyển động nếu người dùng bật reduced motion.

Màn hình nhỏ chỉ giữ thanh truy cập nhanh có thể vuốt ngang; ẩn title dock, mục lục hai bên và thước số. Không chạy vòng biến đổi ký tự của các mục lục ẩn. Kính trong danh sách mô hình dùng chiều rộng thật của hàng và chỉ trượt theo vị trí; không nhân scaleX với skew của lens. Nhịp mềm của menu chỉ co nhẹ theo chiều dọc. Cuộn khi trỏ vào menu hoặc câu trả lời vẫn cuộn cả trang.

Nội dung chính có mặt trong HTML và cây truy cập ngay trước khi bỏ intro. Bản không JavaScript có nền/độ tương phản và bố cục đọc riêng; người dùng bàn phím đi vào nội dung sẽ tự bỏ intro để điểm focus nhìn thấy được. Các nút plugin chưa phát hành là disabled button thay vì liên kết giả.

Đã thêm Playwright để kiểm tra Chrome thật trên HTTP cục bộ, bên cạnh bộ mô phỏng có sẵn. Kết quả và ảnh trong `reports/browser-ui/`; không suy ra FPS/GPU hoặc trải nghiệm điện thoại vật lý. Tài liệu và lệnh kiểm tra SEO/AI trước/sau public nằm trong [PUBLIC_CHECK.md](PUBLIC_CHECK.md). Hiện chưa có tên miền public: các kết luận về hosting, crawler thật và indexing vẫn chưa được xác minh.


## Sửa vuốt intro trên Safari iPhone/iPad — 28/10/2026

Khóa root từ HTML đầu tiên, cố định thân trang trong cảnh 1, cảnh 2 và cầu nối. Vuốt dọc lên ở cảnh 2 được xử lý riêng; thao tác sớm đợi animation chữ, không kéo workspace trước. Chỉ mở cuộn sau cầu nối và sau khi ngón tay đã rời màn hình, giữ scrollY=0; Skip mở ngay. Không chặn cuộn khi đã vào workspace; pinch không kích hoạt chuyển cảnh. Bản không JavaScript vẫn đọc/cuộn bình thường.

`npm run check:intro`: native touch Chrome, ba viewport. `npm run check:webkit`: WebKit, bốn viewport iPhone/iPad sau khi cài `npx playwright install webkit`. Bài WebKit dùng tap/phím thật và touch tổng hợp để kiểm tra handler, chưa thay thế Safari trên thiết bị iOS vật lý. Ảnh/log ở `reports/mobile-intro/` và `reports/webkit-intro/`.


## Khởi động nhanh và hiệu ứng mobile — 29/10/2026

Lời chào Hello có sẵn trong HTML và được giữ rõ trong lúc khởi tạo. Bộ dựng Tailwind CDN đã thay bằng CSS local khoảng 25 KB; font và script huy hiệu DMCA tải độc lập. Workspace giữ HTML đọc được nhưng opacity 0 trong intro để tránh vẽ nền phía sau; noscript vẫn hiện nội dung. Sau khung hình đầu, các factory workspace chạy từng việc trong idle slice. Bấm Bỏ qua hoặc vuốt sớm được ghi nhận và thực hiện khi đã sẵn sàng; vào cảnh 2 sớm không bị DOMContentLoaded đưa ngược về cảnh 1.

Trên breakpoint điện thoại/màn hình ngang thấp, không hiện quick nav và không tạo hạt sáng ghép tab. Tiêu đề hiện một khối, mô tả fade cả đoạn thay vì dựng hàng trăm ký tự, thẻ fade ngắn thay cho pop/glow 3.5s, phần kiểm chứng dùng một observer/fade thay cho tải GSAP. Canvas intro giới hạn khoảng 30fps trên điện thoại; desktop vẫn giữ hiệu ứng hiện tại.

Chạy `npm run build:css` sau khi thêm/sửa lớp Tailwind. Lệnh `npm run prepare:public` tự build CSS và audit trước khi đóng gói. **Khi cập nhật hosting phải đưa cả index.html và vendor/tailwind.min.css mới lên.** Kiểm tra `npm run check:startup` giữ font ngoài chưa trả về để xác minh cảnh 1 không phụ thuộc font/CDN, đồng thời thử input trước khi workspace sẵn sàng. Bằng chứng đo trên máy thử, không cam kết thời gian/FPS trên mọi thiết bị.


## Cụm sáng mở đầu hiện dần — 29/10/2026

Canvas mở đầu bắt đầu ở opacity 0, chỉ hòa vào màn hình sau khi đã vẽ đủ khung đầu. Lớp sáng nền CSS nhẹ xuất hiện trước, rồi nhường chỗ cho canvas bằng fade 1.1s và chuyển động nâng nhẹ 18px. Hiệu ứng chỉ chạy một lần; resize, đổi theme hay quay lại tab không làm hiện lại. Bỏ qua/chuyển vào workspace hủy công việc chờ và giữ fade-out cũ.

Các gradient màu của 12 blob được vẽ vào atlas 192px mỗi ô có viền trong suốt, rồi tái sử dụng trong các khung sau; chỉ dựng lại khi đổi theme. Canvas intro giới hạn DPR 1, atlas được giải phóng cùng intro. Workspace đợi phần hiện sáng bắt đầu ổn định mới tự boot; Go/Skip/vuốt vẫn kích hoạt ngay, có fallback để không bị kẹt. Reduced motion không chạy đoạn fade/di chuyển.

`npm run check:intro-entrance` kiểm tra opacity trung gian, một lần xuất hiện, theme/resize, số lệnh vẽ và thu hồi bộ đệm trên Chrome/WebKit ở mobile/desktop. Bằng chứng trong `reports/intro-entrance/`; đây không phải đo FPS/GPU hay kiểm tra iPhone vật lý. Backup: `backups/before-soft-intro-glow-2026-10-29.zip`.


## Tách nét chữ và khôi phục cảnh 1 — 29/10/2026 (mới nhất)

- Cảnh 1 lấy lại chuỗi Hello → Xin chào và nhịp xuất hiện từng ký tự từ file Claude gốc. Lời chào không chờ workspace; workspace chỉ khởi tạo khi người xem bấm Go/Bỏ qua hoặc yêu cầu vào trang. Bỏ Hello tĩnh và lớp ambient được thêm ở bản trước. Cụm màu giữ quỹ đạo gốc, hiện nhẹ trong 450ms bằng opacity và dùng lại cache màu.
- Sáu subset font gốc của lời chào được nhúng ngay trong index.html; không đợi Google Fonts rồi đổi hình dạng chữ. Bản CSS nguồn và giấy phép nằm trong vendor/intro-fonts*. Giấy phép OFL phải đi cùng bản public.
- Hiệu ứng mới trong vendor/ideograph-magnet.js tách các vùng nét của chữ Hán, kana và Hangul khi rê chuột: tiêu đề 语义学, lời chào cảnh 1 và đoạn tiếng Trung ở demo. Nét rời được tách theo hình font đang hiển thị; nét nối liền có thể chia thành các vùng nhỏ. Đây là hiệu ứng hình ảnh, không phải phân tích bộ thủ hay thứ tự viết chữ.
- Các mảnh đẩy ra quanh chuột và ráp lại bằng lò xo mềm. Không đồng thời di chuyển cả chữ Hán bằng hiệu ứng cũ. Giữ nguyên text để sao chép/đọc, giữ chỗ chữ trong dòng; lớp canvas không bắt chuột hoặc chặn cuộn.
- Chỉ chạy với chuột và khi không yêu cầu giảm chuyển động. Tối đa 6 chữ đang tương tác, cache 32 hình chữ, dùng chung một vòng cập nhật; nghỉ khi ổn định và dọn khi cuộn, đổi kích thước, đổi theme, mất tiêu điểm, ẩn trang hoặc đổi lời chào.
- Kiểm tra: npm test; npm run audit; npm run profile; npm run check:startup; npm run check:intro-entrance; npm run check:ideographs. Báo cáo trình duyệt là Chrome/WebKit mô phỏng, không xác nhận FPS/GPU hoặc iPhone vật lý. Các báo cáo có hash nguồn cũ là lịch sử, không phải đo lại của bản hiện tại.
- Giữ nguyên file Claude bên ngoài folder. Gửi handoff/semantica-for-claude.zip nếu bàn giao; làm tiếp từ index.html hiện tại, không thay cả trang bằng bản tham chiếu.


## Tối ưu ảnh avatar

Chín ảnh avatar (`10`, `37`, `19`, `76`, `15`, `appraisal`, `impersonal`, `semantipedia`, `retrieval`) được phục vụ dưới dạng WebP 256 x 256 (~109 KB tổng, trước đây ~1,7 MB PNG 512 x 512). Chúng chỉ hiển thị ở 76-80 px nên 256 px vẫn nét trên màn hình 3x. Các file `.png` gốc được giữ lại làm nguồn nhưng không còn được tham chiếu hay đưa vào bản public. `banner.png` vẫn là PNG vì dùng cho og:image/twitter:image. Khi thay avatar, xuất lại WebP 256 px (chất lượng ~86, giữ alpha) và đưa cả file `.webp` lên hosting. Nên bật nén gzip/brotli cho `index.html` (~414 KB) trên hosting.