import csv
from pathlib import Path

root=Path('docs/project')
with (root/'tan-bien-locator-status-2026-12-15.csv').open(encoding='utf8',newline='') as f:
    rows=list(csv.DictReader(f))
assert len(rows)==973

# Each entry describes a selected condition actually checked against the source;
# it does not certify every statement in that section.
conditions={
'8.1':('Tử Vi đơn thủ Tý','câu Ngọ đồng thời dùng đơn thủ và Phủ đồng cung; cần đối chiếu dị bản'),
'8.2':('Liêm Trinh gặp Thất Sát đồng cung','nguồn không ghi riêng Sửu/Mùi ở câu này; ứng dụng giới hạn theo lá số và độ sáng'),
'8.3':('Thiên Đồng đơn thủ Mão hoặc Tỵ/Hợi','runtime chỉ kiểm nhánh Tỵ/Hợi; còn các chi và tổ hợp khác'),
'8.4':('Vũ Khúc đơn thủ Thìn/Tuất','còn các tổ hợp khác'),
'8.5':('Thái Dương và Cự Môn đồng cung tại Dần','nguồn lặp nhánh đơn thủ Tý với kết quả khác; cần kiểm dị bản'),
'8.6':('Thiên Cơ đơn thủ Tỵ/Ngọ/Mùi','còn các chi và tổ hợp khác'),
'8.7':('Thiên Phủ đơn thủ Tỵ/Hợi','còn các chi và tổ hợp khác'),
'8.8':('Thái Âm đơn thủ Dậu/Hợi','cuối mục ghi Nguyệt đồng cung với Nguyệt; cần kiểm dị bản'),
'8.9':('Tham Lang đơn thủ Thìn/Tuất','còn các chi và tổ hợp khác'),
'8.10':('Cự Môn đơn thủ Tý/Ngọ','còn các chi và tổ hợp khác'),
'8.11':('Thiên Tướng đơn thủ Sửu/Mùi hoặc Tỵ/Hợi','độ sáng đối chiếu II.3.11; còn các chi và tổ hợp khác'),
'8.12':('Thiên Lương đơn thủ Sửu/Mùi','đã tích hợp offline nhánh Sửu/Mùi; còn các chi và tổ hợp khác'),
'8.13':('Thất Sát đơn thủ Dần/Thân hoặc Tý/Ngọ','độ sáng đối chiếu II.3.13; không suy đơn thủ Sửu/Mùi'),
'8.14@10197':('Phá Quân đơn thủ Tý/Ngọ','còn các chi và tổ hợp khác; số mục in trùng'),
'8.14@10224':('Sát tinh phân nhóm theo độ sáng và nhóm chính tinh','chưa định nghĩa đầy đủ phân loại sao và điều kiện hội hợp'),
'8.15':('Xương, Khúc tại Quan Lộc','nguồn không chỉ rõ phải đồng cung; ứng dụng yêu cầu cả hai trực tiếp'),
'8.16':('Khôi, Việt; thêm nhiều sao sáng cho nhánh bổ sung','chưa xác định số lượng và quan hệ hội hợp'),
'8.17':('Tả, Hữu tại Quan Lộc','ứng dụng đang yêu cầu cả hai trực tiếp; nguồn không nêu rõ quan hệ'),
'8.18':('Lộc Tồn tại Quan Lộc','còn các ảnh hưởng cùng cung; không bảo đảm chức vị'),
'8.19':('Kỵ; nhánh Nhật, Nguyệt đồng cung Sửu/Mùi','không áp nhánh đặc biệt khi thiếu một sao trực tiếp'),
'8.20':('Khoa, Quyền, Lộc tại Quan Lộc','chưa xác định nguồn yêu cầu một hay đủ ba yếu tố'),
'8.21':('Khốc, Hư; phân nhánh theo tính chất sáng/tối','chưa chuẩn hóa phân loại và quan hệ sao'),
'8.22':('Thiên Mã tại Quan Lộc','không dự đoán nghề cụ thể'),
'8.23':('Tham và Xương hoặc Khúc đồng cung Hợi/Tý','cần giữ hai phương án và cùng cung'),
'8.24':('Cự, Đồng, Hình','nguồn không nói rõ quan hệ vị trí trong tiêu đề'),
'8.25':('Đồng, Âm, Kình đồng cung tại Ngọ','không suy chung từ một sao'),
'8.26':('Cơ, Nguyệt đồng cung; Tả, Hữu hội hợp','chưa chứng minh quan hệ hội hợp và giới hạn câu giới tính'),
'8.27':('Cơ, Nguyệt, Đồng, Lương tại Dần/Thân/Thìn/Tuất; thêm Xương, Khúc, Tả, Hữu','cần kiểm chính xác quan hệ giữa các nhóm'),
'8.28':('Cơ, Nguyệt, Đồng, Lương và các sao phụ được liệt kê','chưa xác minh đủ tất cả quan hệ sao'),
'8.29':('Thất Sát tọa thủ Dần/Thân gặp Hóa Quyền đồng cung','đã tích hợp offline nhánh Dần/Thân; còn biến thể khác và chưa có bằng chứng payload tính thật'),
'8.30':('Lộc và Mã','cần phân biệt loại Lộc và quan hệ vị trí'),
'8.31':('Kiếp, Hư, Hao, Quyền','chưa chuẩn hóa tên Hao và quan hệ'),
'8.32':('Kình, Lực đồng cung','không dùng sao mượn làm đồng cung'),
'8.33':('Kình tọa Tứ Mộ gặp Mã','cần xác định quan hệ gặp và sao Mã'),
'8.34':('Tuế, Hổ, Phù, Xương, Khúc','chưa xác minh mọi quan hệ và tên Phù'),
'8.35':('Xương, Khúc, Tấu, Long, Phượng','cần xác minh quan hệ các sao'),
'8.36':('Hồng, Đào, Riêu, Tấu, Cơ, Vũ','cần xác minh đủ quan hệ và tránh gán nghề chắc chắn'),
'8.37':('Tướng, Tấu, Phù; Mệnh có Tả, Hữu tọa','cần xét thêm cung Mệnh và đúng quan hệ'),
'8.38':('Binh, Hình, Tướng, Ấn','cần xác minh từng tên sao và quan hệ'),
'8.39':('Hổ, Tấu đồng cung','ứng dụng xét Bạch Hổ và Tấu Thư trực tiếp'),
'8.40':('Hình, Riêu, Y','cần xác minh nhóm và quan hệ'),
'8.41':('Mã, Hỏa, Linh','cần xác minh nhóm và quan hệ'),
'8.42':('Thai, Tọa, Đào, Hồng','cần xác minh nhóm và quan hệ'),
'8.43':('Đào, Hồng tọa tại Tý; tuổi Tý/Dậu','cần tuổi và tránh dự đoán tuổi thọ'),
'8.44':('Lương và Phá đồng cung; nguồn nêu hai khả năng của Phá','không gộp Phá Toái và Phá Quân'),
'8.45':('vô chính diệu; xét đối cung, Tuần/Triệt và Nhật–Nguyệt','cần phân biệt sao mượn và điều kiện chiếu'),
'14.1':('Tử Vi đơn thủ Tý','câu Ngọ đồng thời nêu đơn thủ và Phủ đồng cung; cần kiểm dị bản'),
'14.2':('Liêm Trinh và Thất Sát đồng cung','còn các cặp khác; không suy Sát đơn thủ Sửu/Mùi'),
'14.3':('Thiên Đồng đơn thủ Mão','đã tích hợp offline nhánh Mão; còn các chi và tổ hợp khác'),
'14.4':('Vũ Khúc và Thiên Phủ đồng cung','còn các cặp khác'),
'14.5':('Thái Dương đơn thủ Mão/Thìn/Tỵ/Ngọ','không suy chi khác'),
'14.6':('Thiên Cơ và Thiên Lương đồng cung','còn các chi và tổ hợp khác'),
'14.7':('Thiên Phủ đơn thủ Tỵ/Hợi; đối chiếu Sửu/Mùi/Mão/Dậu','không coi hai nhóm chi đồng nghĩa'),
'14.8':('Thái Âm đơn thủ Dậu/Tuất/Hợi','đã tích hợp offline ba chi; còn các chi và tổ hợp khác'),
'14.9':('Tham Lang đơn thủ Thìn/Tuất','còn các chi và tổ hợp khác'),
'14.10':('Cự Môn đơn thủ Tý/Ngọ/Hợi','còn các chi và tổ hợp khác'),
'14.11':('Thiên Tướng đơn thủ Tỵ/Hợi/Sửu/Mùi','còn các cặp và nhánh giới tính khác'),
'14.12':('Thiên Lương và Thái Dương đồng cung Mão/Dậu','nguồn lặp Tỵ trong hai nhánh đơn thủ khác nhau'),
'14.13':('Thất Sát đơn thủ Dần/Thân, Tý/Ngọ hoặc Thìn/Tuất; Liêm đồng cung là nhánh khác','runtime mới chỉ nhánh Dần/Thân; không có câu Sát đơn thủ Sửu/Mùi; Liêm đồng cung dẫn 14.2'),
'14.14@13549':('Phá Quân đơn thủ Tý/Ngọ','số mục in trùng với mục Sát Tinh'),
'14.14@13576':('Sát tinh; phân nhóm sao sáng/tối','chưa định lượng nhóm sao và quan hệ'),
'14.16':('Xương, Khúc tại Phu Thê','ứng dụng yêu cầu cả hai trực tiếp; các câu theo giới tính chưa áp'),
'14.17':('Khôi, Việt; các câu phân theo giới tính','chưa xác minh điều kiện đồng cung và không suy thuộc tính bạn đời'),
'14.18':('Tả, Hữu; phân nhánh nhiều sao sáng/tối','chưa định lượng nhóm sao và quan hệ'),
'14.19':('Hóa Lộc; câu phân theo giới tính','không suy tài sản của bạn đời'),
'14.20':('Hóa Quyền; câu phân theo giới tính','không suy quan hệ quyền lực'),
'14.21':('Hóa Khoa; câu phân theo giới tính','không suy học thức bạn đời'),
'14.22':('Hóa Kỵ tại Phu Thê','một yếu tố không quyết định quan hệ'),
'14.23':('Lộc Tồn tại Phu Thê','không ấn định tuổi hoặc bảo đảm quan hệ'),
'14.24':('Thiên Mã tại Phu Thê','không ấn định địa điểm hay thời điểm gặp'),
'14.25':('Thái Tuế tại Phu Thê','đã tích hợp offline một sao trực tiếp; còn lớp diễn giải và yếu tố đi kèm chưa đủ'),
'14.26':('Phục Binh tại Phu Thê','không xác nhận lịch sử gặp gỡ'),
'14.27':('Tướng Quân; câu tiếp nối mục trước và phân giới tính','cần làm rõ tham chiếu về mục trước'),
'14.28':('Quang, Quý; đối tên Ân Quang và Thiên Quý tại II 3.35','runtime bảo thủ yêu cầu hai sao trực tiếp; nguồn không xác định rõ quan hệ'),
'14.29':('Song Hao; nhánh thêm nhiều sao tối','chưa định nghĩa nhóm và số lượng sao'),
'14.30':('Cô, Quả','đã tích hợp offline khi cả Cô Thần và Quả Tú cùng trực tiếp tại Phu Thê; tránh dự báo chia ly; chưa có bằng chứng tính thật'),
'14.31':('Đào, Hồng; biến thể thêm nhiều sao tối','chưa định lượng nhóm sao; không gán ngoại tình'),
'14.32':('Đẩu Quân; nhiều sao sáng/tối','chưa định lượng nhóm và số lượng sao'),
'14.33':('Thiên Riêu tại Phu Thê','không dùng nhận xét đạo đức áp vào người thật'),
'14.34':('Tuần hoặc Triệt án ngữ Phu Thê','không suy số lần hôn phối'),
'14.35':('Phá Quân và Tuần/Triệt án ngữ','không suy số lần hôn phối'),
'14.36':('Cự, Hỏa, Linh','chưa xác minh quan hệ sao'),
'14.37':('Phu Quân có Cự, Kỵ; Mệnh có nhóm sao; Tử Tức có Tràng Sinh','cần ba cung và không suy số chồng/con'),
'14.38':('Tham và Sát tinh','chưa xác định nhóm và không suy hành vi gây hại'),
'14.39':('Thiên Tướng, Đào, Hồng đồng cung','cần cả ba trực tiếp; không suy nhân thân bạn đời'),
'14.40':('Tham, Đà đồng cung','không gán hành vi người phối ngẫu'),
'14.41':('Sát, Đà, Riêu, Dưỡng, Linh, Hỏa','không dự báo hành vi bạo lực'),
'14.42':('Kiếp, Kỵ','không dự báo hành vi gây hại'),
'14.43':('Kỵ, Đà, Hồng, Đào','không gán ngoại tình'),
'14.44':('Kỵ, Riêu','không gán hành vi người phối ngẫu'),
'14.45':('Kỵ, Phục cung chiếu','cần xác minh cung chiếu, không suy đồng cung'),
'14.46':('Lộc, Hồng đồng cung','cần xác định loại Lộc; không suy tài sản'),
'14.47':('Lộc, Phượng, Long','cần xác định loại Lộc và quan hệ sao'),
'14.48':('Lộc, Mã, Thanh Long','cần xác định loại Lộc và quan hệ sao'),
'14.49':('Đào Hoa, Thai đồng cung hoặc xung chiếu','hai quan hệ khác nhau; không suy con riêng'),
'14.50':('Đào, Hồng, Cái','không gán hành vi hay dự đoán ly hôn'),
'14.51':('Hồng, Đào, Kỵ','không suy lịch sử quan hệ'),
'14.52':('Đào, Riêu','không gán ngoại tình'),
'14.53':('Mộc, Cái','cần xác định tên Mộc; không gán hành vi'),
'14.54':('Đào, Hồng, Tả, Hữu; câu phân giới tính','không suy số bạn đời'),
}

