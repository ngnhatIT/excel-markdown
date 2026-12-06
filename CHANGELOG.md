# Changelog

> Quy tắc bump version (semver): `patch` (1.2.x) cho fix bug không đổi hành vi;
> `minor` (1.x.0) cho tính năng mới/tùy chọn mới; `major` (x.0.0) khi đổi format
> output mặc định hoặc breaking change IPC. Mỗi release cập nhật file này.

## Chưa phát hành
- **Dùng được cho mọi dự án, không riêng dự án Nhật**: converter nhận ô nhãn tiếng Anh / tiếng Việt (`Screen ID`, `Table Name`, `Mã màn hình`...) và nhãn riêng của dự án trong `x2m.json` (`rules.screenIdLabels` / `transitionLabels` / `labels`) thành dòng meta; banner nhận `Basic Design` / `Detailed Design` / `Thiết kế cơ bản`..., bảng `STT`, ghi chú `Note:` / `Lưu ý:`. Báo cáo So sánh 新旧, So với DB, CRUD図, 用語集 ra theo ngôn ngữ của tài liệu (ja / vi / en) thay vì luôn tiếng Nhật; 改訂履歴 mặc định theo ngôn ngữ tài liệu. 整合性チェック bắt thêm chữ mơ hồ tiếng Anh / Việt (`etc.`, `TBA`, `to be confirmed`, `v.v.`, `chưa xác định`...); tên màn hình `Login Screen` ≡ `Login`; cột khóa So sánh nhận `Item ID` / `Column name`...; file thuật ngữ nhận thêm `terms.md` / `thuật ngữ.md`; Trợ lý AI mở rộng câu hỏi theo mọi cách viết trong 用語集. Chú thích ALTER (`-- 要確認` / `-- Check` / `-- Cần xác nhận`), tiêu đề và tên file テスト仕様書 cũng theo ngôn ngữ tài liệu; tài liệu rỗng thì theo ngôn ngữ giao diện. テーブル定義 nhận thêm cột `Primary key` / `Required` / `Khóa chính` / `Kiểu dữ liệu`... Bảng có header bắt đầu bằng nhãn meta (`Screen ID | Screen Name | Description`, cả `画面ID | 画面名 | 説明`) giờ ra bảng thay vì bị đọc nhầm thành dòng meta. File `x2m.json` mẫu ghi sẵn `crudVerbs` và `itemColumns`. Tùy chọn mới **Nhãn hình / biểu đồ / 入力規則** (`convert.markerLang`: `ja` mặc định / `en` / `vi`): nhãn 〔図形〕〔矢印〕〔グラフ〕〔コメント〕〔入力規則〕 và tên loại biểu đồ in theo ngôn ngữ chọn (`〔Shape〕`, `〔Arrow〕`, `Column chart`...); Bản đồ thiết kế, テスト観点表, Mock đọc được cả ba dạng nên file .md cũ vẫn dùng được. Tài liệu mẫu và ví dụ trong tab Cách viết tài liệu theo ngôn ngữ giao diện. So sánh file Excel áp nhãn meta và `markerLang` của `x2m.json` gần file. 用語集 nhận cột ngôn ngữ bất kỳ ngoài Tiếng Việt / English (`한국어`, `中文`, `Français`...): cột đầu là thuật ngữ gốc (`日本語` / `Term` / `Thuật ngữ`), các cột dịch dùng cho tô sáng, dịch, Trợ lý AI và hiện trong tab Glossary. Người dùng mới và nút Mặc định: nhãn 〔…〕 theo ngôn ngữ giao diện (tùy chọn đã lưu giữ nguyên). Các hàm sinh báo cáo / テスト観点表 / Mock / ALTER mặc định theo ngôn ngữ của chính tài liệu thay vì luôn tiếng Nhật. Giao diện tiếng Anh và hướng dẫn tiếng Việt không còn chỉ nêu nhãn tiếng Nhật; tên file lưu (Mock, 影響調査, 整合性チェック, báo cáo thay đổi, 質問票, 完成度) theo ngôn ngữ giao diện; nút dịch dùng biểu tượng ⇄ thay cho 訳. Sửa: thông báo "không có chênh lệch" của So với DB chỉ hiện khi báo cáo là tiếng Nhật.
- **Dễ dùng hơn**: mở thư mục ở chế độ Đọc Markdown (và lúc khởi động, khi file xem lần trước không còn) thì mở luôn `README.md` / `index.md` gần gốc nhất, không có thì file đầu tiên; thả file `.md` kèm thư mục thì vẫn giữ file vừa thả. Thanh công cụ xem trước ở khung hẹp xếp thành hai hàng gọn (hàng nút, rồi tên file + số dòng / bảng / token đầy đủ) thay vì cắt tên và rơi lẻ vài nút. Thẻ **Tạo x2m.json** chuyển xuống cuối cột Tùy chọn và là nút có viền rõ. Màn hình trống của So sánh ghi đủ Excel, Word, Markdown.
- Trợ lý AI: hỏi khi chưa có API Key thì con trỏ nhảy thẳng vào ô nhập key.
- Sửa: Trợ lý AI báo "yêu cầu không hợp lệ" ở mọi câu hỏi sau khoảng 26 lượt hỏi đáp trong một cuộc trò chuyện (giờ chỉ gửi 12 message gần nhất, đúng mức main dùng).
- Sửa: **Chọn hết / Bỏ chọn hết** với nhiều file chỉ nhớ lựa chọn của file cuối, nên đổi tùy chọn "bỏ qua sheet DEL_" hoặc mở lại app thì các file kia bị tick lại.
- Sửa: file Excel đọc lỗi sau khi đổi tùy chọn không hiện lỗi và nút Thử lại; file từng lỗi được nạp lại thành công vẫn giữ dòng lỗi đỏ.
- Sửa: bấm Convert hai lần liên tiếp (lúc còn chờ chọn thư mục) làm mất thanh tiến độ và nút Hủy khi lần đầu vẫn đang chạy; mở file bằng Open with lúc app đang khởi động bị phiên trước đè mất.
- Trợ lý AI: cuộc trò chuyện được giữ khi sang chế độ khác rồi quay lại Đọc Markdown (trong phiên; đóng app là mất).
- Sửa: xóa hết file rồi Hoàn tác lúc file còn đang nạp làm file kẹt ở trạng thái đang đọc.
- **Sửa lõi Excel → Markdown** (chỉ đổi kết quả ở các ca trước đây ra sai; golden giữ nguyên):
  - Ô ngày dùng định dạng ngày mặc định của Excel ra `2026/10/14` thay vì kiểu Mỹ `10/14/26`.
  - Bảng 方眼紙 (ô tiêu đề gộp ngang): dòng dữ liệu đầu không còn bị nuốt vào tiêu đề thành `No / 1`.
  - Dòng dữ liệu có ô đầu là `No` / `#` / `項番` (vd cột Yes / No) không còn cắt bảng làm đôi.
  - Tiêu đề mục kết thúc bằng ` #` (vd `■言語 C #`) không còn mất dấu `#` khi hiển thị.
  - Tùy chọn vùng ô cắt ngang một ô gộp dọc (ô gốc ở trên vùng) không còn làm mất giá trị của ô gộp.
  - Nhãn 版数 / 作成者 nằm ngay trên dòng banner 基本設計 không còn bị bỏ mất.
  - Ô có `\` đứng trước chỗ xuống dòng không còn hiện chữ `<br>` nguyên văn.
- **Sửa lớp vẽ** (shape / mũi tên / biểu đồ):
  - Sơ đồ gom nhóm (group) có nhiều mũi tên chỉ ra mũi tên cuối: giờ ra đủ mọi `〔矢印〕`.
  - Text box là đầu mút của mũi tên không còn bị lấy làm nhãn mũi tên rồi biến mất khỏi danh sách `〔図形〕`.
  - Nội dung dự phòng cho Excel cũ (`mc:Fallback`) không còn sinh shape lặp hai lần hay dòng "biểu đồ này không dùng được".
  - Các đoạn gạch ngang (見え消し) liền nhau trong một ô gộp thành một `~~…~~` thay vì `~~a~~~~b~~` hiện lẫn dấu ngã.
  - Xuống dòng mềm (Shift+Enter) trong shape được giữ; mũi tên nối hai shape trùng chữ không còn bị bỏ; giá trị biểu đồ định dạng `%` in `25%` thay vì `0.25`; danh sách thả xuống có nháy kép lồng (`""`) ra đúng một dấu nháy.
  - Biểu đồ: danh mục nhiều tầng ghép đủ tầng (`2023 Q1`), danh mục ngày in theo định dạng ngày thay vì số serial.
- Sửa DDL / ALTER: giá trị mặc định là lời gọi hàm (`CURRENT_TIMESTAMP(6)`, `nextval('seq')`) không còn bị bọc nháy thành chuỗi; tên có `#` được bọc (trừ Oracle / SQL Server); MySQL `MODIFY COLUMN` / `ADD COLUMN` giữ `COMMENT`.
- Sửa So với DB: kiểu có chữ sau ngoặc (`timestamp(6) without time zone`, `bigint(20) unsigned`) không còn báo lệch kiểu sai.
- Sửa テスト観点表: chữ `Update` / `candidate` / `validate` trong 備考 không còn sinh dòng 形式チェック（日付）.
- Sửa: tiêu đề cột Tùy chọn / Trợ lý AI bị chữ bên dưới hiện xuyên qua khi cuộn; bảng 質問票 ở cửa sổ hẹp ép cột câu hỏi còn vài chữ một dòng (giờ cuộn ngang).
- **Bản đồ thiết kế, CRUD図**: động từ nằm trong tên cột (`DELETE_FLG`, `UPDATE_DATE`, `CREATE_USER`) không còn bị tính là thao tác D / U / C; dòng dài (ô bảng rộng) có động từ cách xa tên bảng không còn ra `?`.
- **Bản đồ thiết kế, 画面遷移**: 画面ID viết toàn góc (`ＳＣＲ００１`) trong dòng 画面遷移 khớp với màn hình đã định nghĩa, hết cảnh báo "chuyển tới màn hình chưa định nghĩa" sai.
- **Bản đồ thiết kế, tham chiếu**: 画面ID / tên bảng viết toàn góc trong câu văn (`ＳＣＲ００１`) được tính là tham chiếu; tên bảng tiếng Nhật là chuỗi con của bảng khác (`顧客マスタ` trong `顧客マスタ履歴`) không còn bị tính nhầm; cụm nối bằng `-` (`CUST_CD-DELETE_FLG`) ra từng cột.
- **Bảng lệnh Ctrl+K**: chọn một heading trùng tên nhảy tới đúng heading đó (trước luôn nhảy tới cái đầu tiên). Ô lọc cây file khớp file lẻ theo tên file, không theo cả đường dẫn. Bảng 改訂履歴 không thoát `\|` hai lần.
- **Mở tài liệu tại đúng chỗ**: bấm một vị trí trong Bản đồ thiết kế / 影響調査 / 質問票 hoặc một kết quả tìm kiếm khi tài liệu có nhiều heading trùng tên (`【処理概要】` ở mỗi màn hình) giờ cuộn tới đúng phần chứa dòng đó, không phải heading trùng tên đầu tiên.
- **Nhảy tới mục không còn bị lệch khi thao tác nhanh**: bấm một kết quả tìm kiếm (trang đang cuộn mượt) rồi bấm link / Lùi / Tiến ngay thì trước đây dừng lệch tới cả trăm px; hiệu ứng cuộn giờ do app tự điều khiển, dừng ngay khi có lần nhảy mới hoặc khi bạn tự cuộn, và tắt hẳn khi hệ điều hành bật "giảm chuyển động".
- **Mục lục khung xem trước**: file xuống dòng kiểu Windows (CRLF) có lại chip heading; chip nhảy đúng bảng / heading khi tài liệu có bảng một cột, heading kiểu `===` / `---` hoặc heading thụt lề. Nút TSV của bảng bỏ dấu thoát Markdown (`CUST\_CD` → `CUST_CD`).
- **Khung xem trước / HTML xuất / câu trả lời AI**: danh sách đánh số tiếp sau bảng hoặc khối code giữ đúng số bắt đầu (không đếm lại từ 1); task list (`- [x]`) hiện ô đánh dấu.
- **Dùng được cho mọi mẫu tài liệu, không chỉ một dự án**: `x2m.json` thêm `rules.labels` (nhãn 画面名, 機能ID / 機能名, テーブルID / テーブル名, 更新種別, cột テーブル編集仕様) và `rules.tableColumns` (tên cột テーブル定義). Nhãn `rules.screenIdLabels` giờ cũng áp dụng cho khối テーブル編集仕様 (trước chỉ áp cho danh sách màn hình). File mẫu do nút **Tạo x2m.json** sinh ra ghi sẵn mọi vai trò của hai khóa này (mảng rỗng) để chỉ việc điền; tab Hướng dẫn của Bản đồ thiết kế nhắc tới hai khóa.
- **So sánh nhận file Word (.docx)**: đọc tiêu đề, danh sách, đoạn văn và bảng (chỉ văn bản, không ảnh) thành Markdown để so 新旧 như Excel. Đọc trong worker riêng, giới hạn 30 MB file / 60 MB document.xml.
- **影響調査 lan sang mã nguồn**: nút **Quét mã nguồn** ở kết quả 影響調査, bạn chọn thư mục code, app liệt kê dòng nhắc tới bảng / cột / 画面ID (chỉ đọc; bỏ node_modules, .git, build…, không đi theo symlink; tối đa 5 000 file / 500 kết quả).
- **Bản đồ thiết kế: So với DB**: chọn `schema.json` do `tbls out -t json` sinh ra, so với テーブル定義 (bảng / cột có ở một bên, kiểu và NULL lệch nhau); không cần driver DB. Kiểu tài liệu không phải SQL (vd 文字列) và tài liệu suy từ テーブル編集仕様 chỉ so tên, không so kiểu. Xuất báo cáo Markdown.
- **Chế độ tập trung** (Ctrl+\\): ẩn cả hai cột bên để dành chỗ cho tài liệu; bấm lại phím đó (hoặc nút mở cột) để quay về. Không lưu vào cài đặt.
- **Tạo x2m.json mẫu** ngay trong cột Tùy chọn khi thư mục xuất chưa có (không bao giờ ghi đè file có sẵn; chỉ ghi các tùy chọn khác mặc định nên không khóa thừa), để mỗi dự án có luật riêng.
- Xem trước: thanh thống kê thêm **ước lượng số token** (≈, CJK 1 token / ký tự, còn lại 1 / 4) để biết tài liệu có vừa ngữ cảnh AI không.
- **Bản đồ thiết kế: nút Lưu JSON** xuất cả mô hình (màn hình, 遷移, bảng, tham chiếu, vấn đề) để script / công cụ khác dùng thẳng, không phải parse Markdown.
- **Chuyển nhanh giữa nhiều dự án**: chế độ Đọc Markdown nhớ 8 thư mục tài liệu mở gần nhất, chọn trong ô trên thanh tiêu đề (hiện khi có từ 2 thư mục).
- **Tùy chỉnh giao diện** (nút răng cưa ở thanh trái): 5 màu nhấn (chàm, xanh ngọc, tím, hồng đất, than chì, đạt tương phản chữ trắng ≥ 4.5:1 ở cả hai theme) và cỡ giao diện 90–125%; lưu theo máy, giá trị lạ trong store tự về mặc định.
- Trợ lý AI: tùy chọn **Tìm theo nghĩa (embedding)** (mặc định tắt, Gemini / OpenAI): trộn thứ hạng theo nghĩa với BM25
  (Reciprocal Rank Fusion) khi thư mục lớn hơn mức ngữ cảnh. Bật thì nội dung cả thư mục được gửi để lấy vector.
