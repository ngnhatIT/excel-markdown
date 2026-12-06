# ExcelToMarkdown — Hướng dẫn sử dụng

| | |
|---|---|
| **Sản phẩm** | ExcelToMarkdown (desktop app) |
| **Phiên bản tài liệu** | 2.3.0 + các tính năng ở mục "Chưa phát hành" của CHANGELOG |
| **Nền tảng** | Windows 10/11 x64 (bản cài đặt); Windows / macOS / Linux khi chạy từ mã nguồn |
| **Đối tượng** | BrSE, Comtor, Dev, Tester, PM làm việc với tài liệu thiết kế Excel (基本設計 / 詳細設計) |
| **Ngôn ngữ giao diện** | Tiếng Việt · English · 日本語 |

---

## Mục lục

1. [Giới thiệu](#1-giới-thiệu)
2. [Cài đặt và khởi động](#2-cài-đặt-và-khởi-động)
3. [Làm quen giao diện](#3-làm-quen-giao-diện)
4. [Bắt đầu nhanh trong 5 phút](#4-bắt-đầu-nhanh-trong-5-phút)
5. [Chế độ Excel → Markdown](#5-chế-độ-excel--markdown)
6. [Chế độ Đọc Markdown](#6-chế-độ-đọc-markdown)
7. [Bản đồ thiết kế và phân tích tài liệu](#7-bản-đồ-thiết-kế-và-phân-tích-tài-liệu)
8. [Chế độ So sánh 新旧](#8-chế-độ-so-sánh-新旧)
9. [Trợ lý AI và Dịch nhanh](#9-trợ-lý-ai-và-dịch-nhanh)
10. [Cấu hình dự án `x2m.json`](#10-cấu-hình-dự-án-x2mjson)
11. [Quy trình làm việc mẫu](#11-quy-trình-làm-việc-mẫu)
12. [Phím tắt](#12-phím-tắt)
13. [Bảo mật và quyền riêng tư](#13-bảo-mật-và-quyền-riêng-tư)
14. [Xử lý sự cố](#14-xử-lý-sự-cố)
15. [Câu hỏi thường gặp](#15-câu-hỏi-thường-gặp)
16. [Giới hạn đã biết](#16-giới-hạn-đã-biết)
17. [Phụ lục: Thuật ngữ](#17-phụ-lục-thuật-ngữ)

**Quy ước trong tài liệu**

| Ký hiệu | Ý nghĩa |
|---|---|
| **Chữ đậm** | Tên nút, menu, ô trên giao diện |
| `Ctrl+O` | Phím tắt (macOS: thay `Ctrl` bằng `Cmd` khi chạy từ mã nguồn) |
| `code` | Tên file, lệnh, giá trị gõ vào |
| > **Lưu ý** | Thông tin quan trọng, dễ gây nhầm lẫn |
| > **Mẹo** | Cách làm nhanh hơn, không bắt buộc |

---

## 1. Giới thiệu

### 1.1. ExcelToMarkdown là gì?

ExcelToMarkdown chuyển tài liệu thiết kế Excel sang Markdown (và ngược lại), rồi giúp bạn **đọc, tra cứu, so sánh
và phân tích** bộ tài liệu đó. App hiểu đúng bố cục tài liệu 基本設計 kiểu Nhật (banner, 画面ID / 機能ID, bảng 項番,
ô merge, ghi chú ※, ảnh và shape trong sheet). File Excel thông thường vẫn convert được.

### 1.2. Bạn muốn làm gì?

| Mục tiêu | Chức năng | Xem mục |
|---|---|---|
| Đưa tài liệu Excel vào Git, wiki, hoặc cho AI đọc | Excel → Markdown | [5](#5-chế-độ-excel--markdown) |
| Đọc cả thư mục `.md` như một trang web, tìm nội dung | Đọc Markdown | [6](#6-chế-độ-đọc-markdown) |
| Sửa bảng / cột / màn hình thì ảnh hưởng đến đâu? | 影響調査 | [7.3](#73-影響調査-điều-tra-ảnh-hưởng) |
| Vẽ 画面遷移図, ER, ma trận CRUD cho cả thư mục | Bản đồ thiết kế | [7](#7-bản-đồ-thiết-kế-và-phân-tích-tài-liệu) |
| Phát hiện ID trùng, 遷移 tới màn hình không tồn tại, chữ mơ hồ | 整合性チェック | [7.4](#74-整合性チェック-kiểm-tra-nhất-quán) |
| Sinh khung テスト仕様書, DDL `CREATE TABLE` | 観点表, DDL | [7.7](#77-テスト観点表), [7.8](#78-ddl--json--er-từ-テーブル定義書) |
| Biết bản thiết kế mới đổi gì so với bản cũ, điền 改訂履歴 | So sánh 新旧 | [8](#8-chế-độ-so-sánh-新旧) |
| Hỏi đáp, tóm tắt, sinh test case bằng AI | Trợ lý AI | [9](#9-trợ-lý-ai-và-dịch-nhanh) |
| Cả đội convert ra cùng một kết quả | `x2m.json` | [10](#10-cấu-hình-dự-án-x2mjson) |

### 1.3. Nguyên tắc hoạt động

- **Chạy trên máy**: convert, đọc, so sánh, bản đồ thiết kế đều chạy cục bộ, không gửi file đi đâu.
- **AI chỉ khi bạn yêu cầu**: chỉ khi bạn hỏi trợ lý AI hoặc bấm Dịch, phần nội dung cần thiết mới được gửi tới nhà
  cung cấp AI bạn đã chọn.
- **Không gọi mạng ngầm**: app không tự kiểm tra hay tải bản cập nhật.
- **Không đụng file gốc**: app chỉ đọc file Excel / Markdown nguồn; kết quả ghi ra thư mục bạn chọn.

---

## 2. Cài đặt và khởi động

### 2.1. Yêu cầu hệ thống

| Thành phần | Yêu cầu |
|---|---|
| Hệ điều hành | Windows 10/11 64-bit (bản cài đặt) |
| Quyền | Không cần quyền admin (cài cho riêng tài khoản) |
| Chạy từ mã nguồn | Node.js 20 trở lên, Windows / macOS / Linux |
| Trợ lý AI (tùy chọn) | Kết nối Internet + API key của Gemini, Claude hoặc OpenAI |

### 2.2. Cài đặt trên Windows

1. Tải `ExcelToMarkdown-Setup-x.y.z.exe` ở trang
   [Releases](https://github.com/ngnhatIT/excel-markdown/releases).
2. (Khuyến nghị) Đối chiếu mã băm với file `SHA256SUMS.txt` đi kèm:

   ```bat
   certutil -hashfile ExcelToMarkdown-Setup-x.y.z.exe SHA256
   ```

3. Chạy file cài đặt. Trình cài đặt hiện theo ngôn ngữ Windows (Việt / Anh / Nhật). Thư mục mặc định:
   `%LOCALAPPDATA%\Programs\ExcelToMarkdown` (đổi được).
4. Lần đầu chạy, Windows SmartScreen có thể cảnh báo vì app chưa ký số: chọn **More info → Run anyway**.

Sau khi cài:

- Chuột phải file `.xlsx` / `.xlsm` / `.xls` / `.md` → **Open with → ExcelToMarkdown**. App **không** giành quyền mở
  mặc định: nhấp đúp file Excel vẫn mở bằng Excel.

### 2.3. Chạy từ mã nguồn

```bash
npm install
npm run dev
```

### 2.4. Cập nhật và gỡ cài đặt

- **Cập nhật**: menu **Trợ giúp → Kiểm tra cập nhật…** (chỉ gọi mạng khi bạn bấm). Có bản mới thì tải installer mới
  và cài đè; cài đặt và API key được giữ.
- **Gỡ cài đặt**: Windows Settings → Apps → ExcelToMarkdown → Uninstall. Mục "Open with" được xóa sạch.

---

## 3. Làm quen giao diện

Tùy chỉnh: nút răng cưa ở đáy thanh trái chọn **màu nhấn** (5 màu) và **cỡ giao diện** (90–125%); đổi nền sáng / tối bằng nút mặt trăng ngay dưới.
Chế độ Đọc Markdown nhớ 8 thư mục mở gần nhất, đổi nhanh bằng ô chọn cạnh tên chế độ (hiện khi có từ 2 thư mục). Thanh thống kê xem trước ghi cả số token ước lượng.
Bản đồ thiết kế có nút **So với DB** (chọn `schema.json` từ `tbls out -t json`, báo bảng / cột / kiểu / NULL lệch giữa tài liệu và DB thật) nút **Quét mã nguồn** ở tab 影響調査 (chọn thư mục code, liệt kê dòng code nhắc tới bảng / cột / 画面ID đang phân tích) và nút **Lưu JSON** xuất toàn bộ mô hình (màn hình, 遷移, bảng, tham chiếu, vấn đề) cho script / công cụ khác.

```
┌──────┬──────────────────────────────────────────────────────────────────────┐
│ Logo │ Tên chế độ đang dùng                    VI EN 日本語  [Nút chính]      │
│      ├──────────────┬───────────────────────────────────┬───────────────────┤
│ Excel│ Cột trái     │ Khung giữa (nền lưới 方眼紙)       │ Cột phải          │
│ → MD │ danh sách    │ tài liệu hiện như một tờ giấy      │ Tùy chọn, hoặc    │
│ MD → │ file, sheet, │ xem trước / mã Markdown / so sánh  │ tab Trợ lý AI |   │
│ Excel│ cây thư mục  │                                    │ Dịch (thu gọn ›)  │
│ Đọc  ├──────────────┴───────────────────────────────────┴───────────────────┤
│ So   │ Thanh dưới: thư mục xuất · nút Convert / Tạo file Excel · tiến độ     │
│ sánh │                                                                       │
│ ☀/☾  │                                                                       │
└──────┴──────────────────────────────────────────────────────────────────────┘
```

| Vùng | Chức năng |
|---|---|
| **Thanh chế độ (trái)** | Đổi giữa 4 chế độ (app nhớ chế độ dùng lần cuối); nút sáng / tối ở đáy |
| **Thanh trên** | Tên chế độ đang dùng, đổi ngôn ngữ giao diện, nút chính (Thêm file / Mở thư mục) |
| **Cột trái** | File đã thêm, danh sách sheet, cây thư mục `.md`, danh sách mục có thay đổi |
| **Khung giữa** | Xem trước bản render / mã Markdown / song song; nội dung tài liệu; bảng so sánh |
| **Cột phải** | Tùy chọn convert (Excel → MD), tên file Excel (MD → Excel), tab Trợ lý AI / Dịch (Đọc Markdown). Cửa sổ hẹp hơn 1200px thì tự thu thành dải hẹp, bấm dải để mở |
| **Thanh dưới** | Chọn thư mục xuất, nút chạy, thanh tiến độ, nút Hủy, nút mở thư mục kết quả |

**Menu Trợ giúp**

| Mục | Tác dụng |
|---|---|
| **Giới thiệu** | Phiên bản app, Electron, Chrome, Node |
| **Kiểm tra cập nhật…** | Hỏi trang Releases, chỉ khi bạn bấm |
| **Mở thư mục log** | Mở thư mục chứa `error.log` |
| **Copy thông tin chẩn đoán** | Phiên bản, hệ điều hành, 50 dòng log cuối (API key đã che) để gửi khi báo lỗi |
| **Đặt lại cài đặt…** | Xóa mọi cài đặt (thư mục, tùy chọn, ngôn ngữ, theme…), **giữ API key** |

---

## 4. Bắt đầu nhanh trong 5 phút

**Mục tiêu**: convert một file thiết kế Excel sang Markdown, rồi đọc và tra cứu nó.

1. Mở app, chọn chế độ **Excel → Markdown** ở thanh trên.
2. Kéo thả file `.xlsx` vào cửa sổ (hoặc `Ctrl+O`).
3. Ở cột trái, tick các sheet cần convert (sheet ẩn mặc định không tick).
4. Ở cột phải, chọn preset **Cho người đọc** (mặc định).
5. Ở thanh dưới, chọn **thư mục xuất**, bấm **Convert** (`Ctrl+Enter`).
6. Khi xong, bấm nút mở thư mục kết quả để xem các file `.md`.
7. Chuyển sang chế độ **Đọc Markdown** → **Mở thư mục** → chọn thư mục xuất ở bước 5.
8. Gõ vào ô lọc để tìm file, bấm **Nội dung** để tìm trong nội dung, hoặc `Ctrl+K` để nhảy tới heading.
9. Bấm nút **bản đồ** ở đầu cây file để xem 画面遷移図, ER, CRUD và chạy 影響調査.

> **Mẹo**: nếu file `.md` sẽ đưa cho AI (NotebookLM, Claude Projects, RAG nội bộ…), chọn preset **AI / RAG** ở bước 4.

---

## 5. Chế độ Excel → Markdown

### 5.1. Các bước

1. **Thêm file**: kéo thả `.xlsx` / `.xlsm` / `.xls` vào cửa sổ, hoặc `Ctrl+O`. Thêm nhiều file cùng lúc được.
2. **Chọn sheet**: tick sheet cần convert. Sheet ẩn có nhãn "ẩn" và mặc định không tick. App nhớ lựa chọn sheet của
   từng file. Dùng `↑` / `↓` để chuyển sheet đang xem.
3. **Xem trước**: khung giữa hiện bản đã render, mã Markdown, hoặc cả hai song song. `Ctrl+=` / `Ctrl+-` / `Ctrl+0` đổi
   cỡ chữ.
4. **Chọn tùy chọn** ở cột phải (xem 5.2, 5.3).
5. **Chọn thư mục xuất** ở thanh dưới, bấm **Convert** (`Ctrl+Enter`). Thanh tiến độ hiện từng file; bấm **Hủy** để
   dừng. Cuối cùng app báo kết quả từng file và có nút mở thư mục kết quả.

### 5.2. Preset (cấu hình nhanh)

Hai nút ở đầu cột Tùy chọn, chọn theo **ai sẽ đọc** file `.md`. Dòng ngay dưới nút mô tả preset đang chọn (hoặc báo
"Tùy chỉnh" khi bạn đã chỉnh tùy chọn khác cả hai).

| Preset | Dùng khi | Thay đổi so với mặc định |
|---|---|---|
| **Cho người đọc** | Đọc, review, Git, wiki (mặc định) | Giữ đúng cấu trúc 基本設計 |
| **Cho AI / RAG** | File đưa cho AI / hệ thống RAG | Thêm YAML front-matter, tách bảng dài mỗi 50 dòng có lặp header, dựng khối 2 cột thành bảng; ô gộp lặp giá trị |

**Preset Cho AI / RAG để làm gì?** Công cụ AI đọc tài liệu (NotebookLM, Claude Projects, ChatGPT, Dify, RAG nội bộ)
thường cắt file thành nhiều đoạn nhỏ rồi chỉ đưa vài đoạn liên quan cho AI. Preset này giúp từng đoạn vẫn tự đủ nghĩa:

- **Khối YAML đầu file** (file nguồn, sheet, 画面ID, 画面名…): đoạn nào cũng biết mình thuộc màn hình / tài liệu nào,
  công cụ lọc được theo 画面ID và AI trích dẫn đúng nguồn.
- **Tách bảng dài mỗi 50 dòng, lặp lại header**: đoạn bị cắt giữa bảng vẫn có tên cột, AI không đọc nhầm cột.
- **Ô gộp lặp giá trị xuống mọi dòng**: mỗi dòng bảng tự đủ thông tin, không phụ thuộc dòng phía trên.
- **Khối 2 cột thành bảng**: cặp nhãn – giá trị không bị tách rời.

Không đưa file cho AI thì dùng **Cho người đọc**: file gọn hơn, không có khối YAML. Cần ô gộp dọc để trống hoặc căn thẳng
cột trong mã nguồn thì chỉnh riêng ở mục 5.3.

Nút **Mặc định** đưa mọi tùy chọn về ban đầu.

### 5.3. Bảng tùy chọn đầy đủ

| Nhóm | Tùy chọn | Ý nghĩa |
|---|---|---|
| Chế độ xuất | Mỗi sheet một file | Tạo `TênFile__TênSheet.md` cho từng sheet |
| | Gộp workbook | Tạo một `TênFile.md` cho cả workbook |
| Bố cục Bảng & Sheet | Bỏ qua sheet `DEL_` | Không convert sheet có tên bắt đầu bằng `DEL_` |
| | Bỏ qua sheet rỗng | Không tạo file cho sheet không có nội dung |
| | Thêm tiêu đề tên sheet | Chèn heading tên sheet đầu nội dung |
| | Nhận diện bảng 2 cột | Biến khối 2 cột (nhãn – giá trị) thành bảng |
| | Căn thẳng cột | Căn cột bảng trong mã Markdown cho dễ đọc |
| | Escape ký tự Markdown/HTML (mặc định bật) | `<null>`, `*必須*` hiện nguyên văn |
| Ô gộp dọc | Lặp giá trị / Để trống / `↑` | Cách ghi ô bị merge theo chiều dọc |
| Ô nhiều dòng | `<br>` / gộp một dòng | Cách ghi ô có xuống dòng |
| Nâng cao | Hiện công thức | Ghi `` `=SUM(..)` `` cạnh giá trị |
| | Front-matter YAML | Thêm file nguồn, sheet, 画面ID… ở đầu file |
| | Chỉ convert vùng ô | Ví dụ `A1:F40` |
| | Tách bảng mỗi N dòng | Lặp header sau mỗi N dòng |

> **Lưu ý**: nếu thư mục xuất (hoặc thư mục cha) có `x2m.json` với mục `convert`, các tùy chọn tương ứng bị **khóa**
> ở cột phải để cả đội ra cùng kết quả. Xem [mục 10](#10-cấu-hình-dự-án-x2mjson).

### 5.4. App hiểu file Excel thế nào

| Trong Excel | Trong Markdown |
|---|---|
| Dòng `基本設計` + tên tài liệu | Quote; khối 版数 / 作成日 / 作成者 thành bảng nhỏ |
| Meta `機能ID`, `画面ID`, `テーブルID`, `画面遷移`… | `- **label**: value`; dòng nối tiếp thành bullet con |
| Section `【...】`, `■処理順序1` | Heading `###` |
| Ghi chú `※...` | Quote |
| Bảng có header `No`, `№`, `項番`… | Bảng Markdown; hỗ trợ header 2 tầng, bỏ cột trống |
| Ô merge dọc / ngang | Theo tùy chọn "Ô gộp dọc"; merge ngang giữ ở ô gốc |
| Công thức | Giá trị Excel đã tính (kể cả tham chiếu liên sheet) |
| Ảnh (chỉ `.xlsx`) | Ghi ra thư mục `<tên>_images/`, chèn đúng vị trí |
| Shape / text box | `- 〔図形 B10〕...` |
| Mũi tên nối hai shape | `- 〔矢印〕A → B` |
| Comment ô | `- 〔コメント B56〕...` |
| Danh sách thả xuống (入力規則) | `- 〔入力規則 C2:C50〕入力 / 選択` |
| Chữ gạch ngang (見え消し) | `~~…~~` |
| Link sang sheet khác | Link tới mục / file `.md` của sheet đó |
| Biểu đồ | `**〔グラフ B3:H18〕縦棒グラフ「tiêu đề」**` + bảng số liệu |

File không phải 基本設計 vẫn convert bình thường: lớp chung (bảng, đoạn văn) luôn chạy; lớp riêng (banner, meta tiếng
Nhật) chỉ bật khi gặp đúng mẫu.

---

## 6. Chế độ Đọc Markdown

Xem file `.md` như trang web: heading, bảng, code, ảnh, link, sơ đồ Mermaid. Chỉ đọc, không sửa file.

### 6.1. Mở tài liệu

| Cách | Thao tác |
|---|---|
| Mở thư mục | Nút **Mở thư mục** ở thanh trên, `Ctrl+O`, hoặc kéo thả thư mục vào cửa sổ |
| Mở file lẻ | Nút mở file, hoặc chuột phải file `.md` → Open with → ExcelToMarkdown |
| Dán Markdown | Dán nội dung từ clipboard để xem nhanh |

Khi mở thư mục, cột trái hiện cây mọi file `.md` / `.markdown` trong thư mục và thư mục con:

- **Có quét** thư mục bắt đầu bằng dấu chấm do người dùng tạo, ví dụ `.review`, `.docs`, `.spec`.
- **Bỏ qua** thư mục thư viện và công cụ: `node_modules`, `bower_components`, `.git`, `.svn`, `.hg`, `.vscode`, `.idea`,
  `.vs`, `.venv`, `.tox`, `.cache`, `.next`, `.nuxt`, `.yarn`, `.pnpm-store`, `.npm`, `.gradle`, `.terraform`, thùng
  rác hệ thống.
- Tối đa 5 000 file; quá giới hạn thì app báo danh sách bị cắt. File lớn hơn 20 MB không mở.

### 6.2. Tìm kiếm và điều hướng

| Chức năng | Cách dùng |
|---|---|
| Lọc theo tên file | Gõ vào ô lọc đầu cây file |
| Mới sửa / Sắp xếp | Mục **Mới sửa**; sắp xếp theo Tên hoặc Ngày sửa |
| Tìm trong nội dung | Bấm **Nội dung** cạnh ô lọc rồi gõ từ khóa. Nhiều từ cách nhau bằng khoảng trắng = dòng phải chứa đủ các từ. Không phân biệt hoa thường, không phân biệt hiragana / katakana (`てーぶる` tìm ra `テーブル`). Bấm một kết quả để mở file, cuộn tới dòng và tô sáng |
| Nhảy nhanh | `Ctrl+K`, gõ vài chữ để tới file hoặc heading |
| Chuyển file | `↑` / `↓` |
| Lùi / Tiến | Nút ← →, `Alt+←` / `Alt+→`, hoặc nút lùi/tiến của chuột |
| Link | `#mục` và `file.md#mục` cuộn đúng tới mục; link web mở trình duyệt |

File đang xem bị sửa bên ngoài (convert lại, sửa bằng editor) thì khi quay lại cửa sổ app sẽ tự tải lại và giữ vị trí cuộn.

### 6.3. Xuất và in

Các thao tác dưới đây nằm trong menu **Xuất ▾** trên thanh xem (cùng **Copy** Markdown của file đang xem).

- **Xuất HTML**: một trang HTML đứng riêng (mục lục, tìm mục, lọc bảng, sáng / tối, in) để gửi người không cài app.
- **In / PDF**: in phần nội dung tài liệu.

> **Lưu ý**: ảnh đường dẫn tương đối hiện được; ảnh từ Internet không tải (vì lý do bảo mật).

---

## 7. Bản đồ thiết kế và phân tích tài liệu

Mở bằng nút **bản đồ** ở đầu cây file trong chế độ Đọc Markdown. Phân tích **toàn bộ thư mục đang mở**, chạy cục bộ,
**không dùng AI**.

### 7.0. Tài liệu cần viết thế nào để bản đồ hiện ra

Bản đồ chỉ hiện được những gì nó tìm thấy trong các file `.md`. Tab **Hướng dẫn** (tab cuối của bản đồ) cho
biết thư mục đang mở đã có / còn thiếu từng thứ dưới đây, file nào không nhận ra gì, và có **tài liệu mẫu** để copy
hoặc lưu vào thư mục rồi bấm Quét lại. Thư mục chưa có gì thì màn trống có nút dẫn thẳng tới tab này.

| Bản đồ cần | Viết thế nào | Dùng cho |
|---|---|---|
| **Màn hình** | Mỗi màn hình là một phần bắt đầu bằng `##` (hoặc ngăn bằng `---`) có dòng `- **画面ID**: SCR010`; thêm `- **画面名**: 顧客検索画面` để sơ đồ hiện tên | 画面遷移図, hàng CRUD, 影響調査 theo màn hình, 観点表 |
| **Chuyển màn hình** | `- **画面遷移**: メニュー → 顧客検索 → 顧客詳細` (→, ->, ⇒; ↔ hai chiều), hoặc dòng `〔矢印〕A → B（thao tác）` sinh ra từ mũi tên shape trong Excel | 画面遷移図, màn hình liên quan, cảnh báo 遷移 treo |
| **Định nghĩa bảng** | Bảng Markdown có cột `物理名` và `型` (thêm `論理名`, `桁数`, `PK`, `NOT NULL`); tên bảng lấy từ `- **テーブルID**: …` hoặc heading ngay trên | ER, DDL, cột CRUD, 影響調査 theo bảng / cột, so 桁数 |
| **Màn hình nhắc tới bảng / cột** | Trong phần của màn hình: tên bảng, `TBL.COL`, hoặc `論理名` đứng nguyên một ô của bảng 項目定義; động từ cùng dòng (登録 / 表示 / 更新 / 削除) cho C / R / U / D | CRUD図, 影響調査 |
| **用語集** (không bắt buộc) | `用語集.md` ở gốc thư mục, bảng `| 日本語 | Tiếng Việt | English | 備考 |` | Dịch và Trợ lý AI dùng đúng thuật ngữ |

Tài liệu Excel không phải viết tay: convert bằng chế độ Excel → Markdown, các ô 画面ID / 画面遷移 / テーブルID, bảng
物理名 + 型 và mũi tên shape được chuyển đúng các dạng trên.

### 7.1. 画面遷移図

Sơ đồ chuyển màn hình tự dựng từ meta `画面ID` / `画面遷移` và các mũi tên `〔矢印〕`.

- Bấm một màn hình để mở đúng chỗ định nghĩa nó.
- Ô rẽ nhánh (ví dụ `権限あり？`) vẽ hình thoi.
- Màn hình được nhắc tới nhưng chưa định nghĩa có viền đứt.

### 7.2. ER

Sơ đồ quan hệ của mọi テーブル定義 trong thư mục. Khóa ngoại được suy ra từ tên cột.

### 7.3. 影響調査 (điều tra ảnh hưởng)

Gõ một trong các dạng:

| Truy vấn | Ví dụ | Kết quả |
|---|---|---|
| Tên bảng | `M_CUSTOMER` | Tài liệu / màn hình tham chiếu tới bảng |
| Bảng.Cột | `M_CUSTOMER.CUSTOMER_CD` | Nơi dùng cột đó |
| 画面ID | `SCR001` | Tài liệu tham chiếu + màn hình liên quan qua 遷移 |

Bấm kết quả để mở file và tô sáng chỗ tham chiếu.

**Xuất báo cáo 影響調査書**: cạnh dòng tóm tắt có ba nút:

| Nút | Kết quả |
|---|---|
| **Copy Markdown** | Báo cáo gồm tiêu đề, danh sách màn hình bị ảnh hưởng / liên quan, bảng `File | Dòng | Lý do | Nội dung` |
| **Copy TSV** | Bảng chi tiết để dán thẳng vào Excel |
| **Lưu .md** | Lưu báo cáo thành file |

### 7.4. 整合性チェック (kiểm tra nhất quán)

| Loại | Phát hiện |
|---|---|
| Lỗi | 画面ID / bảng bị định nghĩa trùng; `TBL.COL` không có cột đó |
| Cảnh báo | 遷移 tới màn hình chưa định nghĩa; cách viết mơ hồ: など / 適宜 / 原則 / TBD / 要確認 / 未定…; cột cùng tên nhưng khác kiểu / độ dài giữa các bảng; hạng mục nhập trên màn hình dài hơn cột DB |

**Hạng mục màn hình dài hơn cột DB**: với mỗi hạng mục nhập trong bảng 【項目定義】 (bỏ qua hạng mục 表示 / 出力 / ボタン),
app tìm cột có cùng 論理名 trong テーブル定義. Nếu 桁数 trên màn hình **lớn hơn** độ dài của cột kiểu chữ (CHAR, VARCHAR,
NVARCHAR2, 文字列…) thì cảnh báo, ví dụ `A001 顧客名 桁数 50 > TBL_X.CUST_NAME VARCHAR(40)`: người dùng nhập đủ 50 ký tự
thì lưu sẽ lỗi hoặc bị cắt. Màn hình ngắn hơn DB là bình thường nên không báo. Tên logic có ở nhiều bảng thì chỉ báo khi
dài hơn mọi cột đó. Cột số / ngày không so.

**Xuất danh sách**: **Copy Markdown**, **Copy TSV**, **Lưu .md** ở đầu danh sách (bảng `Mức | Nội dung | File | Dòng`),
tiện làm 質問票 hoặc checklist review.

> **Mẹo**: thêm từ mơ hồ riêng của dự án vào `rules.ambiguousWords` trong `x2m.json`.

### 7.5. CRUD図

Ma trận 画面 × テーブル. Thao tác của mỗi dòng nhắc tới bảng được xác định theo thứ tự:

1. Động từ trên chính dòng đó (登録 / 表示 / 更新 / 削除…, cả tiếng Việt / Anh) → **chữ hoa** `C R U D`.
2. Không có thì động từ trong heading của mục (vd 【削除処理】) → **chữ hoa**.
3. Không có nữa thì suy từ **tên màn hình** → **chữ thường** `c r u d`. Ví dụ bảng 【項目定義】 của `顧客検索画面` chỉ ghi
   `入力` → `r`; của `顧客登録画面` → `c`; `顧客登録・更新画面` → `cu`.
4. Vẫn không xác định được → `?` (app không đoán bừa).

Một ô gộp mọi dòng: chữ hoa (có bằng chứng) thắng chữ thường. Ví dụ `cR` = R có bằng chứng, C chỉ là suy luận.

- Chữ thường nên được xác nhận lại với người viết thiết kế trước khi dùng làm căn cứ.
- Bấm một ô để xem bằng chứng `file:dòng`.
- **Copy TSV** (dán Excel) hoặc **Copy Markdown**.

### 7.5b. 質問票 (câu hỏi gửi khách)

Tab **質問票** của Bản đồ thiết kế biến mọi chỗ thiết kế chưa rõ mà app phát hiện thành câu hỏi lịch sự, theo văn phong
質問票, mỗi câu kèm màn hình và vị trí `file:dòng` (bấm để mở đúng chỗ).

| Nguồn | Câu hỏi |
|---|---|
| 遷移 tới màn hình chưa định nghĩa | Xin mã màn hình và tài liệu của màn hình đích |
| Chữ mơ hồ (など / TBD / 要確認 / 原則…) | Trích nguyên câu, hỏi điều kiện / giá trị / phạm vi cụ thể |
| 桁数 màn hình > cột DB | Theo độ dài màn hình hay DB |
| Cột cùng tên khác kiểu / 桁数 | Có phải cùng hạng mục, kiểu / độ dài đúng |
| Ô CRUD `?` | Màn hình thực hiện thao tác nào với bảng |
| Màn hình không có 項目定義 | Xin danh sách hạng mục |
| 画面ID / bảng trùng, `TBL.COL` không có cột | Xếp loại **記載不備** (lỗi tài liệu, thường tự sửa) |

- Chọn ngôn ngữ câu hỏi **日本語 / VI / EN** (mặc định theo ngôn ngữ tài liệu).
- **Chỉ câu hỏi đặc tả** bỏ các dòng 記載不備 trước khi gửi.
- **Copy TSV** rồi dán vào mẫu 質問票 của dự án: cột 回答 / 回答者 / 回答日 để trống cho khách.

### 7.5c. Hoàn thiện (完成度)

Tab **Hoàn thiện** trả lời câu "thiết kế xong bao nhiêu, màn hình nào còn thiếu gì" mà không phải mở từng file.

- Con số **% hoàn thiện** của cả thư mục, cùng số màn hình / bảng đạt đủ mọi tiêu chí.
- Bảng màn hình (yếu nhất ở đầu): có 項目定義 · có 遷移 · có dùng bảng · CRUD đã rõ · không còn chữ mơ hồ · không còn vấn đề
  整合性. `✓` đạt, `✗` chưa đạt (kèm số chỗ), `–` không áp dụng (vd màn hình không dùng bảng thì không xét CRUD).
- Bảng định nghĩa: có khóa chính · mọi cột có 型 · có màn hình dùng.
- Bấm tên màn hình / bảng để mở đúng chỗ; **Copy TSV / Markdown / Lưu .md** để báo cáo tiến độ.

Điểm chỉ dựa trên những gì app đọc được, không đánh giá chất lượng nghiệp vụ: 100% nghĩa là "không còn chỗ thiếu mà app phát
hiện được", không phải "thiết kế đúng".

### 7.6. 用語集 (thuật ngữ dự án)

Đặt file `用語集.md` ở gốc thư mục, có bảng:

```markdown
| 日本語 | Tiếng Việt | English | 備考 |
|---|---|---|---|
| 顧客 | Khách hàng | Customer | |
```

Dịch nhanh và Trợ lý AI sẽ dùng đúng thuật ngữ này. Nút **Copy gợi ý 用語集** tạo sẵn bảng từ tên bảng / cột / màn
hình trong thư mục để bạn chỉnh.

### 7.7. テスト観点表

Nút **観点表** xuất hiện khi tài liệu có bảng 【項目定義】 trong mục có 画面ID. App sinh khung テスト仕様書 tại chỗ,
không dùng AI:

- 必須, biên 桁数 (n / n+1 ký tự), 形式 (数値 / 日付 / 半角英数), 初期値, lựa chọn, nút, 画面遷移.
- Mỗi dòng có 参照元 `file:dòng`.
- Nội dung bằng tiếng Nhật / Việt / Anh.
- **Copy TSV** để dán Excel hoặc **Lưu `.md`**.

> **Lưu ý**: đây là **khung** quan điểm kiểm thử. Người kiểm thử vẫn cần bổ sung case nghiệp vụ.

### 7.7b. Mock màn hình (画面モック)

Tài liệu không ghi 画面ID vẫn dùng được Mock và テスト観点表: phần (`#` / `##`) có bảng 項目定義 thì heading của phần là tên màn
hình. Tên cột khác mẫu thì khai trong `x2m.json` (`rules.itemColumns`, [mục 10](#10-cấu-hình-dự-án-x2mjson)).

Biến tài liệu thiết kế thành các màn hình bấm được để demo với khách, không cần viết code, không dùng AI.

- **Một tài liệu**: nút **Mock** trên thanh xem (hiện khi tài liệu có bảng 【項目定義】 trong phần có 画面ID).
- **Cả thư mục**: nút **Mock** ở thanh trên của Bản đồ thiết kế; link 画面遷移 giữa các file bấm được.

Mỗi 画面ID thành một form:

| Trong 【項目定義】 | Trên mock |
|---|---|
| 区分 入力, 型 文字列 / 数値 / 日付 / 日時 | Ô nhập đúng loại; độ dài ô theo 桁数, `maxlength` = 桁数 |
| 桁数 ≥ 200 hoặc 型 テキストエリア | Ô nhiều dòng |
| 区分 / 型 プルダウン, 選択, ラジオ, チェックボックス | Danh sách thả xuống / nút chọn; lựa chọn lấy từ dòng 〔入力規則〕 của màn hình |
| 区分 表示 / 出力 | Ô chỉ đọc, hiện 初期値 |
| 区分 ボタン | Nút; nút có nhãn trùng thao tác 画面遷移 thì bấm được sang màn hình đó |
| 必須 (cột 必須, hoặc chữ 必須 ở 備考) | Nhãn đỏ 必須 |
| 画面遷移 / 〔矢印〕 | Hàng nút 遷移 cuối màn hình; màn hình chưa định nghĩa thì mờ |

**Tài liệu viết bằng tiếng Việt** cũng mock được: dùng nhãn `Mã màn hình` / `Tên màn hình` / `Chuyển màn hình` (hoặc `Screen
ID` / `Screen name` / `Screen transition`) và bảng hạng mục có cột tiếng Việt. Chữ trên mock (Bắt buộc, Chuyển tới…) theo
ngôn ngữ của tài liệu.

```markdown
## Thanh toán

- **Mã màn hình**: CHECKOUT
- **Tên màn hình**: Thanh toán
- **Chuyển màn hình**: Thanh toán → Đặt hàng thành công（Đặt hàng ngay）

| Hạng mục | Loại | Kiểu | Độ dài | Bắt buộc | Ghi chú |
|---|---|---|---|---|---|
| Họ và tên | Nhập | Chuỗi | 50 | ○ | |
| Tỉnh/TP | Chọn | Danh sách | | ○ | Hà Nội / TP.HCM / Đà Nẵng |
| Phương thức thanh toán | Nút chọn | | | ○ | COD / VietQR / MoMo |
| Đặt hàng ngay | Nút | | | | |
```

| Từ khóa (cột Loại / Kiểu) | Thành |
|---|---|
| Chọn, Danh sách, Thả xuống | Danh sách thả xuống |
| Nút chọn, Radio | Nhóm nút chọn |
| Hộp kiểm, Ô đánh dấu | Ô đánh dấu |
| Nhiều dòng, Văn bản dài | Ô nhiều dòng |
| Ngày / Ngày giờ, Thời gian | Ô chọn ngày / ngày giờ |
| Số, Số nguyên, Số tiền | Ô số |
| Hiển thị | Ô chỉ đọc |
| Nút | Nút bấm |
| Tên hạng mục có "điện thoại", "mật khẩu", "email" | Ô điện thoại / mật khẩu / email |

Lựa chọn của danh sách / nút chọn viết thẳng ở cột **Ghi chú**, ngăn bằng ` / `.

**Lưu HTML** tạo một file HTML đứng riêng (không JavaScript, không tải gì từ mạng): mở bằng trình duyệt bất kỳ, danh sách màn
hình bên trái. Mock chỉ là giao diện: không kiểm tra nhập, không xử lý.

### 7.8. DDL / JSON / ER từ テーブル定義書

Bảng có cột `物理名` + `型` có thêm nút **DDL** trên thanh mục lục:

1. Chọn dialect: Generic / PostgreSQL / MySQL / Oracle / SQL Server.
2. Copy `CREATE TABLE` (kèm PK, NOT NULL, DEFAULT, comment theo tên logic), hoặc JSON, hoặc ER Mermaid.

Nút **ER** trên thanh xem vẽ sơ đồ quan hệ của riêng file đang xem.

---

## 8. Chế độ So sánh 新旧

Dùng khi khách gửi bản thiết kế mới và bạn cần biết chính xác đã đổi gì.

### 8.1. Các bước

1. Bật chế độ **So sánh**.
2. Chọn **bản cũ (旧)** và **bản mới (新)**: kéo thả 2 file (file thả trước là bản cũ), hoặc nút **Chọn file…** ở từng
   ô. Chấp nhận `.xlsx` / `.xlsm` / `.xls` / `.docx` / `.md`; so Excel với Markdown cũng được. File Word được đọc thành
   Markdown văn bản (tiêu đề, danh sách, đoạn văn, bảng; không đọc ảnh, ghi chú cuối trang, thay đổi theo dõi).
3. Đọc kết quả ở bảng hai cột:

   | Màu | Ý nghĩa |
   |---|---|
   | Xanh | Dòng thêm |
   | Đỏ | Dòng xóa |
   | Tô chữ | Dòng sửa, tô đúng phần chữ đổi (chữ Nhật so theo từng ký tự) |

4. Điều hướng: `F7` / `Shift+F7` hoặc ↑ ↓ để nhảy giữa các thay đổi; cột trái liệt kê các mục 【…】 / sheet có thay
   đổi. **Chỉ thay đổi** ẩn phần giống nhau (bấm dòng `⋯` để hiện lại).
5. Nút **⇄** đổi chỗ cũ / mới, **⟳** đọc lại hai file sau khi sửa.

### 8.2. Xuất báo cáo và 改訂履歴

- **Xuất báo cáo** (`.md`) hoặc **Copy báo cáo**: bảng `場所 | 項目 | 旧 | 新` để dán vào review.
- **改訂履歴**: app tự sinh mỗi mục thay đổi một dòng, ví dụ 「行追加 1件（C09）、行変更 1件（C02: 項目名）」. Điền 版数 /
  改訂者, chọn ngôn ngữ, bấm **Copy cho Excel (TSV)** rồi dán vào ô 版数 đầu tiên của bảng 改訂履歴 trong Excel.

### 8.3. ALTER TABLE từ hai bản thiết kế

Khi bản cũ và bản mới có テーブル定義 (bảng có cột 物理名 + 型), thanh so sánh có nút **ALTER TABLE**. Hộp thoại sinh câu
lệnh đưa CSDL từ bản cũ sang bản mới; chọn hệ CSDL (Generic / PostgreSQL / MySQL / Oracle / SQL Server), bấm **Copy SQL**.

| Thay đổi trong thiết kế | Câu lệnh sinh ra |
|---|---|
| Bảng chỉ có ở bản mới | `CREATE TABLE` đầy đủ |
| Bảng chỉ có ở bản cũ | `DROP TABLE` kèm `-- 要確認` (mất dữ liệu) |
| Thêm cột | `ADD COLUMN` (Oracle `ADD (...)`); NOT NULL không có 既定値 thì nhắc dữ liệu cũ |
| Bỏ cột | `DROP COLUMN` kèm `-- 要確認` |
| Đổi kiểu / 桁数, NULL ↔ NOT NULL, 既定値 | PostgreSQL `ALTER COLUMN … TYPE / SET NOT NULL / SET DEFAULT`, MySQL `MODIFY COLUMN` (đủ định nghĩa), Oracle `MODIFY (...)`, SQL Server `ALTER COLUMN` |
| Cột mới cùng 論理名 với cột bị bỏ | `-- 要確認`: có thể là đổi tên, nên dùng `RENAME COLUMN` |
| Đổi khóa chính, 既定値 trên SQL Server | Chỉ ghi `-- 要確認` (cần tên constraint, không đoán) |

Bảng và cột khớp theo **物理名** (không phân biệt hoa thường). Luôn đọc các dòng `-- 要確認` trước khi chạy trên CSDL thật.

### 8.4. Cách app so sánh

So theo cấu trúc: sheet → mục → dòng bảng. Dòng bảng được khớp theo **cột khóa** (`ID`, `項目ID`, `物理名`, `項目名`…),
nên chèn một dòng giữa bảng (kể cả khi cột No bị đánh số lại) chỉ báo đúng **một dòng thêm**. Thêm cột khóa riêng của
dự án bằng `rules.diffKeyColumns` trong `x2m.json`.

---

## 9. Trợ lý AI và Dịch nhanh

### 9.1. Thiết lập lần đầu

1. Ở chế độ Đọc Markdown, bấm nút **🔑** ở đầu cột trợ lý.
2. Chọn nhà cung cấp, dán API key:

   | Nhà cung cấp | Lấy key ở | Dạng key | Model mặc định |
   |---|---|---|---|
   | Gemini | aistudio.google.com | `AIza...` / `AQ....` | `gemini-flash-latest` |
   | Claude | console.anthropic.com | `sk-ant-...` | `claude-opus-5-5` |
   | OpenAI / Codex | platform.openai.com | `sk-...` | `gpt-5` |

3. Bấm **Lưu**. Danh sách model dùng được với key tự tải về (nút ↻ để tải lại).

Mỗi nhà cung cấp lưu một key riêng; đổi qua lại không mất key. Key được mã hóa bằng kho bảo mật của hệ điều hành.

> **Lưu ý**: API key **khác** gói đăng ký. ChatGPT Plus/Pro hay Claude Pro/Max **không** kèm API key; API tính tiền
> riêng theo token.

### 9.2. Đặt câu hỏi

| Thiết lập | Ý nghĩa |
|---|---|
| Phạm vi **Cả thư mục** | Tìm đoạn liên quan trên mọi file đang mở rồi gửi kèm câu hỏi (RAG) |
| Phạm vi **Chỉ file đang xem** | Gửi nguyên văn file đang xem |

- Hỏi tiếng Việt vẫn tìm ra tài liệu tiếng Nhật nhờ từ điển thuật ngữ Việt ↔ Nhật và 用語集 dự án.
- **Nút tác vụ nhanh**: Tóm tắt nghiệp vụ, Kiểm tra thiếu sót, Sinh test case (file đang xem),
  Đối chiếu chéo tên bảng / cột / mã màn hình (cả thư mục).
- Câu trả lời hiện dần; bấm **Dừng** để hủy. Trích dẫn `file › mục` bấm được để mở đúng chỗ.
- AI nhớ 6 lượt hỏi đáp gần nhất; **Xóa chat** để bắt đầu lại; **Xuất .md** để lưu cuộc trò chuyện.

**Ví dụ câu hỏi tốt**

- "Màn hình nào cập nhật bảng `T_ORDER`? Liệt kê kèm nguồn."
- "Liệt kê các mục 必須 của màn hình SCR010 và điều kiện kiểm tra."
- "So sánh độ dài cột `CUSTOMER_CD` giữa định nghĩa màn hình và định nghĩa bảng."

### 9.3. Ngữ cảnh và chi phí

Thư mục lớn hơn mức ngữ cảnh đã chọn: trước khi chọn file, app gọi model một lần ngắn để đổi câu hỏi thành từ khóa Nhật / Việt /
Anh (chỉ gửi câu hỏi, không gửi tài liệu; tốn thêm khoảng vài trăm token mỗi câu hỏi). Lỗi hoặc quá 15 giây thì dùng câu hỏi gốc.

**Tìm theo nghĩa (embedding)** — ô đánh dấu trong hộp 🔑, mặc định tắt. Bật thì với thư mục lớn hơn mức ngữ cảnh, app lấy vector
của từng mục (Gemini `gemini-embedding-001` hoặc OpenAI `text-embedding-3-small`; Claude không có API embedding) và trộn
thứ hạng theo nghĩa với thứ hạng theo từ khóa, nên câu hỏi diễn đạt khác tài liệu vẫn tìm đúng file. Đổi lại: nội dung cả
thư mục được gửi tới nhà cung cấp (tốn thêm phí embedding), câu hỏi đầu tiên chậm hơn; vector chỉ nhớ tới khi đóng app.
Thư mục quá 3 000 mục hoặc gọi embedding lỗi thì tự quay về tìm theo từ khóa.

Ô **Ngữ cảnh** trong hộp 🔑:

| Mức | Khi nào chọn |
|---|---|
| 32k token (mặc định) | Tiết kiệm; thư mục nhỏ gửi nguyên văn, lớn thì chỉ gửi file khớp nhất |
| 120k token | Cân bằng, ít sót hơn với thư mục vừa |
| 250k token | Đầy đủ nhất, tốn nhất |

Hỏi tiếp trên cùng tài liệu thì nhà cung cấp đọc lại từ **cache** với giá rẻ hơn. Cuối mỗi câu trả lời có dòng
`⚡ … tokens · cache …` để theo dõi.

### 9.4. Dịch

Dùng nhà cung cấp AI đã cấu hình ở 10.1; chỉ gửi khi bạn bấm. Mã, ID, tên bảng / cột được giữ nguyên. Nếu thư mục có
`用語集.md` (mục 7.6), bản dịch theo đúng thuật ngữ trong đó và hiện các thuật ngữ đã áp dụng.

**Dịch đoạn bôi đen**

1. Bôi đen chữ trong khung xem (mọi chế độ).
2. Bấm nút **訳 Dịch** cạnh vùng chọn, hoặc `Ctrl+Shift+T`.
3. Popup ghi chiều dịch (vd *Tiếng Nhật → Tiếng Việt*). Ngôn ngữ đích mặc định là ngôn ngữ giao diện; nếu đoạn chọn đã
   là ngôn ngữ đó thì app dịch sang cặp Nhật ↔ Việt. Đổi đích bằng nút **VI / EN / 日本語**.
4. **Copy bản dịch**, hoặc `Esc` để đóng.

**Dịch cả một mục hoặc một bảng**

1. Trên thanh mục lục phía trên tài liệu, bấm nút **訳** ở chip của mục (heading) hoặc bảng cần dịch.
2. Hộp thoại hiện hai cột **Bản gốc** | **Bản dịch**; bảng trong mục được dịch mà vẫn giữ cấu trúc Markdown.
3. **Copy Markdown** để dán vào tài liệu / chat, hoặc **Lưu .md**.

Mỗi lần dịch tối đa 12 000 ký tự; mục dài hơn thì dịch từng mục con hoặc dùng Trợ lý AI.

**Lịch sử dịch**: ở chế độ Đọc Markdown, tab **Dịch** ở cột phải liệt kê các bản dịch trong phiên (mới nhất trước),
có Copy và **Mở bản dịch** (với bản dịch mục / bảng: mở lại hộp hai cột, không gọi AI lần nữa). Lịch sử chỉ nằm trong
bộ nhớ, đóng app là mất.

---

## 10. Cấu hình dự án `x2m.json`

Đặt `x2m.json` trong thư mục tài liệu (thường ở gốc repo, commit cùng tài liệu) để cả đội convert ra cùng kết quả và
dùng chung luật nhận diện. Không có file thì app chạy như mặc định. Chưa có thì bấm **Tạo x2m.json** ở cuối cột Tùy chọn (khi đã chọn thư mục xuất): app ghi file mẫu
(chỉ gồm tùy chọn khác mặc định cùng các danh sách luật rỗng để điền), không bao giờ ghi đè file có sẵn.

```json
{
  "convert": { "frontMatter": true, "chunkRows": 50, "verticalMerge": "repeat" },
  "rules": {
    "ambiguousWords": ["要調整", "別途"],
    "screenIdLabels": ["画面コード"],
    "transitionLabels": ["遷移先"],
    "crudVerbs": { "C": ["起票"], "U": ["差戻し"], "D": ["破棄"] },
    "diffKeyColumns": ["項目コード"],
    "itemColumns": { "item": ["部品名称"], "length": ["入力桁"] },
    "labels": { "screenName": ["画面タイトル"], "tableId": ["対象テーブル"], "crudKind": ["操作区分"] },
    "tableColumns": { "name": ["列名"], "type": ["型式"] }
  }
}
```

| Khóa | Ý nghĩa |
|---|---|
| `convert` | Tùy chọn Excel → Markdown: `includeSheetTitle`, `skipDelSheets`, `skipEmptySheets`, `multiline`, `detectTwoColTables`, `escapeMarkdown`, `showFormulas`, `frontMatter`, `chunkRows`, `verticalMerge`, `alignTables`, `markerLang` (`ja` / `en` / `vi`: ngôn ngữ nhãn 〔…〕 của hình, mũi tên, biểu đồ, bình luận, 入力規則). Trong app bị khóa ở cột phải |
| `rules.ambiguousWords` | Thêm chữ mơ hồ cho 整合性チェック |
| `rules.screenIdLabels` | Thêm nhãn được hiểu là 画面ID |
| `rules.transitionLabels` | Thêm nhãn được hiểu là 画面遷移 |
| `rules.crudVerbs` | Thêm động từ cho C / R / U / D |
| `rules.diffKeyColumns` | Thêm cột khóa khi So sánh 新旧 |
| `rules.itemColumns` | Tên cột riêng của bảng 項目定義 theo vai trò: `item`, `required`, `length`, `type`, `kind`, `default`, `note`, `check`. Dùng cho 整合性チェック, Mock và テスト観点表 |
| `rules.labels` | Nhãn meta (`- 画面名: ...`) riêng của dự án theo vai trò: `screenName` (画面名), `functionId` / `functionName` (機能ID / 機能名), `tableId` / `tableName` (テーブルID / テーブル名), `crudKind` (更新種別), `columnName` / `columnLogical` / `columnSource` (cột 物理名 / 論理名 / 入力元 trong bảng テーブル編集仕様). Dùng cho Bản đồ thiết kế, CRUD図, ER |
| `rules.tableColumns` | Tên cột riêng của bảng テーブル定義 theo vai trò: `name`, `logical`, `type`, `length`, `scale`, `pk`, `notnull`, `nullable`, `default`, `comment`. Dùng cho DDL / ER / So với DB / So sánh 新旧 (ALTER) |

- **Dùng cho mọi dự án, không riêng dự án Nhật**: nhãn có sẵn đã gồm tiếng Nhật, tiếng Anh và tiếng Việt (`画面ID` /
  `Screen ID` / `Mã màn hình`, `テーブルID` / `Table ID` / `Mã bảng`, banner `基本設計` / `Basic Design` / `Thiết kế cơ bản`...).
  Nhãn trong `screenIdLabels`, `transitionLabels` và `labels` còn được converter dùng: ô `nhãn | giá trị` trong Excel
  thành dòng meta `- **nhãn**: giá trị`. Báo cáo (So sánh 新旧, So với DB, CRUD図, 用語集) ra theo ngôn ngữ của tài liệu.
- `rules` **cộng thêm** vào luật có sẵn, không thay thế. Mỗi mục là chuỗi thường (không phải regex), ≤ 40 ký tự,
  ≤ 200 mục mỗi danh sách; không phân biệt hoa thường / toàn角.
- File sai (JSON hỏng, khóa gõ sai, sai kiểu) không làm app lỗi: phần sai bị bỏ qua, kèm cảnh báo.

**App tìm `x2m.json` ở đâu**: đi từ thư mục dưới đây lên các thư mục cha, dừng ở thư mục đầu tiên có `x2m.json` hoặc
ở gốc repo (thư mục có `.git`).

| Chức năng | Bắt đầu tìm từ |
|---|---|
| Excel → Markdown (app) | Thư mục xuất |
| Đọc Markdown, Bản đồ thiết kế, 影響調査, CRUD, 整合性 | Thư mục đang mở |
| So sánh 新旧 | Thư mục chứa file **mới** (chỉ dùng `diffKeyColumns`) |

So sánh file Excel không dùng `convert`, để kết quả diff không phụ thuộc máy hay cấu hình.

---

## 11. Quy trình làm việc mẫu

### 11.1. Đưa bộ tài liệu thiết kế vào Git

1. Tạo repo, đặt `x2m.json` ở gốc với `convert` mong muốn.
2. Chế độ **Excel → Markdown**: convert thư mục `specs/`, thư mục xuất là `docs/`, bật front-matter.

### 11.2. Nhận bản thiết kế mới từ khách

1. Chế độ **So sánh**: bản cũ = file trước, bản mới = file khách gửi.
2. Bật **Chỉ thay đổi**, duyệt bằng `F7`.
3. **Xuất báo cáo** để review nội bộ; **Copy cho Excel (TSV)** để điền 改訂履歴.
4. Convert bản mới, mở **Bản đồ thiết kế** → **影響調査** cho từng bảng / màn hình bị đổi.

### 11.3. Chuẩn bị Q&A (質問票) cho khách

1. Mở thư mục tài liệu ở chế độ Đọc Markdown → **Bản đồ thiết kế** → **整合性チェック**.
2. Mỗi lỗi / cảnh báo (遷移 tới màn hình chưa định nghĩa, TBD, 要確認…) là một câu hỏi tiềm năng.
3. Dùng Trợ lý AI: "Từ các cảnh báo này, soạn câu hỏi bằng tiếng Nhật gửi khách."

### 11.4. Chuẩn bị kiểm thử

1. Mở tài liệu màn hình có 【項目定義】 → **観点表** → Lưu `.md`.
2. Bổ sung case nghiệp vụ, **Copy TSV** dán vào mẫu テスト仕様書 của dự án.
3. Dùng **CRUD図** để kiểm tra bảng nào cần chuẩn bị dữ liệu test.

### 11.5. Thư mục review riêng (`.review`)

Có thể để ghi chú review, Q&A, biên bản trong thư mục chấm như `.review/` cạnh tài liệu. Chế độ Đọc Markdown, tìm
kiếm, Trợ lý AI và Bản đồ thiết kế đều đọc các file này cùng tài liệu chính.

---

## 12. Phím tắt

| Phím | Tác dụng |
|---|---|
| `Ctrl+O` | Thêm file Excel (MD → Excel: thêm `.md`; Đọc Markdown: mở thư mục) |
| `Ctrl+Enter` | Convert / Tạo file Excel |
| `Ctrl+=` / `Ctrl+-` / `Ctrl+0` | Phóng to / thu nhỏ / đặt lại cỡ chữ xem trước |
| `↑` / `↓` | Sheet trước / sau (Đọc Markdown: file trước / sau) |
| `Ctrl+K` | Nhảy nhanh tới file / heading |
| `Alt+←` / `Alt+→` | Lùi / tiến |
| `F7` / `Shift+F7` | So sánh: thay đổi sau / trước |
| `Ctrl+Shift+T` | Dịch đoạn đang bôi đen |
| `Ctrl+\` | Chế độ tập trung: ẩn / hiện cả hai cột bên |
| `Esc` | Đóng popup / bảng lệnh, xóa ô lọc |

---

## 13. Bảo mật và quyền riêng tư

| Hoạt động | Dữ liệu rời khỏi máy? |
|---|---|
| Excel ↔ Markdown, Đọc Markdown, So sánh, Bản đồ thiết kế | **Không** |
| Trợ lý AI | Đoạn tài liệu liên quan + câu hỏi, gửi tới nhà cung cấp đã chọn |
| Trợ lý AI, bật **Tìm theo nghĩa (embedding)** | Nội dung **mọi mục của thư mục** đang hỏi, gửi tới Gemini / OpenAI để lấy vector (mặc định tắt) |
| Dịch nhanh | Chỉ đoạn đã bôi đen |
| Kiểm tra cập nhật | Chỉ khi bạn bấm, gọi trang GitHub Releases |

- API key được mã hóa bằng kho bảo mật của hệ điều hành và chỉ gửi tới API của chính nhà cung cấp đó.
- Ảnh từ Internet trong Markdown không được tải; nội dung hiển thị được lọc HTML nguy hiểm.
- File Excel được đọc trong một tiến trình tách riêng khỏi giao diện.

> **Lưu ý**: kiểm tra chính sách bảo mật của công ty và hợp đồng với khách trước khi gửi tài liệu mật cho AI.

---

## 14. Xử lý sự cố

| Hiện tượng | Nguyên nhân thường gặp | Cách xử lý |
|---|---|---|
| Windows cảnh báo khi chạy lần đầu | App chưa ký số | **More info → Run anyway** |
| Báo "File có mật khẩu" | File Excel được bảo vệ | Gỡ mật khẩu bằng Excel rồi thử lại |
| Lỗi khi convert | File hỏng, định dạng lạ | **Trợ giúp → Mở thư mục log**, xem `error.log` |
| Bảng 2 cột không thành bảng | Tùy chọn đang tắt | Bật "Nhận diện bảng 2 cột" |
| Ngày hiện thành số (ví dụ `45123`) | Ô ngày có format General trong Excel | Đặt format ngày cho ô trong Excel rồi convert lại |
| "Không ghi được file Excel" | File `.xlsx` cùng tên đang mở trong Excel | Đóng file trong Excel rồi thử lại |
| File `.md` bị từ chối | Không phải UTF-8 hoặc rỗng | Lưu lại dạng UTF-8 |
| Không thấy file trong thư mục `.git`, `.vscode`… | Cố ý bỏ qua thư mục công cụ | Chuyển tài liệu sang thư mục khác (ví dụ `.review`, `docs`) |
| Cây file báo bị cắt | Quá 5 000 file | Mở thư mục con nhỏ hơn |
| AI báo 401 / 403 | Key sai, hết hạn, chưa nạp tiền | Kiểm tra key đúng nhà cung cấp đang chọn |
| AI báo 429 | Vượt giới hạn tần suất | Chờ vài giây, hoặc kiểm tra hạn mức |
| AI báo model không tồn tại | Model bị đổi tên / ngừng | Bấm ↻ trong hộp 🔑, chọn lại model |
| AI trả lời thiếu | Ngữ cảnh không đủ | Tăng mức **Ngữ cảnh**, hoặc chọn *Chỉ file đang xem* |
| Tùy chọn convert bị khóa | Có `x2m.json` với mục `convert` | Sửa `x2m.json`, hoặc chọn thư mục xuất khác |
| Giao diện báo lỗi và có nút **Tải lại** | Lỗi hiển thị bất ngờ | Bấm **Tải lại**; gửi **Copy thông tin chẩn đoán** khi báo lỗi |

**Khi báo lỗi**, gửi kèm: thông tin từ **Trợ giúp → Copy thông tin chẩn đoán**, các bước tái hiện, và (nếu được) file
mẫu đã xóa dữ liệu nhạy cảm.

---

## 15. Câu hỏi thường gặp

**Sheet ẩn có bị convert không?**
Mặc định không tick. Tick tay nếu cần.

**Sao file `.md` có dấu `\` trước `*`, `<`, `#`?**
Đó là escape để nội dung ô hiện đúng nguyên văn (`<null>` không bị ẩn như thẻ HTML, `*必須*` không thành chữ nghiêng).
Nếu ô Excel cố ý chứa cú pháp Markdown, tắt "Escape ký tự Markdown/HTML trong ô".

**Macro trong `.xlsm` thì sao?**
Bị bỏ qua, chỉ lấy giá trị.

**Có đọc được thư mục bắt đầu bằng dấu chấm như `.review` không?**
Có. Chỉ các thư mục công cụ (`.git`, `.svn`, `.vscode`, `.idea`, `.venv`, `.cache`…) và `node_modules` bị bỏ qua.

**Nên chọn nhà cung cấp AI nào?**
Gemini Flash rẻ, nhanh cho hỏi đáp thường ngày. Claude và các model lớn của OpenAI kỹ hơn với tài liệu dài hoặc phân
tích (đối chiếu chéo, sinh test case), giá cao hơn.

**Có chạy trên macOS không?**
Bản cài đặt hiện chỉ cho Windows. Trên macOS / Linux, chạy từ mã nguồn (mục 2.3).

---

## 16. Giới hạn đã biết

| Lĩnh vực | Giới hạn |
|---|---|
| Excel → Markdown | Chưa đọc SmartArt và biểu đồ kiểu mới (waterfall, treemap…). Ảnh, shape, biểu đồ chỉ đọc từ `.xlsx`. Nhận diện header bảng dựa trên mẫu, có thể nhầm với file Excel bố cục lạ |
| Đọc Markdown | Tối đa 5 000 file mỗi thư mục, file ≤ 20 MB. Không tải ảnh từ Internet |
| Bản đồ thiết kế | Khóa ngoại suy từ tên cột; CRUD suy từ động từ / tên màn hình nên có ô chữ thường (suy luận) hoặc `?`; so 桁数 màn hình ↔ DB chỉ khớp theo 論理名 và chỉ với cột kiểu chữ |
| Trợ lý AI | Tìm đoạn liên quan theo từ khóa và từ điển thuật ngữ; nhớ 6 lượt gần nhất |
| Nền tảng | Bản cài đặt chỉ Windows x64, chưa ký số |

---

## 17. Phụ lục: Thuật ngữ

| Thuật ngữ | Giải thích |
|---|---|
| **基本設計** | Thiết kế cơ bản (basic design) |
| **画面ID / 機能ID / テーブルID** | Mã màn hình / chức năng / bảng |
| **画面遷移 / 画面遷移図** | Chuyển màn hình / sơ đồ chuyển màn hình |
| **項目定義** | Định nghĩa các mục (field) trên màn hình |
| **テーブル定義書** | Tài liệu định nghĩa bảng CSDL |
| **物理名 / 論理名 / 型 / 桁数** | Tên vật lý / tên logic / kiểu dữ liệu / độ dài |
| **必須** | Bắt buộc nhập |
| **入力規則** | Data validation (danh sách thả xuống) trong Excel |
| **見え消し** | Chữ gạch ngang để thể hiện nội dung đã xóa |
| **新旧比較** | So sánh bản cũ và bản mới |
| **改訂履歴 / 版数 / 改訂者** | Lịch sử sửa đổi / số phiên bản / người sửa |
| **影響調査** | Điều tra phạm vi ảnh hưởng |
| **整合性チェック** | Kiểm tra tính nhất quán |
| **CRUD** | Create / Read / Update / Delete |
| **テスト観点表 / テスト仕様書** | Bảng quan điểm kiểm thử / đặc tả kiểm thử |
| **用語集** | Bảng thuật ngữ |
| **Markdown** | Định dạng văn bản thuần có cú pháp đơn giản cho heading, bảng, danh sách |
| **Front-matter** | Khối YAML ở đầu file `.md` chứa thông tin mô tả (metadata) |
| **RAG** | Kỹ thuật tìm đoạn tài liệu liên quan rồi gửi kèm câu hỏi cho AI |
| **DDL** | Lệnh định nghĩa CSDL (`CREATE TABLE`…) |