old_browser={
'8.2':'real_synthetic_career_liem_sat', '8.11':'real_synthetic_career_thien_tuong',
'8.13':'real_synthetic_sat_career_browser', '8.15':'real_synthetic_pair_and_controlled', '8.19':'controlled_ky', '8.22':'real_synthetic_ma',
'14.2':'real_synthetic_relationship_liem_sat','14.16':'real_synthetic_pair_and_controlled','14.22':'controlled_ky','14.24':'real_synthetic_ma',
}
outcome_codes={
'8.1':'cong_danh_binh_thuong','8.2':'thang_giang_va_lua_chon_nghe','8.3':'doi_viec_va_di_chuyen',
'8.4':'vo_nghiep_kinh_doanh','8.5':'hinh_luat_luan_ly','8.6':'ky_nghe_may_moc','8.7':'cong_danh_ben_vung',
'8.8':'cong_danh_som','8.9':'vo_nghiep_kinh_doanh','8.10':'dien_dat_to_chuc','8.11':'da_nang_hoac_chuyen_mon',
'8.12':'y_duoc_su_pham','8.13':'viec_kho_va_tro_ngai','8.14@10197':'viec_kho_vi_tri_thay_doi',
'8.14@10224':'vi_tri_theo_nhom_sao_va_do_sang','8.15':'van_chuong_va_cong_danh','8.16':'danh_chuc_va_quan_ly',
'8.17':'nguoi_ho_tro_nghe','8.18':'to_chuc_va_danh_tai','8.19':'tro_ngai_va_ngoai_le','8.20':'danh_tai_quyen',
'8.21':'phan_tich_va_bien_the_do_sang','8.22':'cong_viec_luu_dong','8.23':'danh_tai','8.24':'nguoi_tren_ho_tro',
'8.25':'quan_su_bien_thuy','8.26':'nghe_theo_gioi_tinh','8.27':'y_duoc_su_pham','8.28':'y_duoc',
'8.29':'danh_chuc_quyen_han','8.30':'di_chuyen_va_tai_loc','8.31':'tro_ngai_va_can_tro','8.32':'cong_suc_khong_duoc_ghi_nhan',
'8.33':'quan_su_noi_xa','8.34':'tranh_bien_va_nghe','8.35':'van_nghe','8.36':'bieu_dien',
'8.37':'nghe_ton_giao_huyen_thuat','8.38':'hanh_chinh_quan_su','8.39':'van_chuong_ngoai_ngu','8.40':'y_duoc_bao_chi',
'8.41':'co_khi_van_tai','8.42':'cong_danh_som','8.43':'cong_danh_va_tuoi_tho','8.44':'quan_su_quyen_han',
'8.45':'cong_danh_va_ngoai_le',
'14.1':'quan_he_binh_thuong','14.2':'bat_hoa_va_thoi_diem_cam_ket','14.3':'thoi_diem_va_hoa_hop',
'14.4':'bat_dong_va_tai_chinh','14.5':'hoa_hop','14.6':'quen_biet_va_hoa_hop','14.7':'hoa_hop_va_bat_dong_theo_chi',
'14.8':'hoa_hop','14.9':'ghen_tuong_va_thoi_diem','14.10':'hoa_hop_va_bat_dong','14.11':'thoi_diem_va_hoa_hop',
'14.12':'quan_he_theo_chi','14.13':'bat_dong_va_thoi_diem_theo_chi','14.14@13549':'thoi_diem_va_xa_cach',
'14.14@13576':'bat_dong_theo_nhom_sao','14.16':'hoc_thuc_va_hoa_hop','14.17':'hoc_thuc_vi_the_theo_gioi_tinh',
'14.18':'hoa_hop_theo_nhom_sao','14.19':'tai_san_ban_doi','14.20':'vai_tro_va_vi_the','14.21':'hoc_thuc_va_vi_the',
'14.22':'bat_dong','14.23':'thoi_diem_va_bat_dong','14.24':'noi_gap_go','14.25':'xich_mich','14.26':'quen_biet_truoc',
'14.27':'quen_biet_va_quyen_luc_theo_gioi_tinh','14.28':'tinh_nghia','14.29':'hon_phoi_va_nhom_sao',
'14.30':'bat_dong_xa_cach','14.31':'ket_hon_va_bien_the_nhom_sao','14.32':'hoa_hop_theo_nhom_sao',
'14.33':'nhan_xet_dao_duc','14.34':'thoi_diem_va_xa_cach','14.35':'so_lan_hon_phoi','14.36':'kho_ket_doi',
'14.37':'so_ban_doi_va_con','14.38':'gay_hai','14.39':'dac_diem_ban_doi','14.40':'hanh_vi_ban_doi',
'14.41':'bao_luc','14.42':'gay_hai','14.43':'lua_doi_ngoai_tinh','14.44':'ngoai_tinh','14.45':'xich_mich',
'14.46':'tai_san_ban_doi','14.47':'tai_san_ban_doi','14.48':'gap_xa_va_hoa_hop','14.49':'di_lai_va_con_rieng',
'14.50':'ly_hon','14.51':'tai_hon','14.52':'ngoai_tinh','14.53':'hanh_vi_ban_doi','14.54':'so_ban_doi',
}
assert set(outcome_codes)==set(conditions)
old_partial={
'8.1':'pair_readings_tu_vi_with_pha_quan_or_sat_or_tuong',
'8.4':'pair_readings_vu_khuc_with_thien_phu_or_tham','8.5':'shared_sun_gate_or_sun_moon',
'8.6':'shared_moon_plan_dan_and_pair_readings','8.7':'pair_readings_tu_vi_thien_phu',
'8.9':'shared_single_tham','8.10':'shared_single_cu_mon',
'8.14@10197':'shared_single_pha_quan','8.17':'shared_auxiliary_direct_pair',
'8.20':'shared_auxiliary_three_transforms','8.23':'shared_auxiliary_tham_xuong_or_khuc',
'8.24':'shared_auxiliary_cu_dong_hinh','8.25':'shared_direct_dong_am_kinh_ngo',
'8.27':'shared_linked_four_stars_and_companions','8.28':'shared_linked_multiple_stars',
'8.32':'shared_direct_kinh_luc','8.34':'shared_auxiliary_five_stars','8.35':'shared_auxiliary_five_stars',
'8.36':'shared_linked_six_stars','8.40':'shared_auxiliary_hinh_rieu_y','8.41':'shared_auxiliary_ma_hoa_linh',
'8.42':'shared_auxiliary_thai_toa_dao_hong','8.45':'shared_empty_with_tuan_or_triet',
'14.1':'relationship_pair_tu_vi_with_pha_quan_or_tuong',
'14.4':'relationship_pair_vu_khuc_with_thien_phu_or_tham',
'14.5':'relationship_pair_sun_moon_and_shared_sun_gate','14.6':'relationship_pairs_and_shared_moon_plan',
'14.7':'relationship_pair_tu_vi_thien_phu','14.9':'shared_single_tham',
'14.10':'shared_single_cu_mon','14.11':'reviewed_topic_direct',
'14.14@13549':'shared_single_pha_quan','14.34':'shared_tuan_or_triet',
'14.35':'shared_pha_quan_with_tuan_or_triet','14.36':'shared_cu_hoa_linh',
'14.39':'shared_auxiliary_tuong_dao_hong','14.43':'shared_auxiliary_ky_da_hong_dao',
'14.48':'shared_auxiliary_loc_ma_thanh_long',
}
new={'8.3':'dong_ti_hoi_controlled_browser_only','14.13':'sat_dan_than_real_and_controlled_browser','14.28':'quang_quy_real_and_controlled_browser',
     '8.18':'loc_ton_career_real_synthetic','8.39':'bach_ho_tau_thu_career_real_and_controlled',
     '14.23':'loc_ton_relationship_real_synthetic','14.26':'phuc_binh_relationship_real_synthetic'}
