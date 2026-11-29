# Khảo sát tool tương tự & ý tưởng nâng cấp (2026-11-25)

Mục tiêu: xem các repo GitHub cùng mảng làm gì tốt hơn ExcelToMarkdown (x2m), rút ra việc nên làm tiếp.
Số sao / ngày cập nhật lấy bằng `gh api` ngày 2026-11-25.

## 0. Tình trạng thực hiện (cập nhật 2026-11-29)

Từ lúc viết khảo sát, CLI và MCP đã bị gỡ (commit `53d75e3`), nên các mục dựa vào chúng (2, 3, 9) không còn áp dụng. Đã làm trong app:

| Mục | Trạng thái | Ghi chú |
|---|---|---|
| 4. Xuất mô hình thiết kế ra JSON | **Xong** | Nút **Lưu JSON** trong Bản đồ thiết kế |
| 6. 影響調査 lan sang mã nguồn | **Xong** | Nút **Quét mã nguồn**: người dùng chọn thư mục, quét chuỗi thường, có giới hạn cứng |
| 12. Nhận .docx (một phần) | **Xong một phần** | Chỉ ở chế độ So sánh (.docx → Markdown văn bản, tự viết bằng JSZip, không dùng markitdown); chưa nhận .pdf, chưa vào Đọc Markdown / convert |
| 5. So tài liệu với DB thật | **Xong** | Nút **So với DB**, đọc `schema.json` của `tbls out -t json` |
| 8. Ước lượng token (một phần) | **Xong một phần** | Thanh thống kê xem trước có ≈ token; chưa nén mạnh hơn cho sheet số liệu lớn |
| Nhiều dự án | **Thêm** | Nhớ 8 thư mục tài liệu gần nhất; nút **Tạo x2m.json** mẫu |
| UI | **Thêm** | Màu nhấn, cỡ giao diện, chế độ tập trung (Ctrl+\) |

Hoãn, kèm lý do:

- **1. Ghi ngược vào Excel gốc**: giá trị lớn nhất nhưng cần source map ô nguồn ↔ dòng Markdown trong engine và kiểm kỹ để không hỏng file khách. Cần thiết kế riêng (spec + test trên nhiều mẫu Excel thật) trước khi code.
- **7. Lint văn bản tiếng Nhật**: nên đọc kết quả textlint thay vì tự viết luật; cần định dạng đầu vào ổn định.
- **10, 11, 13**: rủi ro cao hoặc phụ thuộc môi trường (merge driver, bản web, chụp ảnh sheet).
- **12. Nhận .pdf** (và .docx ngoài chế độ So sánh): PDF cần công cụ ngoài, không tự viết parser.

## 1. Các tool đã xem