- Mock / テスト観点表: tên cột khớp một phần (`入力項目名`, `入力桁数`, `Input type`…), không cần khai trong `x2m.json`.
- **Gỡ bỏ (breaking)**: chế độ **Markdown → Excel** (engine `md2xlsx`, IPC `md:*`, giao diện, golden test). exceljs không còn
  đóng gói vào app (chỉ còn script sinh file mẫu dùng). テスト観点表 / báo cáo vẫn Copy TSV dán thẳng vào Excel.
- Mock màn hình / テスト観点表 chịu được tài liệu lệch mẫu: phần có bảng 項目定義 nhưng không ghi 画面ID thì lấy heading của phần làm
  màn hình; nhận thêm nhiều tên cột (`フィールド名`, `サイズ`, `必須/任意`, `説明`, `Field`, `Size`, `Mandatory`, `Tên trường`…);
  `x2m.json` thêm `rules.itemColumns` để khai tên cột riêng của dự án. Mock / 観点表 giờ cũng áp dụng luật trong `x2m.json`
  (trước chỉ Bản đồ thiết kế áp dụng).
- Trợ lý AI: thư mục lớn hơn mức ngữ cảnh thì model đổi câu hỏi thành từ khóa Nhật / Việt / Anh trước khi chọn file (thêm một
  lần gọi ngắn, chỉ gửi câu hỏi), nên câu hỏi diễn đạt khác tài liệu vẫn tìm đúng file. Thông báo lỗi và ghi chú của AI theo
  ngôn ngữ giao diện (trước chỉ tiếng Việt).