batch4={'8.12':'offline_synthetic_condition_batch4','8.29':'offline_synthetic_condition_batch4',
        '14.3':'offline_synthetic_condition_batch4','14.8':'offline_synthetic_condition_batch4',
        '14.25':'offline_synthetic_condition_batch4','14.30':'offline_synthetic_condition_batch4'}
chapter=[]
for row in rows:
    if row['part']!='2' or row['chapter'] not in ('8','14') or row['source_status']!='heading_present':continue
    section=row['section']; key=section+'@'+row['line_start'] if section in ('8.14','14.14') else section
    structural=row['level']=='1'
    condition,barrier=conditions.get(key,('','chưa tách điều kiện từ nội dung'))
    if structural: status='locator_cau_truc'; role='loi_dan_chuong'; evidence='none'
    elif section in new: status='co_doi_chung_browser'; role='nhan_dinh_la_so_goc'; evidence=new[section]
    elif section in batch4: status='co_tich_hop_mot_phan'; role='nhan_dinh_la_so_goc'; evidence=batch4[section]
    elif section in old_browser and key not in ('8.14@10197','8.14@10224','14.14@13549','14.14@13576'):
        status='co_doi_chung_browser' if not old_browser[section].endswith('pending_browser') else 'co_tich_hop_mot_phan'
        role='nhan_dinh_la_so_goc'; evidence=old_browser[section]
    elif key in old_partial:
        status='co_tich_hop_mot_phan';role='nhan_dinh_la_so_goc';evidence=old_partial[key]
        barrier += '; có mã điều kiện khác hoặc một phần, cần đối chứng từng nhánh và đường hiển thị'
    elif condition: status='da_ra_dieu_kien_chua_xac_minh_tich_hop';role='nhan_dinh_la_so_goc';evidence='runtime_chua_xac_minh'
    else: status='chua_ra_dieu_kien';role='chua_phan_loai_noi_dung';evidence='runtime_chua_xac_minh'
    chapter.append(dict(locator_key=row['locator_key'],part=row['part'],chapter=row['chapter'],section=section,
        line_start=row['line_start'],line_end=row['line_end'],source_role=role,source_seen='yes',status=status,
        reviewed_condition=condition,source_outcome_category=outcome_codes.get(key,''),remaining_or_blocker=barrier,integrated_or_tested=evidence,
        source_review_depth='một điều kiện hoặc nhóm điều kiện; chưa chứng nhận toàn mục' if condition else 'chưa tách điều kiện',
        static_baseline_1b57ae7=row['static_citation_status_1b57ae7']))
