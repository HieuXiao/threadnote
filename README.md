<div align="center">

<h1>
  <img src="src/assets/threadnote-icon.svg" alt="ThreadNote" width="36" align="absmiddle" />
  ThreadNote
</h1>

**Ứng dụng desktop quản lý tri thức trực quan, lấy cảm hứng từ bảng bần (corkboard) và sợi chỉ đỏ.**<br />
Ghim tài liệu, hình ảnh, đoạn mã và danh sách công việc lên không gian vô hạn, rồi nối kết các ý tưởng bằng sợi dây vật lý.

![Tauri](https://img.shields.io/badge/Tauri-2-24C8DB?style=flat-square&logo=tauri&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=111)
![TypeScript](https://img.shields.io/badge/TypeScript-6.0-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Konva](https://img.shields.io/badge/Konva-10-0D83CD?style=flat-square)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![Rust](https://img.shields.io/badge/Rust-stable-CE412B?style=flat-square&logo=rust&logoColor=white)

<!-- Thêm ảnh chụp màn hình ứng dụng (khuyến nghị lưu tại docs/assets/preview.png):
<br />
<img src="docs/assets/preview.png" alt="ThreadNote Workspace" width="100%" />
-->

</div>

---

## Ý tưởng

Khi nghiên cứu một chủ đề phức tạp hay hệ thống hóa kiến thức dài hạn, ghi chú dạng văn bản tuyến tính rất dễ làm đứt mạch liên kết giữa các ý tưởng. Bộ não thường ghi nhớ tốt hơn theo **không gian** và **mối quan hệ trực quan** — giống như cách người ta ghim giấy note, hình ảnh và nối chúng bằng sợi chỉ đỏ trên một tấm bảng bần.

**ThreadNote** mang trải nghiệm bảng bần vật lý đó lên máy tính dưới dạng một ứng dụng desktop gọn nhẹ, chạy cục bộ (**local-first**), không phụ thuộc đám mây và không phải là ứng dụng mind-map cứng nhắc theo cây. Bạn tự do đặt mọi thẻ ở bất kỳ vị trí nào và đan mạng lưới tri thức theo đúng cách mình tư duy.

---

## Tính năng hiện tại

### Không gian bảng bần vô hạn (Infinite Corkboard)

- Kéo nền trống (hoặc giữ `Space`) để di chuyển, cuộn chuột để phóng to/thu nhỏ theo con trỏ, căn vừa màn hình (`Ctrl + 0`) và điều hướng nhanh bằng **Minimap**.
- Tùy chọn 3 bề mặt nền: **Natural Cork**, **Cork + Grid**, và **Dot Paper**.
- Hỗ trợ chuyển đổi **Light Mode / Dark Mode** trực tiếp từ sidebar hoặc trong Settings.

### 4 loại thẻ tinh gọn

- **Doc** — Ghi chú nội dung và thông tin tài liệu đính kèm.
- **Image** — Tập trung hiển thị hình ảnh rõ nét; khi **để yên con trỏ chuột trên ảnh trong 2 giây**, hộp ghi chú chi tiết của hình ảnh sẽ tự động hiện ra.
- **Code** — Khung hiển thị mã nguồn monospace kèm nhãn ngôn ngữ lập trình.
- **Todolist** — Danh sách công việc có thể tick hoàn thành trực tiếp ngay trên canvas.
- **Tương tác tự nhiên**: giữ phần **tiêu đề (header)** để di chuyển thẻ, **1 click vào thân thẻ** để mở cửa sổ xem & chỉnh sửa chi tiết, kéo góc dưới phải để thay đổi kích thước, chọn bảng màu giấy và hỗ trợ chọn nhiều thẻ (`Shift + Click` / `Shift + Drag`).

### Sợi chỉ vật lý (Physical Threads)

- Kéo trực tiếp từ **đinh ghim** trên đỉnh thẻ sang thẻ khác để nối dây.
- Sợi dây mô phỏng **độ võng trọng lực (catenary)** với độ căng gọn gàng tự nhiên.
- Tùy chỉnh từng sợi dây: nằm **sau thẻ (mặc định)** hoặc **trước thẻ**, đổi màu dây, chỉnh hướng mũi tên (**One-way →**, **Two-way ↔**, **No Arrow**) và đảo chiều nhanh (**Swap**).
- Hỗ trợ **kéo trượt trực tiếp nhãn ghi chú dọc theo sợi dây** hoặc chỉnh vị trí bằng thanh trượt trong modal.

### Quản lý Boards & Settings

- Tạo mới, đổi tên, **nhân bản (Duplicate)**, chuyển vào thùng rác và **kéo thả tự sắp xếp thứ tự boards** ngay tại sidebar trái.
- Tìm kiếm nhanh trên board (`Ctrl + K`), hoàn tác / làm lại (`Ctrl + Z` / `Ctrl + Y`).
- **Settings dạng Modal** tích hợp:
  - **Data Storage**: kết nối trực tiếp **Windows File Explorer** để chọn và mở thư mục dữ liệu (**Data Directory**).
  - **Appearance**: chuyển Sáng / Tối, đổi bề mặt corkboard, màu dây mặc định, bật/tắt minimap và đổ bóng.
  - **Trash**: lưu tạm các board đã xóa trong **15 ngày** trước khi xóa vĩnh viễn, cho phép khôi phục bất kỳ lúc nào.

> **Trạng thái lưu trữ hiện tại**: Phiên bản này tập trung vào giao diện và tương tác workspace (dữ liệu đang chạy trong bộ nhớ tạm với board mẫu _Radiogenomics Research_). Tích hợp lưu trữ SQLite và ghi tệp thật vào Data Directory sẽ được triển khai ở giai đoạn tiếp theo.

---

## Thao tác & Phím tắt

| Thao tác / Phím tắt       | Chức năng                                         |
| ------------------------- | ------------------------------------------------- |
| **Giữ tiêu đề thẻ**       | Kéo di chuyển vị trí thẻ                          |
| **1 click thân thẻ**      | Mở chi tiết thẻ để sửa tiêu đề, nội dung, màu sắc |
| **Giữ chuột trên ảnh 2s** | Xem nhanh ghi chú của thẻ Image                   |
| **Kéo đinh ghim**         | Nối sợi dây vật lý giữa 2 thẻ                     |
| **Kéo nhãn trên dây**     | Trượt vị trí ghi chú dọc theo sợi dây             |
| **Click sợi dây**         | Mở tùy chỉnh dây (vị trí trước/sau, màu, hướng)   |
| `Shift + Drag`            | Khoanh vùng chọn nhiều thẻ                        |
| `Ctrl + K`                | Tìm kiếm nhanh trên board                         |
| `Ctrl + Z` / `Ctrl + Y`   | Hoàn tác / Làm lại                                |
| `Ctrl + 0`                | Căn toàn bộ board vừa màn hình                    |
| `Delete` / `Backspace`    | Xóa thẻ hoặc sợi dây đang chọn                    |

---

## Công nghệ sử dụng

| Thành phần        | Công nghệ                                                                                      |
| ----------------- | ---------------------------------------------------------------------------------------------- |
| Desktop Framework | [Tauri 2](https://v2.tauri.app/) + [Rust](https://www.rust-lang.org/)                          |
| Frontend          | [React 19](https://react.dev/) + [TypeScript 6](https://www.typescriptlang.org/) (strict mode) |
| Canvas Engine     | [Konva.js](https://konvajs.org/) + [React Konva](https://konvajs.org/docs/react/)              |
| Styling           | [Tailwind CSS 4](https://tailwindcss.com/)                                                     |
| State Management  | [Zustand 5](https://zustand-demo.pmnd.rs/)                                                     |
| Native Plugins    | `@tauri-apps/plugin-dialog`, `plugin-fs`, `plugin-sql` (SQLite)                                |

---

## Cài đặt & Chạy ứng dụng

### Yêu cầu môi trường (Windows 10 / 11)

- **Node.js** (LTS trở lên) và **npm**
- **Rust toolchain** (`stable-x86_64-pc-windows-msvc` qua `rustup`)
- **Microsoft C++ Build Tools** (_Desktop development with C++_)
- **Microsoft Edge WebView2 Runtime** (có sẵn trên Windows 11)

Xem hướng dẫn chi tiết tại [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md).

### Khởi chạy

```powershell
git clone https://github.com/HieuXiao/threadnote.git
cd threadnote
npm install

# Chạy ứng dụng Desktop (Tauri 2 + Vite HMR)
npm run tauri:dev
```

### Kiểm tra & Đóng gói

```powershell
# Kiểm tra TypeScript, ESLint và Prettier
npm run typecheck
npm run lint
npm run format:check

# Kiểm tra Rust backend & unit tests
cargo check --manifest-path src-tauri/Cargo.toml
cargo test --manifest-path src-tauri/Cargo.toml

# Build bản cài đặt Desktop (.exe / installer)
npm run tauri:build
```

---

## Cấu trúc dự án

```text
threadnote/
├── docs/                           # Tài liệu cài đặt & kiến trúc lưu trữ
│   ├── DEVELOPMENT.md
│   └── STORAGE_ARCHITECTURE.md
├── src/                            # Frontend React + TypeScript + Konva
│   ├── assets/                     # Icon thương hiệu ThreadNote
│   ├── components/
│   │   ├── canvas/                 # WorkspaceCanvas, CanvasControls, Minimap
│   │   ├── cards/                  # KonvaNoteCard (Doc, Image, Code, Todolist)
│   │   ├── common/                 # Icons, Modal, ToastStack
│   │   ├── sidebar/                # Sidebar trái (tự kéo thả sắp xếp boards)
│   │   ├── threads/                # KonvaThreadLine & KonvaDraftThread
│   │   └── toolbar/                # MainToolbar
│   ├── features/
│   │   ├── boards/                 # Dữ liệu mẫu Radiogenomics Research
│   │   ├── connections/            # Toán học dây catenary & ThreadEditorModal
│   │   ├── notes/                  # CardEditorModal
│   │   ├── search/                 # SearchPopover
│   │   └── settings/               # SettingsModal (Data Storage, Theme, Trash, Shortcuts)
│   ├── hooks/                      # useContainerSize, useCorkTexture, useKeyboardShortcuts
│   ├── layouts/                    # WorkspaceLayout
│   ├── services/                   # Runtime check & cầu nối Explorer/Storage
│   ├── stores/                     # Zustand workspace store + undo/redo
│   ├── types/                      # Khai báo TypeScript strict
│   └── utils/                      # Geometry, styles, date, sample images
└── src-tauri/                      # Backend Rust & cấu hình Tauri 2 Desktop
    ├── capabilities/               # Quyền tối thiểu (dialog, fs, sql)
    ├── icons/                      # Bộ icon desktop native
    └── src/
        ├── storage/                # Ranh giới bảo mật đường dẫn Data Directory
        ├── lib.rs                  # Đăng ký plugin & command mở Explorer
        └── main.rs
```

---

## Kiến trúc lưu trữ & Lộ trình

ThreadNote áp dụng mô hình **User-Defined Data Directory** — toàn bộ cơ sở dữ liệu SQLite, boards, ghi chú, hình ảnh và tệp đính kèm sẽ nằm gọn trong một thư mục duy nhất do người dùng chọn, tách biệt hoàn toàn khỏi thư mục cài đặt ứng dụng. Xem chi tiết tại [docs/STORAGE_ARCHITECTURE.md](docs/STORAGE_ARCHITECTURE.md).

**Các bước tiếp theo:**

- [ ] Kết nối lưu trữ cục bộ bằng **SQLite** (`tauri-plugin-sql`) trong `<DataDirectory>/database/`.
- [ ] Lưu hình ảnh và tệp đính kèm thật vào `<DataDirectory>/assets/` thông qua Rust backend boundary.
- [ ] Tự động lưu trạng thái board và sao lưu thủ công/định kỳ vào `<DataDirectory>/backups/`.