- Nội bộ: tách `shared/specIndex.ts` (1 075 dòng) thành `specCore`, `specIndex`, `specChecks`, `specImpact`, `specCrud`,
  `specDiagram`; nhận diện cột 項目定義 gom về một hàm (`itemColumns`) thay cho ba bản chép.
- **Gỡ bỏ (breaking)**: CLI `x2m` và MCP server `x2m-mcp` (`out/main/cli.js`, `out/main/mcp.js`, `resources\bin\*.cmd`).
  Mọi chức năng vẫn có trong app; ai đang dùng `x2m` trong script / CI / `git diff` textconv hoặc đã đăng ký MCP thì ở lại 2.3.0.
Minor: tính năng mới. Không có `x2m.json` thì mọi kết quả giữ nguyên như 2.3.0.
- Tính năng: **cấu hình dự án `x2m.json`** đặt trong thư mục tài liệu (đưa vào Git) để cả đội convert ra cùng kết quả và
  dùng chung luật nhận diện. `convert`: tùy chọn Excel → Markdown (trong app bị khóa theo file, CLI / MCP làm mặc định).
  `rules`: nhãn 画面ID / 画面遷移, chữ mơ hồ, động từ CRUD và cột khóa khi so sánh 新旧 của riêng dự án, cộng thêm vào
  luật có sẵn. App, CLI, MCP báo file đang áp dụng và cảnh báo khi file sai. CLI thêm cờ `--no-config`.
- Giao diện mới "Bản vẽ 設計書": bỏ hiệu ứng kính mờ; mặt phẳng màu giấy, chàm 藍 cho thao tác, đỏ 朱 cho lỗi / xóa;
  vùng đọc trải lưới 方眼紙 và tài liệu hiện như một tờ giấy. Bốn chế độ chuyển sang **thanh dọc bên trái** (nút sáng /
  tối ở đáy), thanh trên chỉ còn tên chế độ, ngôn ngữ và nút chính. Ghi chú về API key thu vào một dòng mở rộng.
- Dịch: sửa popup Dịch nhanh bị cắt mất nửa phải (khung kính giam `position: fixed`); popup ghi chiều dịch và các
  thuật ngữ 用語集 đã áp dụng. Thêm nút **訳** trên chip mục / bảng của thanh mục lục: dịch cả mục hoặc bảng, giữ cấu
  trúc Markdown, hộp hai cột Bản gốc | Bản dịch, Copy Markdown / Lưu .md. Tab **Dịch** ở cột phải (Đọc Markdown) giữ
  lịch sử dịch trong phiên. Giới hạn mỗi lần dịch tăng từ 4 000 lên 12 000 ký tự; IPC `ai:translate` trả
  `{ text, terms }`.
