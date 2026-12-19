# `@vanmenh/kb/almanac` — Kho Lịch Vạn Niên (offline corpus)

Corpus lịch pháp dân gian 100 năm **01/01/1930 → 31/12/2029**, trích xuất từ cơ sở dữ liệu
offline của ứng dụng *Lịch Vạn Niên 2027* (`com.hdviet.lichvannien.tuvi209` v1.5.3.3) bằng
`tools/lvn-extract/extract_lvn.py`. Không cần mạng, không cần tài khoản, không có gate.

## Nội dung

| File | Số lượng | Ghi chú |
|---|---|---|
| `data/days/<year>.json` | 100 file · 36.525 ngày | mỗi ngày: thứ, âm lịch, can chi ngày/tháng/năm, hoàng đạo, giờ hoàng/hắc đạo, hướng xuất hành, tuổi xung khắc, sao tốt/xấu, nên/không nên làm |
| `data/van-khan.json` | 95 | văn khấn (11 nhóm: Tết Nguyên Đán, rằm, cúng tổ tiên, khai trương…) — thân bài dạng đoạn văn |
| `data/ngay-le.json` | 16 | ngày lễ/tiết âm lịch + ý nghĩa + `vanKhanId` |
| `data/tuvi-tron-doi.json` | 120 | 60 tuổi (can chi) × 2 giới: thơ luận trọn đời + “tử vi 2015” (màu, số, hoa may mắn) |
| `data/sao.json` | 9 | mô tả sao / giải hạn |
| `data/mbti.json` | 16 loại + 40 + 70 câu | hồ sơ MBTI + hai ngân hàng câu hỏi |
| `data/boi-phuong-dong.json` | 24 | theo tuổi |
| `data/boi-phuong-tay.json` | 24 | theo ngày sinh |
| `data/danh-ngon.json` | 4.035 | danh ngôn + tác giả |
| `data/special-day.json` | 30 | ngày cố định dương lịch/âm lịch |
| `data/cities.json` | 63 | tỉnh/thành |
| `data/_meta.json` | — | nguồn, SHA-256 của APK và DB, bảng đếm |

Mọi text đã chuẩn hoá **NFC** (nguồn dùng NFD) — xem `validate.mjs`.

## Dùng trong code

```ts
import { canChiForYear, findTuviTronDoi } from '@vanmenh/kb/almanac';

canChiForYear(1990); // 'Canh Ngọ'
```

Trình đọc có sẵn cho phía server (`api/_lib/almanac.ts`): `buildAlmanacDay('2026-02-17')`,
`buildTuviTronDoi(1990, 1)`, `loadVanKhan()`, …

## HTTP (`/api/almanac`, rewrite → `/api/calendar/convert?almanac=1`)

| Truy vấn | Kết quả |
|---|---|
| `GET /api/almanac?date=2026-01-01` | 1 ngày đầy đủ + lễ âm lịch/sự kiện dương lịch trùng ngày |
| `GET /api/almanac?action=meta` | khoảng năm, danh sách action |
| `GET /api/almanac?action=van-khan` | danh sách 95 văn khấn + nhóm |
| `GET /api/almanac?action=van-khan&id=LTND1` | thân bài |
| `GET /api/almanac?action=ngay-le` / `special-day` / `cities` / `sao` | bảng tĩnh |
| `GET /api/almanac?action=tuvi-tron-doi&year=1990&gender=1` | thơ + may mắn (1 = nam, 0 = nữ) |
| `GET /api/almanac?action=tuvi-tron-doi&canChi=Canh%20Ng%E1%BB%8D` | tra theo can chi |
| `GET /api/almanac?action=mbti&type=INTJ` | hồ sơ MBTI |
| `GET /api/almanac?action=danh-ngon&limit=20&offset=0` | danh ngôn phân trang |

Route này được nhúng vào `api/calendar/convert.ts` (nhánh GET) để **không vượt ngân sách 12
serverless function** đang được `tests/server/api-handlers.test.ts` giám sát.

## Kiểm tra

```bash
node kb/almanac/validate.mjs                       # shape + đếm + liền mạch ngày + NFC
npx vitest run --config vitest.server.config.ts tests/server/almanac.test.ts
python ../../tools/lvn-extract/extract_lvn.py --apk <lvn.apk> --out kb/almanac/data   # tái tạo
```

## Nguồn & giấy phép

Dữ liệu lịch pháp dân gian (can chi, hoàng đạo, sao tốt/xấu, văn khấn, ngày lễ) — nội dung
truyền thống, phiên bản số hoá đọc từ APK đã cài trên máy của chủ dự án; không có PII, không
có tài sản nhãn hiệu. Ảnh/theme trả phí của app gốc **không** được trích xuất.
