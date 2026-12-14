// Modern readings of part II. Lines refer to the project's Thai Thu Lang transcription.
// Only exact major pairs at the listed branches qualify. No implication for other palaces.
type Pair = [palace:string, first:string, second:string, branches:number[], section:string, reading:string];
type PairPlacement = { palaceName: string; branchIndex: number; majorStars: readonly { name: string }[] };

export function matchDirectPairReading(place: PairPlacement, palaceName = place.palaceName) {
  if (place.majorStars.length !== 2) return undefined;
  const names = new Set(place.majorStars.map(star => star.name));
  return pairReadings.find(([palace, first, second, branches]) =>
    palace === palaceName && names.has(first) && names.has(second) && branches.includes(place.branchIndex));
}

export const pairReadings: readonly Pair[] = [
  ['Huynh Đệ', 'Tử Vi', 'Thiên Phủ', [2, 8], '15.2.1', 'Điều kiện riêng của anh chị em có thể khá thuận, nhưng chưa nói lên mức độ tương trợ.'], // ST-002, L13876
  ['Phu Thê', 'Tử Vi', 'Thiên Phủ', [2, 8], '14.7', 'Hai người có thể tìm được tiếng nói chung khi xây dựng cuộc sống lâu dài.'], // ST-003, L13353
  ['Tài Bạch', 'Tử Vi', 'Thiên Phủ', [2, 8], '12.1', 'Điểm đáng chú ý là khả năng quản lý tiền và nguồn lực chung.'], // ST-005, L11936
  ['Thiên Di', 'Tử Vi', 'Thiên Phủ', [2, 8], '10.7', 'Khi bước vào môi trường mới, bạn có thể gặp người sẵn lòng giúp đỡ.'], // ST-007, L11013
  ['Quan Lộc', 'Tử Vi', 'Thiên Phủ', [2, 8], '8.7', 'Bạn có thể có cơ hội được giao trách nhiệm và được công nhận.'], // ST-009, L10002
  ['Điền Trạch', 'Tử Vi', 'Thiên Phủ', [2, 8], '7.7', 'Có thể thuận lợi khi từng bước mở rộng nơi ở do mình gây dựng.'], // ST-010, L9319
  ['Phúc Đức', 'Tử Vi', 'Thiên Phủ', [2, 8], '6.1.1', 'Hoàn cảnh gia đình có thể tạo thêm cảm giác an tâm.'], // ST-011, L8002
  ['Phụ Mẫu', 'Tử Vi', 'Thiên Phủ', [2, 8], '5.2.1', 'Sự hỗ trợ vật chất từ cha mẹ là một điểm có thể trông cậy.'], // ST-012, L7488
  ['Phu Thê', 'Tử Vi', 'Phá Quân', [1, 7], '14.1', 'Hai người dễ thấy khó hòa hợp khi phải sống chung và chia sẻ quyết định hằng ngày.'], // ST-015, L13193
  ['Tử Tức', 'Tử Vi', 'Phá Quân', [1, 7], '13.2.1', 'Lựa chọn riêng của con có thể khác xa dự định của cha mẹ.'], // ST-016, L12581
  ['Tài Bạch', 'Tử Vi', 'Phá Quân', [1, 7], '12.1', 'Việc tạo nguồn thu có thể khó hơn lúc đầu và dễ hơn khi đã có nền tảng.'], // ST-017, L11942
  ['Thiên Di', 'Tử Vi', 'Phá Quân', [1, 7], '10.1', 'Ra ngoài làm việc có thể giúp bạn tìm được người hỗ trợ.'], // ST-019, L10873
  ['Quan Lộc', 'Tử Vi', 'Phá Quân', [1, 7], '8.1', 'Dù có thành tích, vị trí công việc vẫn có thể thay đổi nhiều lần.'], // ST-021, L9826
  ['Điền Trạch', 'Tử Vi', 'Phá Quân', [1, 7], '7.1', 'Nơi ở do mình gây dựng có thể khác xa nền tảng gia đình để lại.'], // ST-022, L9175
  ['Phúc Đức', 'Tử Vi', 'Phá Quân', [1, 7], '6.1.1', 'Khi rời quê lập nghiệp, bạn có thể phải tự lo nhiều việc.'], // ST-023, L8010
  ['Phụ Mẫu', 'Tử Vi', 'Phá Quân', [1, 7], '5.2.1', 'Gia đình có điều kiện vẫn có thể thường xuyên bất đồng.'], // ST-024, L7498
  ['Huynh Đệ', 'Tử Vi', 'Thất Sát', [5, 11], '15.2.1', 'Sự ổn định riêng của anh chị em chưa nói lên mức độ gắn bó.'], // ST-026, L13882
  ['Tử Tức', 'Tử Vi', 'Thất Sát', [5, 11], '13.2.1', 'Khi con sống xa, hai thế hệ có thể cần chủ động giữ liên lạc.'], // ST-028, L12577
  ['Tài Bạch', 'Tử Vi', 'Thất Sát', [5, 11], '12.1', 'Cơ hội có nguồn thu nhanh chưa nói lên khả năng giữ tiền.'], // ST-029, L11940
  ['Thiên Di', 'Tử Vi', 'Thất Sát', [5, 11], '10.13', 'Khi làm việc với người ngoài, bạn có thể được tin cậy và lắng nghe.'], // ST-031, L11157
  ['Quan Lộc', 'Tử Vi', 'Thất Sát', [5, 11], '8.1', 'Điểm nổi bật có thể là vai trò chỉ huy khi cần quyết định rõ ràng.'], // ST-033, L9824
  ['Điền Trạch', 'Tử Vi', 'Thất Sát', [5, 11], '7.1', 'Có tài sản gia đình để lại chưa chắc đã dễ giữ được lâu.'], // ST-034, L9171
  ['Phúc Đức', 'Tử Vi', 'Thất Sát', [5, 11], '6.1.1', 'Bạn có thể tìm được hướng đi riêng khi lập nghiệp xa quê.'], // ST-035, L8006
  ['Phụ Mẫu', 'Tử Vi', 'Thất Sát', [5, 11], '5.2.1', 'Dù có điều kiện vật chất, cha mẹ và con vẫn có thể khó đồng thuận.'], // ST-036, L7494
  ['Huynh Đệ', 'Tử Vi', 'Thiên Tướng', [4, 10], '15.2.1', 'Đông người trong nhà chưa chắc đã dễ thống nhất việc chung.'], // ST-038, L13878
  ['Phu Thê', 'Tử Vi', 'Thiên Tướng', [4, 10], '14.1', 'Ban đầu hai người có thể rất hợp nhau, về sau dễ va chạm khi cả hai đều giữ ý riêng.'], // ST-039, L13182
  ['Tài Bạch', 'Tử Vi', 'Thiên Tướng', [4, 10], '12.11', 'Khả năng dành dụm là điểm đáng chú ý bên cạnh việc tạo thu nhập.'], // ST-041, L12151
  ['Thiên Di', 'Tử Vi', 'Thiên Tướng', [4, 10], '10.11', 'Khi làm việc với người ngoài, bạn có thể được tín nhiệm.'], // ST-043, L11101
  ['Quan Lộc', 'Tử Vi', 'Thiên Tướng', [4, 10], '8.1', 'Bạn có thể tổ chức công việc tốt nhưng cần tránh quyết định thay người có trách nhiệm.'], // ST-045, L9820
  ['Điền Trạch', 'Tử Vi', 'Thiên Tướng', [4, 10], '7.10', 'Bạn có thể từng bước mở rộng phần nhà đất tự gây dựng.'], // ST-046, L9416
  ['Phúc Đức', 'Tử Vi', 'Thiên Tướng', [4, 10], '6.1.11', 'Sự gắn bó với họ hàng có thể là một nguồn động viên.'], // ST-047, L8291
  ['Phụ Mẫu', 'Tử Vi', 'Thiên Tướng', [4, 10], '5.2.1', 'Sự ổn định của cha mẹ có thể góp phần tạo không khí yên vui trong nhà.'], // ST-048, L7492
  ['Huynh Đệ', 'Thiên Cơ', 'Cự Môn', [3, 9], '15.2.6', 'Anh chị em có thể đều tự lập nhưng khác tính và khó nhường nhau.'], // ST-062, L13995
  ['Phu Thê', 'Thiên Cơ', 'Cự Môn', [3, 9], '14.6', 'Hai người đều có năng lực riêng, nhưng vội cam kết có thể khiến bất đồng khó giải quyết hơn.'], // ST-063, L13331
  ['Tài Bạch', 'Thiên Cơ', 'Cự Môn', [3, 9], '12.6', 'Bạn có thể tìm được nguồn thu trong môi trường cạnh tranh.'], // ST-065, L12042
  ['Thiên Di', 'Thiên Cơ', 'Cự Môn', [3, 9], '10.6', 'Ra ngoài có thể gặp người giúp đỡ nhưng cũng dễ vướng hiểu lầm.'], // ST-067, L10990
  ['Quan Lộc', 'Thiên Cơ', 'Cự Môn', [3, 9], '8.6', 'Bạn có thể phát huy năng lực ở nhiều loại công việc và duy trì vị trí lâu dài.'], // ST-069, L9984
  ['Phúc Đức', 'Thiên Cơ', 'Cự Môn', [3, 9], '6.1.6', 'Dù có chỗ dựa gia đình, những năm đầu tự lập vẫn có thể khó khăn.'], // ST-071, L8138
  ['Phụ Mẫu', 'Thiên Cơ', 'Cự Môn', [3, 9], '5.2.6', 'Khoảng cách với cha mẹ có thể làm thay đổi cách gia đình hỗ trợ nhau.'], // ST-072, L7622
  ['Huynh Đệ', 'Thiên Cơ', 'Thiên Lương', [4, 10], '15.2.6', 'Anh chị em có thể vừa tự lo được việc riêng vừa dễ bàn bạc với nhau.'], // ST-074, L13993
  ['Phu Thê', 'Thiên Cơ', 'Thiên Lương', [4, 10], '14.6', 'Quan hệ có thể tiến triển tự nhiên từ một mối quen biết sẵn có.'], // ST-075, L13327
  ['Tài Bạch', 'Thiên Cơ', 'Thiên Lương', [4, 10], '12.6', 'Việc tạo nguồn thu có thể tương đối thuận lợi khi có điều kiện phù hợp.'], // ST-077, L12040
  ['Thiên Di', 'Thiên Cơ', 'Thiên Lương', [4, 10], '10.6', 'Làm việc xa nhà có thể mở ra cơ hội gặp người hỗ trợ.'], // ST-079, L10986
  ['Quan Lộc', 'Thiên Cơ', 'Thiên Lương', [4, 10], '8.6', 'Khả năng đảm nhiệm nhiều loại công việc có thể giúp bạn tiến xa hơn.'], // ST-081, L9988
  ['Điền Trạch', 'Thiên Cơ', 'Thiên Lương', [4, 10], '7.6', 'Tự gây dựng là hướng nổi bật khi tính chuyện nhà cửa về lâu dài.'], // ST-082, L9293
  ['Phúc Đức', 'Thiên Cơ', 'Thiên Lương', [4, 10], '6.1.6', 'Nền tảng họ hàng có thể giúp bạn cảm thấy an tâm hơn.'], // ST-083, L8142
  ['Phụ Mẫu', 'Thiên Cơ', 'Thiên Lương', [4, 10], '5.2.6', 'Điều kiện vật chất của cha mẹ có thể là một chỗ dựa.'], // ST-084, L7620
  ['Huynh Đệ', 'Thái Dương', 'Thái Âm', [1, 7], '15.2.5', 'Dù từng người có điều kiện sống tốt, anh chị em vẫn có thể khó hòa hợp.'], // ST-086, L13981
  ['Phu Thê', 'Thái Dương', 'Thái Âm', [1, 7], '14.5', 'Nên dành thời gian tìm hiểu kỹ trước khi quyết định gắn bó lâu dài.'], // ST-087, L13313
  ['Thiên Di', 'Thái Dương', 'Thái Âm', [1, 7], '10.5', 'Môi trường bên ngoài có thể đem lại nhiều cơ hội hơn khi chỉ quanh quẩn ở nơi quen thuộc.'], // ST-091, L10973
  ['Điền Trạch', 'Thái Dương', 'Thái Âm', [1, 7], '7.5', 'Nơi ở có thể đến từ cả phần được để lại và phần tự gây dựng.'], // ST-094, L9281
  ['Phúc Đức', 'Thái Dương', 'Thái Âm', [1, 7], '6.1.5', 'Nền tảng gia đình có thể chưa đủ để giúp bạn vượt qua mọi trở ngại.'], // ST-095, L8116
  ['Phụ Mẫu', 'Thái Dương', 'Thái Âm', [1, 7], '5.2.5', 'Cha mẹ có thể khá giả mà vẫn khó thống nhất quan điểm.'], // ST-096, L7595
  ['Huynh Đệ', 'Vũ Khúc', 'Thiên Phủ', [0, 6], '15.2.4', 'Điều kiện sống của từng người có thể khá thuận, chưa đủ để suy ra mức độ thân thiết.'], // ST-110, L13949
  ['Phu Thê', 'Vũ Khúc', 'Thiên Phủ', [0, 6], '14.4', 'Hai người có thể cùng xây dựng nền tảng vật chất tốt mà vẫn bất đồng trong sinh hoạt.'], // ST-111, L13268
  ['Tài Bạch', 'Vũ Khúc', 'Thiên Phủ', [0, 6], '12.4', 'Điểm đáng chú ý là khả năng giữ lại phần đã kiếm được.'], // ST-113, L12006
  ['Quan Lộc', 'Vũ Khúc', 'Thiên Phủ', [0, 6], '8.4', 'Bạn có thể có cơ hội được giao vai trò quan trọng khá bất ngờ.'], // ST-117, L9901
  ['Điền Trạch', 'Vũ Khúc', 'Thiên Phủ', [0, 6], '7.4', 'Khả năng duy trì phần gia đình để lại là một điểm đáng chú ý.'], // ST-118, L9243
  ['Phúc Đức', 'Vũ Khúc', 'Thiên Phủ', [0, 6], '6.1.4', 'Điều kiện sống của họ hàng có thể đem lại cảm giác an tâm.'], // ST-119, L8088
  ['Phụ Mẫu', 'Vũ Khúc', 'Thiên Phủ', [0, 6], '5.2.4', 'Cha mẹ có thể có nền tảng vật chất tương đối ổn định.'], // ST-120, L7568
  ['Huynh Đệ', 'Vũ Khúc', 'Tham Lang', [1, 7], '15.2.4', 'Anh chị em có thể sớm sống xa nhau dù về sau từng người đều ổn định.'], // ST-122, L13953
  ['Phu Thê', 'Vũ Khúc', 'Tham Lang', [1, 7], '14.4', 'Hai người có thể cần thêm thời gian để hiểu khác biệt trước khi gắn bó.'], // ST-123, L13276
  ['Tài Bạch', 'Vũ Khúc', 'Tham Lang', [1, 7], '12.4', 'Khả năng tích lũy có thể rõ hơn khi đã qua giai đoạn đầu lập nghiệp.'], // ST-125, L12010
  ['Thiên Di', 'Vũ Khúc', 'Tham Lang', [1, 7], '10.4', 'Khi mở rộng làm ăn, bạn có thể gặp cạnh tranh mạnh trước khi tìm được chỗ đứng.'], // ST-127, L10949
  ['Quan Lộc', 'Vũ Khúc', 'Tham Lang', [1, 7], '8.4', 'Kinh doanh là một hướng có thể giúp bạn phát huy năng lực.'], // ST-129, L9917
  ['Điền Trạch', 'Vũ Khúc', 'Tham Lang', [1, 7], '7.4', 'Phần gia đình để lại có thể chỉ là điểm khởi đầu khi tính chuyện nơi ở.'], // ST-130, L9251
  ['Phúc Đức', 'Vũ Khúc', 'Tham Lang', [1, 7], '6.1.9', 'Cảm giác an tâm có thể rõ hơn khi cuộc sống dần ổn định về sau.'], // ST-131, L8240
  ['Phụ Mẫu', 'Vũ Khúc', 'Tham Lang', [1, 7], '5.2.4', 'Cha mẹ có thể hỗ trợ về vật chất nhưng vẫn khó đồng thuận với con.'], // ST-132, L7572
  ['Huynh Đệ', 'Liêm Trinh', 'Thất Sát', [1, 7], '15.2.2', 'Khi chia sẻ trách nhiệm gia đình, anh chị em có thể dễ bất đồng.'], // ST-134, L13904
  ['Phu Thê', 'Liêm Trinh', 'Thất Sát', [1, 7], '14.2', 'Nếu cam kết quá sớm, hai người có thể khó dung hòa những khác biệt trong cuộc sống chung.'], // ST-135, L13220
  ['Tài Bạch', 'Liêm Trinh', 'Thất Sát', [1, 7], '12.2', 'Cơ hội kiếm tiền lúc biến động cũng có thể kéo theo rủi ro.'], // ST-137, L11958
  ['Thiên Di', 'Liêm Trinh', 'Thất Sát', [1, 7], '10.2', 'Khi đi xa, hãy dành thời gian chuẩn bị cho những tình huống ngoài dự tính.'], // ST-139, L10898
  ['Quan Lộc', 'Liêm Trinh', 'Thất Sát', [1, 7], '8.2', 'Cơ hội thăng tiến nhanh có thể đi cùng những lần thay đổi vị trí bất ngờ.'], // ST-141, L9846
  ['Điền Trạch', 'Liêm Trinh', 'Thất Sát', [1, 7], '7.2', 'Việc tự gây dựng nơi ở có thể trải qua nhiều thay đổi trước khi ổn định.'], // ST-142, L9193
  ['Phúc Đức', 'Liêm Trinh', 'Thất Sát', [1, 7], '6.1.2', 'Khi lập nghiệp xa quê, bạn có thể cần tự tạo thêm chỗ dựa.'], // ST-143, L8036
  ['Phụ Mẫu', 'Liêm Trinh', 'Thất Sát', [1, 7], '5.2.2', 'Khi hoàn cảnh gia đình thay đổi, bạn có thể có ít thời gian gần cha mẹ hơn.'], // ST-144, L7520
];
