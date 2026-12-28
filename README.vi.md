> [English](README.md) | **Tiếng Việt**

# vdb-mariadb-nextjs-example

[![CI](https://github.com/hitechcloudvn/vdb-mariadb-nextjs-example/actions/workflows/ci.yml/badge.svg)](https://github.com/hitechcloudvn/vdb-mariadb-nextjs-example/actions/workflows/ci.yml)

Ứng dụng Next.js App Router (TypeScript strict) trên [vDB MariaDB](https://hitechcloud.vn/vdb-mariadb/),
dùng driver Node.js chính thức [`mariadb`](https://www.npmjs.com/package/mariadb):

* **Pool dùng chung (singleton)**: mỗi tiến trình máy chủ một pool, giữ trên `globalThis` để hot reload
  của `next dev` không mở kết nối mới sau mỗi lần sửa mã ([`lib/db.ts`](lib/db.ts)).
* **TLS có kiểm tra**: chỉ tin CA lấy từ cổng khách hàng; có kiểm tra tên máy chủ.
* **Tách đọc/ghi**: danh sách và tìm kiếm đọc từ `VDB_REPLICA_HOST`; ghi và đọc-ngay-sau-ghi vào primary.
* **Endpoint health**: `GET /api/health` trả phiên bản, giao thức TLS, `read_only` và độ trễ, hoặc `503`
  kèm thông báo chung (không lộ lỗi driver).
* **Tìm kiếm toàn văn tiếng Việt** với `utf8mb4_uca1400_vietnamese_ai_ci`, migration SQL có khoá, route
  handler và form Server Action.

> Dự án độc lập của HiTechCloud. Không phải sản phẩm chính thức của, và không được MariaDB Foundation
> hay MariaDB plc bảo trợ. MariaDB là nhãn hiệu của MariaDB plc / MariaDB Foundation.

CI chạy ESLint, `tsc --strict`, unit test Vitest và `next build`, sau đó integration test và kiểm tra
`/api/health` ở chế độ production trên **MariaDB 10.11, 11.4 và 11.8 chỉ nhận TLS** (các bản LTS vDB
MariaDB cung cấp).

## Chạy nhanh

Cần Node.js 20.9+ (khuyên dùng 22), Docker và OpenSSL cho cơ sở dữ liệu cục bộ.

```bash
npm ci
scripts/gen-certs.sh certs                     # CA dùng một lần, hiệu lực 2 ngày
export VDB_PASSWORD=<local-password> DB_ROOT_PASSWORD=<local-root-password>
scripts/start-mariadb.sh 11.4                  # hoặc 10.11 / 11.8
export VDB_HOST=127.0.0.1 VDB_USER=app VDB_DATABASE=notes VDB_SSL_CA=$PWD/certs/ca.pem
npm run db:migrate
npm run dev                                    # http://localhost:3000
curl -s localhost:3000/api/health
```

Kiểm thử: `npm test` (unit, không cần cơ sở dữ liệu) và `npm run test:integration` (cần cơ sở dữ liệu ở trên).

## Kết nối tới vDB MariaDB

Điền các giá trị lấy từ [cổng khách hàng](https://my.hitechcloud.vn) vào `.env.local` (xem
[`.env.example`](.env.example)):

```dotenv
VDB_HOST=<your-vdb-host>
VDB_PORT=3306
VDB_USER=<user>
VDB_PASSWORD=<password>
VDB_DATABASE=notes
VDB_SSL_CA=/path/to/vdb-ca.pem
VDB_REPLICA_HOST=<your-vdb-replica-host>   # tuỳ chọn
```

Tinh chỉnh tuỳ chọn: `VDB_POOL_SIZE` (mặc định 10), `VDB_CONNECT_TIMEOUT_MS` (5000),
`VDB_QUERY_TIMEOUT_MS` (10000). Giữ `VDB_POOL_SIZE × số instance máy chủ` dưới giới hạn kết nối của gói.

## API

| Route | |
|---|---|
| `GET /api/health` | `200 {"status":"ok","database":{"version","tls","readOnly","latencyMs"}}` hoặc `503` |
| `GET /api/notes?q=` | liệt kê hoặc tìm kiếm toàn văn (replica) |
| `POST /api/notes` | `{"title","body"}` → `201`; `422` khi dữ liệu không hợp lệ (primary) |

## Tìm kiếm tiếng Việt: collation làm gì

`utf8mb4_uca1400_vietnamese_ai_ci` bỏ qua dấu thanh và hoa thường nhưng coi `ă â đ ê ô ơ ư` là chữ cái
riêng: `ha nôi` tìm ra `Hà Nội`, `NGUYÊN THI HĂNG` tìm ra `Nguyễn Thị Hằng`, nhưng `pho` **không** tìm ra
`phở`. Muốn tìm hoàn toàn không dấu, dùng `utf8mb4_uca1400_ai_ci` cho cột đó. Nhiều âm tiết chỉ có hai
chữ nên máy chủ cần `innodb_ft_min_token_size=2` (trên vDB MariaDB, liên hệ bộ phận hỗ trợ để đặt).
Integration test khẳng định đúng các quy tắc này.

## Ghi chú

* `serverExternalPackages: ["mariadb"]` giữ driver ngoài bundle; route dùng driver khai báo
  `runtime = "nodejs"` (driver không chạy được trên Edge runtime).
* `server-only` ngăn `lib/db.ts` bị import vào client component.
* Pool tính theo tiến trình: nền tảng serverless khởi động nhiều instance có thể vượt giới hạn kết nối
  của máy chủ. Nên dùng máy chủ Node.js chạy lâu dài, đặt gần cơ sở dữ liệu.

## Liên quan

* [vdb-mariadb-snippets](https://github.com/hitechcloudvn/vdb-mariadb-snippets): mã kết nối bằng tám ngôn ngữ
* [vdb-mariadb-workshop](https://github.com/hitechcloudvn/vdb-mariadb-workshop): bài thực hành
* Công cụ AI chính thức của MariaDB (MCP và plugin cho agent): [mariadb/ai-plugins](https://github.com/mariadb/ai-plugins)

## Giấy phép

[Apache-2.0](LICENSE) © 2026 HiTechCloud
