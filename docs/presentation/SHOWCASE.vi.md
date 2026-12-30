<p align="center"><img src="images/banner-vi.png" alt="Ứng dụng ghi chú Next.js trên vDB MariaDB"></p>

# Showcase: Ứng dụng ghi chú Next.js trên vDB MariaDB

[English](SHOWCASE.md) · **Tiếng Việt** · [Về README](../../README.vi.md)

App Router và TypeScript, một pool dùng chung, TLS có kiểm tra và endpoint health.

Tải về: [PowerPoint](vdb-mariadb-nextjs-example-vi.pptx) · [PDF](vdb-mariadb-nextjs-example-vi.pdf)

## Vì sao Next.js với database cần cẩn thận

| Trước đây | Với dự án này |
| --- | --- |
| Mỗi lần sửa mã, hot reload lại mở thêm một pool | Mỗi tiến trình một pool, giữ trên globalThis |
| Thông báo lỗi của driver lộ ra cho người xem | /api/health trả 503 với thông báo chung, chi tiết chỉ ở máy chủ |
| Mã database bị đưa nhầm vào client component | server-only chặn việc import lib/db.ts ở đó |

## Ứng dụng minh hoạ điều gì

<img src="images/features-vi.png" alt="Một pool dùng chung; TLS có kiểm tra; Tách đọc/ghi; Endpoint health; Tìm kiếm tiếng Việt; Chỉ chạy ở máy chủ">

## Hình ảnh thực tế

**Trang ghi chú, bản build production với MariaDB 11.4 cục bộ**

<img src="../../docs/presentation/images/shot-home.png" alt="Trang ghi chú, bản build production với MariaDB 11.4 cục bộ">

**Tìm "ha nôi" vẫn ra "Hà Nội"**

<img src="../../docs/presentation/images/shot-search.png" alt="Tìm &quot;ha nôi&quot; vẫn ra &quot;Hà Nội&quot;">

## Một ghi chú đi từ form đến danh sách

<img src="images/flow-vi.png" alt="Thêm ghi chú → Kiểm dữ liệu → Ghi → Hiện danh sách">

## Mã nằm ở đâu

| Thành phần | Nhiệm vụ |
| --- | --- |
| lib/db.ts | Pool primary và replica, mỗi tiến trình một bộ |
| lib/config.ts | Cấu hình VDB_* có kiểm tra |
| lib/notes.ts, lib/health.ts | Các truy vấn và phần kiểm tra database |
| app/api/ | Route handler /api/health và /api/notes |
| app/actions.ts, app/note-form.tsx | Server Action và form gọi nó |
| migrations/, scripts/migrate.mjs | Migration SQL chạy dưới khoá |

## Chạy trên máy

1. Chạy npm ci, tạo chứng chỉ và bật MariaDB
2. Đặt các biến VDB_* rồi chạy db:migrate
3. Chạy npm run dev và mở http://localhost:3000

```bash
npm ci
scripts/gen-certs.sh certs
export VDB_PASSWORD=<local> DB_ROOT_PASSWORD=<local-root>
scripts/start-mariadb.sh 11.4

export VDB_HOST=127.0.0.1 VDB_USER=app VDB_DATABASE=notes
export VDB_SSL_CA=$PWD/certs/ca.pem
npm run db:migrate
npm run dev                  # http://localhost:3000
curl -s localhost:3000/api/health
```

## Các giới hạn cần biết

- **Chỉ chạy với Node.js runtime.** Driver không chạy được trên Edge runtime
- **Số pool nhân theo instance.** Kích thước pool nhân số instance phải nhỏ hơn giới hạn kết nối của gói
- **Chưa có đăng nhập.** Hãy thêm xác thực trước khi đưa ứng dụng lên mạng
- **Âm tiết ngắn.** Từ hai chữ cái cần innodb_ft_min_token_size=2. Trên vDB hãy nhờ hỗ trợ đặt giúp

## Xem trước bài giới thiệu

[<img src="images/deck-vi.png" alt="Xem trước bài giới thiệu">](vdb-mariadb-nextjs-example-vi.pdf)