- Tính năng: tab **Hoàn thiện (完成度)** của Bản đồ thiết kế: % hoàn thiện cả thư mục, từng màn hình theo 6 tiêu chí và từng
  bảng theo 3 tiêu chí, yếu nhất trước, bấm để mở, Copy TSV / Markdown (`shared/completeness.ts`).
- Trải nghiệm ở cửa sổ hẹp (laptop): cột phải (Tùy chọn / Trợ lý AI) tự thu gọn khi cửa sổ < 1200px (bấm dải bên phải để mở,
  không ghi vào cài đặt); Copy / Xuất HTML / In gom vào menu **Xuất ▾** (dùng được bằng bàn phím) để thanh xem trước giữ một
  hàng; thanh tab Bản đồ thiết kế cuộn ngang, mờ dần ở mép bị cắt, nút Mock / Làm mới / Đóng luôn hiện; bảng 質問票 giữ
  cột Câu hỏi đủ rộng.
- Tính năng: **質問票** (tab của Bản đồ thiết kế): câu hỏi gửi khách sinh từ 整合性チェック, ô CRUD `?` và màn hình không có
  項目定義; phân loại 仕様確認 / 記載不備, câu hỏi tiếng Nhật / Việt / Anh, vị trí file:dòng bấm được, Copy TSV / Markdown /
  Lưu .md (`shared/qaSheet.ts`). CLI `qa <thư mục> [--lang] [--spec-only] [--format] [-o]` (TSV có BOM). Chỉ mục thêm
  `itemScreens`; cảnh báo chữ mơ hồ kèm câu gốc. Tab "Cách viết tài liệu" đổi tên thành "Hướng dẫn".
- Mock / Bản đồ thiết kế đọc được tài liệu tiếng Việt: nhãn `Mã màn hình` / `Tên màn hình` / `Chuyển màn hình`, `Mã bảng` /
  `Tên bảng`; từ khóa loại ô tiếng Việt (Chọn, Danh sách, Nút chọn, Hộp kiểm, Ngày, Số, Nhiều dòng, điện thoại, mật khẩu…);
  lựa chọn viết ở cột Ghi chú (`A / B`); chữ trên mock và font theo ngôn ngữ tài liệu (vi / ja / en). Sửa: `ラジオボタン`
  bị hiểu là nút bấm.
- Sửa: nút Dịch đôi khi không hiện khi cửa sổ app bị che / chạy nền (requestAnimationFrame bị dừng) -> dùng setTimeout;
  bước e2e Dịch hết chập chờn.
- Tính năng: **ALTER TABLE từ So sánh 新旧**: nút ALTER TABLE khi hai bản có テーブル定義; CREATE / DROP TABLE, ADD / DROP
  COLUMN, đổi kiểu / NULL / 既定値 theo 5 dialect, chỗ cần người quyết ghi `-- 要確認` (`toAlterSql` trong
  `shared/tableDef.ts`). CLI `migrate <cũ> <mới> [--dialect] [-o]`.
- Tính năng: **Mock màn hình từ 項目定義**: form bấm được theo 区分 / 型 / 桁数 / 必須 / 初期値, 〔入力規則〕 thành lựa chọn, nút
  và link 画面遷移; xem trong app (một tài liệu hoặc cả thư mục từ Bản đồ thiết kế) và Lưu HTML đứng riêng không JavaScript
  (`shared/mockScreen.ts`, CSS dùng chung `shared/mockScreen.css`). CLI `mock <đầu vào...> -o mock.html`. IPC `mdv:mockScreens`.
- Excel → Markdown: preset gộp còn 2 (**Cho người đọc**, **Cho AI / RAG**); bỏ "Bảng dữ liệu" vì khác "Chuẩn tài
  liệu" chủ yếu ở khoảng trắng trong mã nguồn (các tùy chọn đó vẫn chỉnh riêng được). Dòng mô tả preset đang chọn hiện
  ngay dưới nút (trước chỉ ở tooltip); tổ hợp khác thì báo "Tùy chỉnh". Kết quả convert mặc định không đổi.
- Bản đồ thiết kế: tab **Cách viết tài liệu**: 5 thứ bản đồ cần (画面ID, 画面遷移, テーブル定義, tham chiếu bảng / cột,
  用語集) với trạng thái đã có / chưa có của thư mục đang mở và ví dụ cách viết; bảng nhận diện từng file (file không
  nhận ra gì đứng cuối); tài liệu mẫu để copy / lưu (`src/shared/specGuide.ts`, có test chạy bằng chính bộ nhận diện).
  Màn trống có nút dẫn tới tab này. "Vừa khung" chỉ thu nhỏ, không phóng to sơ đồ nhỏ. Chỉ mục có thêm `rels`.
- Trợ lý AI: câu trả lời không còn tràn khỏi cột (bảng / khối code cuộn ngang bên trong, định danh và URL dài tự
  ngắt, chip trích dẫn rút gọn bằng "…").
- Bỏ phần trùng lặp: thanh trạng thái dưới cùng (số sheet đã có trên nút Convert, phiên bản ở menu Giới thiệu, phím
  tắt ở tooltip); nút "Dịch sang tiếng Việt" của Trợ lý AI (thay bằng nút 訳 trên mục / bảng và tab Dịch); nút mở thư
  mục trên cây file ở Đọc Markdown (đã có nút chính ở thanh trên).
- Giao diện: thanh công cụ xem trước về một hàng (khung hẹp thì nhãn nút thu thành icon + tooltip); màn So sánh nền
  đặc thay vì lưới; nút chính ở thanh dưới phẳng cùng kiểu với nút khác; bo góc nút / thẻ / hộp thoại thống nhất
  6–8px, bỏ bóng "kính" còn sót; nút chọn nhà cung cấp AI không còn xuống dòng.
- Bản đồ thiết kế: mỗi tab là một tờ giấy trên nền lưới (chữ không đè lên dòng kẻ); thanh tab, chip thống kê và nút làm
  mới / đóng chung một hàng (chip không vừa thì ẩn trọn, số vấn đề luôn đứng đầu); sơ đồ có nút **Vừa khung / Cỡ thật**;
  câu báo 整合性チェック xuống dòng thay vì bị cắt.
- Bản đồ thiết kế: **CRUD図** suy thao tác từ tên màn hình khi dòng không có động từ (ô 項目定義 `入力`…), ghi chữ thường
  (`顧客検索画面` → `r`, `顧客登録画面` → `c`) để tách khỏi thao tác có bằng chứng; trước đây các ô này đều là `?`.