assert len(chapter)==102 and len(conditions)==100
names=list(chapter[0])
with (root/'tan-bien-8-14-coverage-queue-2026-12-15.csv').open('w',encoding='utf8',newline='') as f:
    w=csv.DictWriter(f,fieldnames=names,quoting=csv.QUOTE_ALL);w.writeheader();w.writerows(chapter)

by_key={r['locator_key']:r for r in chapter}
matrix=root/'tan-bien-locator-status-2026-12-15.csv'
with matrix.open(encoding='utf8',newline='') as f:
    reader=csv.DictReader(f); matrix_rows=list(reader); matrix_fields=reader.fieldnames
assert matrix_fields
for name in ['coverage_batch_status_2026_12_15','coverage_batch_condition_2026_12_15','coverage_batch_browser_2026_12_15']:
    if name not in matrix_fields: matrix_fields.append(name)
for row in matrix_rows:
    d=by_key.get(row['locator_key'])
    row['coverage_batch_status_2026_12_15']=d['status'] if d else 'ngoai_hai_chuong'
    row['coverage_batch_condition_2026_12_15']=d['reviewed_condition'] if d else ''
    row['coverage_batch_browser_2026_12_15']=d['integrated_or_tested'] if d else ''
with matrix.open('w',encoding='utf8',newline='') as f:
    w=csv.DictWriter(f,fieldnames=matrix_fields,quoting=csv.QUOTE_ALL);w.writeheader();w.writerows(matrix_rows)