| Tool | Mảng | Điểm đáng học | x2m đã có? |
|---|---|---|---|
| [microsoft/markitdown](https://github.com/microsoft/markitdown) (~198k★) | Mọi file Office → MD cho LLM | Phổ biến nhờ "một lệnh, mọi định dạng" + MCP server. Excel chỉ ra 1 bảng / sheet, ô trống thành `NaN` | x2m vượt xa ở Excel; chưa nhận .docx / .pdf |
| [docling-project/docling](https://github.com/docling-project/docling) (~71k★) | Tài liệu → cấu trúc cho GenAI | Mô hình tài liệu chung (DoclingDocument) xuất ra MD / JSON / HTML từ một nguồn | x2m chỉ xuất MD; chỉ mục nội bộ chưa xuất JSON |
| [harumiWeb/exstruct](https://github.com/harumiWeb/exstruct) (~200★) | Excel 方眼紙 → JSON cho LLM, **AI sửa Excel qua patch** | `exstruct patch --ops ops.json --dry-run` trả diff trước khi ghi; MCP có tool sửa workbook, chụp ảnh sheet; xuất JSON / YAML / TOON để tiết kiệm token | **Chưa**: Markdown → Excel của x2m tạo workbook mới, không ghi vào file gốc |
| [igapyon/miku-xlsx2md](https://github.com/igapyon/xlsx2md) | Excel → MD, chạy trong trình duyệt | Bản HTML một file (không cài), chế độ nhận bảng `balanced` / `border`, xuất ZIP tái lập được (timestamp cố định), Shift_JIS / BOM | Phần lớn có; chưa có bản web không cài |
| [k1LoW/tbls](https://github.com/k1LoW/tbls) (~4.4k★) | Tài liệu DB "CI-friendly" | `tbls lint`, `tbls coverage` (độ phủ comment), `tbls diff` (tài liệu ↔ DB thật), GitHub Action sẵn | Có lint / 完成度 nhưng chưa có ngưỡng fail CI, chưa so với DB thật |
| [textlint-ja/…-technical-writing](https://github.com/textlint-ja/textlint-rule-preset-ja-technical-writing) (~570★) | Lint văn bản kỹ thuật tiếng Nhật | Luật câu dài, 二重否定, ら抜き, 表記ゆれ… có sẵn, cộng đồng duy trì | x2m chỉ có danh sách chữ mơ hồ |
| [xlgit](https://pypi.org/project/xlgit/), [ExcelMerge](https://github.com/skanmera/ExcelMerge), [ExcelCompare](https://github.com/na-ka-na/ExcelCompare) | Diff / merge Excel trong Git | xlgit: **merge 3 chiều theo ô**, chỉ xung đột khi hai bên sửa cùng ô | x2m có textconv + 新旧比較, chưa có merge driver |
| [SpreadsheetLLM](https://arxiv.org/abs/2407.09025) (paper Microsoft) | Nén sheet cho LLM | SheetCompressor: bỏ vùng đồng nhất, chỉ mục ngược giá trị, gộp theo định dạng số (giảm tới ~96% token) | Preset "Cho AI" chỉ lặp ô gộp + tách bảng |

Kết luận: **không tìm thấy tool OSS nào chuyên 基本設計** (banner, 画面ID, 項目定義, CRUD, 質問票, Mock). Đó là lợi thế
riêng của x2m, nên đầu tư tiếp vào luồng làm việc quanh tài liệu thiết kế hơn là đua về số định dạng.

## 2. Ý tưởng nâng cấp (xếp theo giá trị / công sức)

### Nên làm trước (giá trị cao, tận dụng code sẵn)

1. **Ghi ngược vào Excel gốc (round-trip)** — học ExStruct.
   Nỗi đau thật: khách muốn nhận lại *đúng mẫu Excel của họ*, còn hiện tại x2m tạo workbook mới.
   Cách làm: lúc convert, engine đã biết ô nguồn của mỗi dòng → ghi kèm source map (`<tên>.x2m-map.json`: dòng MD / ô bảng → `Sheet!B12`).
   Sửa `.md` xong, lệnh `x2m apply <file.md> --into gốc.xlsx [--dry-run]` chỉ ghi giá trị vào đúng ô, giữ nguyên định dạng,
   dòng thêm vào bảng thì chèn dòng kế thừa style dòng trên. `--dry-run` in bảng 場所 | 旧 | 新 (dùng lại báo cáo 新旧比較).
   Chỗ không map được (đổi cấu trúc) → báo `要確認`, không đoán.
2. **Bổ sung tool MCP còn thiếu**: hiện có 11 tool nhưng chưa có `lint` / 整合性チェック, `qa` (質問票), `completeness`, `migrate`,
   `mock`, dù CLI đã có cả. Chỉ là nối dây. Khi có (1) thì thêm `apply_md_to_excel` (mặc định dry-run) để Claude Code sửa thiết kế
   và trả lại Excel gốc.
3. **CI như tbls**:
   - `x2m lint --format github` in `::error file=…,line=…::` (annotation trên PR), thêm `--format sarif` cho GitHub Code Scanning.
   - `x2m completeness <thư mục> --min 80` → mã thoát 1 khi dưới ngưỡng.
   - `x2m check`: báo lỗi khi `.md` cũ hơn `.xlsx` nguồn (Excel sửa mà quên convert) — dùng làm pre-commit hook.
   - Một file `action.yml` mẫu trong `docs/` (không cần publish Action riêng).
4. **Xuất mô hình thiết kế dạng JSON** (`x2m index <thư mục> --format json`): screens, items, tables, transitions, CRUD
   mà Bản đồ thiết kế đã dựng sẵn trong bộ nhớ. Agent / script khác dùng thẳng, khỏi parse MD (học docling / ExStruct).

### Đáng làm (công sức vừa)

5. **So tài liệu với DB thật mà không cần driver**: đọc `schema.json` do `tbls out -t json` sinh ra, so với テーブル定義 bằng
   chính bộ so sánh của ALTER TABLE → "tài liệu nói VARCHAR(50), DB thật là 100". Không thêm dependency kết nối DB.
6. **影響調査 lan sang mã nguồn**: tham số `--code <thư mục src>` grep `TBL.COL` / 物理名 / 画面ID trong code (bỏ qua
   `node_modules`…) → kết quả gồm cả file code. Biến 影響調査書 thành bản dùng được thật khi sửa CR.
7. **Lint văn bản tiếng Nhật**: tài liệu `.md` đã sẵn sàng cho textlint; chỉ cần tài liệu hóa cấu hình
   `.textlintrc` mẫu + cho 整合性チェック đọc thêm kết quả textlint (JSON) nếu có, thay vì tự viết luật.
8. **Preset AI nén mạnh hơn** cho sheet số liệu lớn (ý từ SpreadsheetLLM): bỏ dòng / cột lặp đồng nhất, gom số theo định dạng,
   báo số token ước tính trước / sau ngay ở phần xem trước.
9. **`x2m watch <thư mục xlsx> -o md/`**: convert lại khi file Excel được lưu (dùng `fs.watch`, không thêm thư viện).

### Để sau / cân nhắc

10. **Git merge driver cho .xlsx** (học xlgit): merge 3 chiều qua MD + (1). Giá trị cao với đội nhiều người sửa cùng Excel nhưng
    phụ thuộc (1) chạy ổn, rủi ro hỏng file khách.
11. **Bản web một file** (học miku-xlsx2md) cho người không được cài phần mềm ở máy khách hàng. Engine phải tách khỏi Node / Electron.
12. **Nhận .docx / .pdf** đầu vào (học markitdown): chỉ đáng nếu dự án có 設計書 dạng Word; nếu làm thì gọi markitdown bên ngoài
    thay vì tự viết parser.
13. **Chụp ảnh sheet cho AI đọc bố cục** (ExStruct capture): cần Excel COM hoặc LibreOffice — nặng, chỉ Windows.

## 3. Đề xuất thứ tự

(2) → (3) → (4) là việc nhỏ, ra kết quả ngay, mở đường cho agent và CI. Song song thiết kế (1) vì đây là khác biệt lớn nhất
so với mọi tool đã xem và là yêu cầu thực tế của dự án SI Nhật. (5), (6) tận dụng code ALTER TABLE / 影響調査 sẵn có.

## Nguồn

- https://github.com/microsoft/markitdown
- https://github.com/docling-project/docling
- https://github.com/harumiWeb/exstruct · https://pypi.org/project/exstruct/
- https://github.com/igapyon/xlsx2md · https://qiita.com/igapyon/items/cfbbc0d6112059b26522
- https://github.com/k1LoW/tbls
- https://github.com/textlint-ja/textlint-rule-preset-ja-technical-writing
- https://pypi.org/project/xlgit/ · https://github.com/skanmera/ExcelMerge · https://github.com/na-ka-na/ExcelCompare
- https://arxiv.org/abs/2407.09025 (SpreadsheetLLM)
- https://www.nutrient.io/blog/excel-to-markdown-for-llms/ (so sánh markitdown với Excel)
- https://dev.classmethod.jp/articles/markditdown-claude-code-excel-reformat/