- 整合性チェック thêm cảnh báo `item-length`: hạng mục nhập trong 【項目定義】 có 桁数 lớn hơn cột chữ (CHAR / VARCHAR /
  文字列…) cùng 論理名 trong テーブル定義 (chỉ báo khi dài hơn mọi cột cùng tên). Cảnh báo, không đổi mã thoát của `lint`.
- 影響調査 và 整合性チェック trong app có **Copy Markdown / Copy TSV / Lưu .md** (trước chỉ CLI xuất được).
- Đọc Markdown (và đầu vào thư mục của CLI / MCP) quét cả thư mục bắt đầu bằng dấu chấm (`.review`, `.docs`...); chỉ còn
  bỏ thư mục của công cụ / VCS / IDE (`.git`, `.svn`, `.vscode`, `.idea`, `.venv`, `.cache`...) và `node_modules`.

## 2.3.0 — 2026-11-09
Minor: tính năng mới. Output Excel → Markdown chỉ đổi ở sheet có ảnh / shape / biểu đồ / comment / 入力規則 /
chữ gạch ngang, và link sang sheet khác (trước là link chết `#'Sheet'!A1`, nay trỏ đúng mục / file).
- Tính năng: **CRUD図** (画面 × テーブル, C/R/U/D từ động từ, `?` khi không rõ, bằng chứng file:dòng; CLI `crud`, MCP
  `crud`) và **用語集 dự án** (`用語集.md`: dịch nhanh + tìm kiếm AI dùng đúng thuật ngữ; gợi ý bảng 用語集); lint thêm
  cảnh báo cách viết mơ hồ (など / 適宜 / TBD / 要確認…) và cột cùng tên khác kiểu / độ dài.
- Tính năng: **テスト観点表 / テスト仕様書** sinh tại chỗ từ 画面設計書 (必須, biên 桁数, 形式, 初期値, lựa chọn, nút,
  画面遷移; 参照元 file:dòng), copy TSV / Markdown, lưu `.md`; nội dung ja / vi / en.
- Production: error boundary (lỗi giao diện không còn màn hình trắng), log `unhandledRejection` / renderer /
  tiến trình con bị dừng, log xoay vòng `error.1.log`; menu app riêng (Sửa / Xem / Trợ giúp: Giới thiệu, Kiểm tra cập
  nhật thủ công, Mở thư mục log, Copy chẩn đoán, Đặt lại cài đặt; bản đóng gói không có Reload / DevTools); chữ phía
  main (hộp thoại, lỗi) theo ngôn ngữ giao diện; `sandbox: true`, từ chối quyền web, kiểm đầu vào `store:set` /
  `ai:ask` / `excel:preview`; nhớ cửa sổ phóng to; preview file khổng lồ cắt ở ~2 triệu ký tự, cache worker theo dung
  lượng (≤ 150 MB); mở `.md` bằng "Open with" vào chế độ Đọc Markdown.
- Đóng gói: installer en / ja / vi, tên file `ExcelToMarkdown-Setup-<phiên bản>.exe`, thêm vào "Open with" cho
  xlsx/xlsm/xls/md mà không giành app mặc định; lệnh `x2m` / `x2m-mcp` sau khi cài; workflow phát hành theo tag
  (kèm SHA256), CI đóng gói Windows + e2e Windows.
- Accessibility: màu đạt WCAG AA ở cả hai theme; hộp ER / popover DDL giữ Tab bên trong và trả focus khi đóng.
- Tính năng: chế độ **So sánh 新旧** hai bản thiết kế (Excel hoặc Markdown): so theo sheet → mục → dòng bảng
  khớp theo cột khóa, tô chữ đổi trong ô, chỉ hiện thay đổi, F7 / Shift+F7, xuất / copy báo cáo
  `場所 | 項目 | 旧 | 新`. Lõi `src/shared/specDiff.ts`, IPC `compare:read` (worker riêng, giới hạn 120 giây).
- Tính năng: **giao diện tiếng Việt / English / 日本語** (VI · EN · 日本語 ở thanh trên, lần đầu theo hệ điều hành).
- Tính năng: **Dịch nhanh đoạn bôi đen** (popup, Ctrl+Shift+T) qua nhà cung cấp AI đã cấu hình; IPC `ai:translate`.
- Tính năng: Đọc Markdown có **Ctrl+K** (nhảy tới file / heading), **Lùi / Tiến** (Alt+← / →), link `#mục` /
  `file.md#mục` cuộn đúng mục, tự tải lại file vừa bị sửa khi quay lại cửa sổ, tìm không phân biệt
  hiragana / katakana; khung AI có **Xuất .md** cuộc trò chuyện (IPC `export:md`).
- Tính năng: Excel → Markdown đọc **入力規則** (danh sách thả xuống), chữ **gạch ngang** (見え消し → `~~…~~`),
  **link sang sheet khác**.
- Tính năng: CLI `textconv` (git diff file Excel dạng Markdown), `md2xlsx`, đầu vào là thư mục, `--no-clobber`,
  `--help`, `--version`. MCP thêm `build_excel`, `list_sheets`, `preview_sheet`, `outline`, `read_doc` chia trang,
  `convert_excel` nhận `dir` và cần `overwrite: true` để ghi đè.
- Tính năng: Markdown → Excel giữ đậm / nghiêng / gạch / code trong ô bảng (rich text), căn lề cột, link trong đoạn,
  link sang sheet khác, 入力規則 thành danh sách thả xuống, コメント thành note của ô, nhúng ảnh PNG/JPEG cạnh file .md.
  Sửa: trích dẫn / list lồng rất sâu làm tràn stack, đoạn văn rất dài chạy chậm theo hàm bậc hai, khối code 100 000 dòng
  bị treo, bảng > 16 384 cột, số > 15 chữ số sai chữ số; file chỉ có heading không còn bị bỏ, file rỗng báo lỗi rõ.
- Tính năng nổi bật: **Bản đồ thiết kế + 影響調査** trong Đọc Markdown: 画面遷移図 tự dựng từ 画面ID / 画面遷移 /
  〔矢印〕 (bấm để mở), ER cả thư mục, phân tích ảnh hưởng khi sửa bảng / cột / màn hình, 整合性チェック (ID trùng,
  遷移 treo, cột không tồn tại). Lõi `src/shared/specIndex.ts`, IPC `mdv:specIndex`; CLI `impact` / `lint` (CI), MCP `impact`.
- Tính năng: **テーブル定義書 → DDL / ER / JSON**: nút DDL trên bảng định nghĩa (Generic / PostgreSQL / MySQL / Oracle /
  SQL Server), nút ER vẽ sơ đồ quan hệ Mermaid của file; CLI `ddl`, MCP `table_ddl`.