names=['locator_key','part','chapter','section','line_start','line_end','source_status','queue_state','next_action','static_baseline_1b57ae7']
with (root/'tan-bien-chapter-backlog-2026-12-15.csv').open('w',encoding='utf8',newline='') as f:
    w=csv.DictWriter(f,fieldnames=names,quoting=csv.QUOTE_ALL);w.writeheader()
    def order(row):
        line=float(row['line_start']) if row['line_start'] else 15582.5 + (int(row['section'].split('.')[-1])-16)/10
        return (int(row['part']),int(row['chapter']),line)
    for row in sorted(rows,key=order):
        detail=by_key.get(row['locator_key']); missing=row['source_status']=='missing_source_text'; structural=row['level']=='1' and not missing
        old_focus=row.get('focus_runtime_added_2026_12_15','') not in ('','none_added','not_in_focus_audit')
        old_ky=row.get('runtime_test_this_batch','')=='synthetic_glossary_cases'
        old_chapter=row.get('chapter_runtime_added_2026_12_15','') not in ('','none_added_in_this_batch')
        partial=bool(detail and detail['status'] in ('co_tich_hop_mot_phan','co_doi_chung_browser')) or old_focus or old_ky or old_chapter
        state='blocked_source_missing' if missing else 'chapter_structure' if structural else 'partially_covered_residual' if partial else 'review_remaining'
        action='collate_source' if missing else 'chapter_context' if structural else 'review_uncovered_clauses' if state=='partially_covered_residual' else 'review_source_then_runtime'
        w.writerow(dict(locator_key=row['locator_key'],part=row['part'],chapter=row['chapter'],section=row['section'],line_start=row['line_start'],line_end=row['line_end'],source_status=row['source_status'],queue_state=state,next_action=action,static_baseline_1b57ae7=row['static_citation_status_1b57ae7']))
print('conditions',len(conditions),'chapter',len(chapter),'queue',len(rows))
