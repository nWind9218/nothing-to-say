# Lịch sử phát triển Nothing to Say

## Chưa phát hành

- Khởi tạo kho mã và README cho game lái xuồng hai người.
- Đăng ký đặc tả kỹ thuật và sổ tay thuật ngữ làm nguồn active trong [danh mục tài liệu](docs/README.md). Thêm hướng dẫn cho coding agent qua [AGENTS.md](AGENTS.md).
- Yêu cầu mỗi commit thay đổi dự án cập nhật changelog và kiểm tra changelog trước khi push.

## Đặc tả v0.5 · 2026-12-22

- Mốc bàn giao đặc tả được ghi trong artifact. Các quyết định chờ duyệt được ghi tại các mục tương ứng trong tài liệu. Đây là phiên bản tài liệu thiết kế.

## Ý tưởng ban đầu

Ghi chú lịch sử từ bản nháp của chủ dự án. Tra quy tắc hiện hành trong [danh mục tài liệu](docs/README.md).

- **Vai điều hướng.** Hover để đổi hướng. Click trái theo hướng để lái mũi xuồng. Giữ chuột phải để giơ mái chèo chống. Giữ chuột phải và click trái để đẩy xuồng từ một điểm tựa.
- **Vai điều tốc.** Hover để đổi hướng. Giữ chuột trái để dìm chân vịt và thả để nhấc lên. Giữ chuột phải để tăng ga và thả để giảm ga. Khi chết máy, giữ chuột phải và giật chuột mạnh để nạp thanh khởi động. Mốc ý tưởng là bốn cú đủ lực, với tiến độ cộng dồn qua các lần giật.
- **Chết máy.** Tác động và cách sử dụng của người chơi dẫn tới chết máy, chẳng hạn giữ ga quá lâu làm quá nhiệt. Có tiếng lọc xọc báo trước khoảng một giây.
- **Tình huống trên sông.** Dòng nước, gió, mưa, sóng và dòng ngang ở ống xả. Đá ngầm, vật cản động, đàn vịt, trâu ngầm và xoáy ở khúc cua có thể làm hỏng chuyến đi. Vùng tăng tốc còn cần định nghĩa. Bèo lục bình, bè chuối và lưới cá nhỏ nằm ngoài nhóm ảnh hưởng đến thất bại.
- **Khách du lịch.** Khách sợ nước bẩn và lắc lư kiểu ragdoll. Rung lắc mạnh có thể làm khách rớt hẳn hoặc bám mép xuồng trong tư thế gây cười. Khách đang bám có thể leo lên lại khi tới vùng nước lặng ở checkpoint và sẽ la nếu xuồng đi quá nhanh.
- **Thất bại và hư hại được bàn tới.** Làm rớt khách, tông mạnh làm vỡ xuồng, mắc trong xoáy hoặc bị xoáy hất bay, tông chết vịt, mắc cạn khi từ 60% diện tích xuồng lên bờ cát, và làm khách nổi giận do bị bẩn hoặc bị phớt lờ. Mái chèo có thể gãy khi chống ở tốc độ cao, khiến xuồng chỉ còn máy đẩy. Dưới ngưỡng mắc cạn, người điều hướng có thể dùng mái chèo để đẩy xuồng ra.