- Tính năng: So sánh tự tạo dòng **改訂履歴** (版数 / 改訂日 / 改訂者 / 改訂箇所 / 改訂内容) từ các thay đổi, copy
  Markdown hoặc TSV dán Excel.
- Giao diện: font Be Vietnam Pro đóng gói (offline), font Nhật cho giao diện 日本語, màu nhấn dịu hơn, tiêu đề khung
  không viết hoa, popup / toast / bảng lệnh gần đặc dễ đọc, front-matter YAML hiện thành khối code.
- Sửa: file text đổi đuôi `.xlsx` không còn được nhận như Excel; lỗi thư viện (zip/CFB) thành thông báo tiếng Việt
  ở app, CLI và MCP; copy TSV bảng dài đủ dòng; nút Lùi / Tiến không còn bị đẩy ra ngoài ở cửa sổ hẹp; link hỏng
  không tạo "file ma"; In / PDF không in banner; Hủy ở hộp thoại ghi đè không hiện như lỗi; khung AI hết tràn
  ngang; lưu khi chưa có key thì nhắc dán key.
- Tính năng: Excel → Markdown đọc **biểu đồ** (.xlsx): cột/thanh/đường/tròn/vùng/phân tán/radar..., cả biểu đồ
  kết hợp, thành `**〔グラフ B3:H18〕縦棒グラフ・折れ線グラフ「tiêu đề」**` + bảng số liệu (giá trị cache trong file,
  tối đa 1 000 danh mục). AI/RAG/MCP đọc được số liệu biểu đồ.
- Tính năng: chế độ Đọc Markdown **tìm trong nội dung** mọi file của thư mục (nút Tên / Nội dung ở
  ô lọc); bấm kết quả thì mở file, cuộn tới chỗ khớp và tô sáng từ khóa. IPC mới `mdv:search`.
- Bảo mật: `uuid` của exceljs nâng lên 11.1.1 (`overrides`), `npm audit --omit=dev` sạch.
- Bảo mật: file .xlsx độc đặt tên ảnh chứa `\` không còn ghi được file ra ngoài thư mục xuất (Windows);
  MCP `convert_excel` chỉ nhận file Excel (trước đọc được file text bất kỳ); XML lớp vẽ có vạn thẻ
  không đóng không còn làm treo worker (quét tuyến tính + preview giới hạn 120 giây).
- Sửa: `store.json` không còn bị ghi đè trắng (mất cài đặt và API Key) khi lỗi đọc tạm thời (EBUSY/EPERM).
- Sửa: AI "chỉ file đang xem" với file lớn ít mục bị cắt vừa mức ngữ cảnh thay vì gửi vài trăm nghìn token.
- Sửa: tick sheet không còn tải lại preview; preview không kẹt "Đang convert..."; Enter chốt chữ IME
  không gửi câu hỏi AI; rời chế độ Đọc Markdown thì dừng câu trả lời đang stream; bấm trích dẫn AI
  không còn khóa tab Mã Markdown; mở thư mục nhanh liên tiếp không bị kết quả cũ ghi đè; mục lục
  HTML xuất không escape hai lần (`A &amp;amp; B`); focus bàn phím hiện rõ trong cây file.
- Sửa (kiểm bằng Gemini thật): model mặc định `gemini-2.5-flash` bị Google ngừng cấp cho key mới (404) nên người dùng
  mới không hỏi được AI; mặc định nay là alias `gemini-flash-latest`, model đã lưu bị ngừng thì tự chuyển sang alias này.
  Nhận key Gemini dạng mới `AQ.…` (gợi ý + che key trong thông báo lỗi).
- Sửa: Markdown → Excel bỏ front-matter YAML đầu file (không còn sheet rác `source_ … sheet_ …`).
- MCP: `protocolVersion` lạ trả bản mới nhất hỗ trợ, batch trả `-32600`, tool lạ trả `-32602`.
- Dependency: electron 44.10.2, vitest 5.1, tailwind 4.3.5 (bản vá).
- Bảo mật: renderer không còn đọc/ghi được API Key Claude / OpenAI qua `store:get` / `store:set`
  (trước chỉ chặn khóa của Gemini).
- Sửa: cửa sổ không còn mở ra ngoài màn hình khi màn hình phụ lần trước đã rút (bỏ vị trí đã lưu).
- Sửa: thanh tiến độ Excel → Markdown chạy tới cuối cả khi có file bị hủy / không đọc được;
  bấm Dừng trong chat AI không còn ghi vào `error.log`.
- Nội bộ: tách `src/main/index.ts` (847 dòng) thành `window.ts` + IPC theo tính năng
  (`adapters/inbound/ipc/`); renderer gom theo tính năng (`features/`), tách hook convert khỏi `App.tsx`;
  client Gemini về `llm/` cùng kiểu trả về với Claude/OpenAI; app và CLI dùng chung một hàm ghi `.md`;
  xóa 22 icon và 3 class không dùng; `types.ts` vào `src/shared/`; tài liệu kiến trúc gộp về
  `docs/architecture.md`, nhật ký quá trình vào `docs/history/`. CI chạy thêm Windows.
- Tính năng: **Trợ lý AI nhiều nhà cung cấp**: Gemini, Claude (SDK `@anthropic-ai/sdk`, mặc định
  `claude-opus-5-5`, bật `fallbacks: "default"` cho model hỗ trợ) và OpenAI / Codex (Responses API,
  `store: false`). Key riêng từng bên (key Gemini cũ giữ nguyên), danh sách model lấy từ API.
- Tính năng: câu trả lời AI **stream** (hiện dần, kênh IPC `ai:delta`); khối tài liệu chuyển lên
  system/instructions để nhà cung cấp cache được khi hỏi tiếp, hiện số token đọc từ cache.
- Tính năng: chọn **ngữ cảnh tối đa** 32k / 120k / 250k token (mặc định 32k như cũ); ước lượng token đếm chữ Nhật ~1 token/ký tự.
- Tính năng: nút nhanh **Sinh test case** và **Đối chiếu chéo** (cả thư mục).
- Tính năng: **MCP server** `out/main/mcp.js` (stdio) cho Claude Code / Codex / Claude Desktop:
  `convert_excel`, `list_docs`, `search_docs`, `read_doc`.
- Sửa: meta trong front-matter (`meta: {"画面ID": ...}`) bị bộ RAG bỏ qua, nay vào tiêu đề từng mục.
- Tính năng: Excel → Markdown đọc **lớp vẽ** của sheet .xlsx (`domain/excel/drawings.ts`): ảnh ghi ra
  `<tên>_images/` và chèn `![tên (A7:H24)](...)` đúng chỗ trong sheet; chữ trong shape/text box/callout
  thành `- 〔図形 B10〕...`; mũi tên nối hai shape thành `- 〔矢印〕A → B（nhãn）`; comment ô thành
  `- 〔コメント B56: ô〕...`. Preview nhúng ảnh dạng data:. Chưa đọc biểu đồ/SmartArt và lớp vẽ của .xls.
- Tính năng: nhóm **Nâng cao** ở cột Tùy chọn (mặc định tắt, output cũ không đổi): vùng ô
  (`A1:F40`), hiện công thức (`` `=SUM(..)` `` cạnh giá trị), front-matter YAML (file nguồn, sheet),
  tách bảng mỗi N dòng (lặp header, cho RAG/LLM).
- Tính năng: nút **Xuất HTML**: trang đứng riêng, mặc định full width (nút Rộng/Đọc, ẩn mục lục, cỡ chữ A−/A+, nhớ lựa chọn; (hero + chip, mục lục scrollspy + tìm mục, callout `> [!NOTE]`, copy code, lọc/sắp xếp bảng, đổi sáng/tối, thanh tiến độ, in), một script inline cố định, CSP chặn mạng, `src/shared/guideHtml.ts`.
- Tính năng: nút **In / PDF** ở khung xem trước (`window.print`, CSS `@media print` chỉ in nội dung).
- Tính năng: **CLI headless** `node out/main/cli.js a.xlsx -o out [--per-workbook --range A1:F40
  --formulas --front-matter --chunk N]`, cùng engine với app (`src/main/cliCore.ts`).
- Tính năng: chế độ **Đọc Markdown** (nút thứ ba ở Header). Mở thư mục (dialog / `Ctrl+O` /
  kéo thả) -> cây file `.md` (đệ quy, bỏ `node_modules` + thư mục ẩn, tối đa 5 000 file), lọc,
  thu gọn thư mục, ↑/↓; mở file lẻ; xem HTML hoặc mã Markdown. Ảnh tương đối qua scheme
  `x2m-img:` (main chỉ phục vụ file ảnh nằm trong thư mục đã mở; CSP `img-src` thêm `x2m-img:`);
  link `.md` tương đối mở trong app. Nhớ thư mục + file đang xem.
- Tính năng: cột **Tùy chọn** thu gọn được thành dải hẹp, nhớ trạng thái (`sideCollapsed`).
- IPC mới: `dialog:openMarkdownFolder`, `mdv:list` (chỉ thư mục tồn tại), `mdv:read` (chỉ `.md`/`.markdown`).

## 2.2.0 — 2026-10-19
Minor: tính năng mới; **output Excel → Markdown không đổi** (`test/golden/*.md` giữ nguyên byte).
- Tính năng: chế độ **Markdown → Excel** (công tắc ở Header, nhớ chế độ cuối). Chọn file `.md`
  bằng kéo-thả / `Ctrl+O`, ↑/↓ đổi thứ tự, xem trước Markdown + danh sách sheet, nút **Tải lại**
  từng file (đọc lại preview + tên sheet sau khi sửa file `.md`; không theo dõi file tự động), ô
  "Tên file Excel" (mặc định theo tên chung trước `__`), `Ctrl+Enter` tạo file. **Mọi file trong danh sách
  gộp thành một `.xlsx`**; có nút Hủy; file đích đã có thì hỏi `Ghi đè` / `Hủy`; ghi file tạm
  `.partial` rồi đổi tên nên Hủy/lỗi không để lại `.xlsx` dở; một file `.md` lỗi thì không tạo
  file. File `.md` không phải UTF-8 (vd Shift_JIS) bị từ chối với thông báo nêu tên file, thay
  vì ghi chữ lỗi mã vào Excel.
- Bố cục Excel: font 游ゴシック 10, ẩn gridline, A4 ngang vừa 1 trang rộng; banner 基本設計,
  bảng 版数, meta merge ngang, bảng có header nền + viền, section, ghi chú, đoạn văn. Chữ trong
  ô là chữ hiển thị (bỏ escape, `<br>` thành xuống dòng); số giữ đúng hiển thị (`0001` text,
  `1.0` → `0.0`, `12.50%` → `0.00%`) và không có tam giác xanh (`ignoredErrors`).
- Markdown viết tay: list đánh số luôn giữ số `N. ` (kể cả `1. **初期表示**: …`, không thành
  ô meta); list con đánh số trong value meta và trong ghi chú `>` cũng giữ số. `<br>` trong khối
  HTML (vd `<br>` rồi xuống dòng `次の段落`) thành xuống dòng, không còn lọt chữ `<br>` vào ô.
- Dependency: **exceljs 4.4.0 chỉ dùng để GHI** file do app tạo (không bao giờ đọc file ngoài),
  thêm `jszip`; `npm audit` báo 2 moderate (`uuid`), chấp nhận vì chỉ ghi. Main process không
  nạp exceljs: worker nạp bằng `import()` động khi có yêu cầu `mdToXlsx`.
- Chiều cao dòng: Excel không tự giãn ô merge nên app tự tính, theo **16.5pt mỗi dòng** (đo bằng
  Excel thật với 游ゴシック 10). Đoạn văn/ghi chú dài hoặc nhiều dòng trải ngang cả bề rộng
  bảng; đoạn cao hơn 409.5pt (giới hạn một hàng Excel) được **tách thành nhiều hàng merge liền
  nhau**. Số dòng ước lượng theo bề rộng glyph đo bằng Excel thật (chữ hoa, số, định danh
  `TBL_CUSTOMER`… rộng hơn chữ thường) và mô phỏng xuống dòng theo khoảng trắng như Excel, nên
  câu SQL/định danh dài không còn bị che dòng cuối (kiểm bằng AutoFit của Excel thật). Emoji
  (✅ ❌ ⭐ ⌛…, Excel hiển thị ~18–19px) tính 20px, ký tự khác rộng hơn 1em (⟶ ⸻ U+FDFD, chữ
  Ấn/Đông Nam Á…) theo bảng đo bằng Excel thật, nên hàng có emoji không còn bị che chữ.
- Heading và dòng code dài: merge từ cột A tới cột cuối như đoạn văn, tự xuống dòng, chiều cao
  do app tính (heading 游ゴシック 12 đậm 19.5pt/dòng; code MS Gothic đơn cách max(15, 12 × dòng + 1.5)pt) nên
  không tràn ra ngoài vùng in và bị cắt khi in; mỗi dòng code vẫn một hàng, dòng quá cao tách
  thành nhiều hàng. Xuống dòng mô phỏng đúng Excel: sau khoảng trắng **và sau dấu `-`** (một dấu `-`
  cuối dòng được treo) — chuỗi `a-b-c…`, UUID, URL, ngày `2026-10-19` không còn bị che dòng cuối.
- Kiểm tra: `scripts/xlsx-snapshot.ps1` mở file bằng Excel thật (COM), báo `REPAIRED` nếu Excel
  đòi sửa file và chụp PNG từng sheet; test golden + round-trip cho chiều mới; E2E mở rộng
  (62 kiểm tra), 463 unit test; `scripts/measure-glyphs` đo lại bảng bề rộng glyph bằng Excel thật
  và sinh `glyphTable.ts`.
- Giới hạn round-trip đã biết (spec §11): `md → xlsx → md` chỉ ổn định với Markdown do app tạo;
  label meta ngoài `META_LABELS` của engine Excel → Markdown (vd `**作成者**:`) và bảng 2 cột có
  thể ra khác sau một vòng. Chỉ ghi chữ thuần (không giữ đậm/nghiêng giữa câu); link nội bộ `#…`
  và scheme khác http/https/mailto thành chữ thuần; `---` trang trí trong Markdown viết tay tách
  thêm sheet.

## 2.1.0 — 2026-10-19
- Hiệu năng: đọc Excel trong tiến trình riêng (Electron utilityProcess). Cửa sổ không
  còn treo khi convert file lớn (E2E 3 file 60k dòng: IPC chậm nhất 1693 ms → ~5 ms);
  file quá lớn có làm worker crash cũng không sập app.
- Tính năng: nút **Hủy** khi đang convert (dừng sau ~0.1 s; file đã ghi giữ nguyên,
  file chưa xong báo "Đã hủy").
- Hiệu năng: cache workbook đã parse (theo đường dẫn + mtime/size). Đổi sheet khi xem
  trước file 10 sheet × 5000 dòng: ~760 ms → ~27 ms.
- Bảo mật: Content-Security-Policy cho giao diện (không inline script, không tải mạng).
- Code: tách `App.tsx` (1190 dòng) thành components + hooks; main process không nạp
  SheetJS.
- Test: E2E `npm run e2e` (37 kiểm tra trên app Electron thật); 186 unit test.

## 2.0.0 — 2026-10-19
Major vì **đổi format output mặc định** (escape) — xem quy tắc bump ở đầu file.
- Engine: escape ký tự Markdown/HTML trong ô (tùy chọn "Escape ký tự Markdown/HTML
  trong ô", mặc định bật). Nội dung ô hiển thị nguyên văn khi render: `<null>`,
  `<input>` không bị ẩn; `*必須*`, `__x__` không thành nghiêng/đậm; `&nbsp;` không
  thành entity; `1~10, 20~30` không gạch ngang; `[a](b)` không thành link; `# x`,
  `1. x`, `- x`, `---` đầu dòng không thành heading/list/đường kẻ. Chỉ escape chỗ bị
  hiểu nhầm (`snake_case`, `a < b`, `<画面名>`, `1~10` giữ nguyên). Tắt tùy chọn để
  có output như 1.x.
- Engine: luôn có dòng trống trước bảng/heading/quote/đoạn văn đi sau sub-bullet meta.
  Trước đây bảng nằm ngay dưới dòng nối tiếp meta (Excel không có dòng trống) bị
  render lồng trong list item, đoạn văn bị nối vào bullet.
- Engine: giữ khoảng trắng toàn角 (U+3000) giữa chữ và ở đầu dòng 2+ trong ô nhiều
  dòng (trước đây gộp thành 1 dấu cách ASCII).
- Hiệu năng: quét theo vùng có nội dung thật thay vì `!ref` (Excel ghi `!ref` theo
  vùng có định dạng). Sheet `!ref` A1:AZ300000 với 1 ô: 11.8 s / 402 MB → ~0 ms.
  Danh sách sheet hiện số dòng thật. Merge vượt ngoài `!ref` không còn crash.
- Test: golden test với 3 file Excel mẫu (`test/fixtures`, gồm 2 file do Excel 16
  ghi: .xlsx và .xls); 71 test round-trip escape qua `marked`; tổng 173 test.
  `npm run test:update` cập nhật golden.

## 1.3.1 — 2026-10-19
- Fix: kéo-thả file vào app không hoạt động (Electron 32+ bỏ `File.path`);
  chuyển sang `webUtils.getPathForFile` qua preload.
- Bảo mật: nâng SheetJS 0.18.5 → 0.20.3 (cài từ cdn.sheetjs.com), vá
  GHSA-4r6h-8v6p-xvw6 (prototype pollution) và GHSA-5pgg-2g8v-p4x9 (ReDoS).
- Bảo mật: nâng Electron 34 (hết hỗ trợ) → 44.9.0; electron-builder 26.15.3.
- Bảo mật: cửa sổ app không còn bị điều hướng bởi link trong preview (link
  tương đối / `file://` / UNC bị chặn); chỉ link http/https/mailto mở trình
  duyệt ngoài. `shell:openPath` chỉ mở thư mục, từ chối mọi file.
- Dev: `npm run dev` tự tải binary Electron nếu thiếu (`predev`).
- Thay đổi hành vi: hộp thoại chọn file/thư mục mặc định mở thư mục Downloads
  (Electron 43+).
- Test: 91 test (thêm 7 test cho `guards.ts`).

## 1.3.0 — 2026-10-12
- Engine: bỏ dòng ma từ merge dọc trong header; hyperlink trong meta; ô đơn lẻ
  trùng meta label thành bullet.
- Bảo mật: sanitize HTML preview chống XSS; link mở trình duyệt ngoài.
- UX: progress bar từng file; second-instance nhận file; nhớ sheet đã chọn;
  giờ convert cuối; empty state lọc sheet; Escape đóng panel.
- A11y: contrast WCAG AA; aria-label/labels; role=status; focus-visible.
- Robust: lỗi tiếng Việt (ENOENT/EACCES/EISDIR); serialize store writes;
  guard IPC khi đóng window; bỏ file workbook rỗng.
- Test: 80 test (fuzz + regression file thật).

## 1.2.0 — 2026-10-12
- Tùy chọn nhận diện bảng 2 cột (mặc định tắt).
- Sheet ẩn trong Excel: hiện tag "ẩn", mặc định không tick.
- Hỗ trợ file .xls.
- Phím tắt Ctrl+O (thêm file), Ctrl+Enter (convert).
- 28 unit test cho converter; CI GitHub Actions.

## 1.1.0 — 2026-10-12
- Nhận diện tài liệu 基本設計: banner, meta 機能ID/画面ID/テーブルID, section 【...】/■....
- Bảng No/№/項番, ô merge dọc, công thức liên sheet, ô nhiều dòng.
- Preview rendered/source, copy Markdown, xuất per-sheet/per-workbook.

## 1.0.0 — 2026-10-12
- Bản đầu tiên: chọn file Excel, convert sang Markdown.
