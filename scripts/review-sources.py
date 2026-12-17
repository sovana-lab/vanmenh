"""Generate an evidence ledger. Matches are leads, never proof of the prose."""
import csv
import json
import re
from pathlib import Path
from collections import Counter

kb = Path(__file__).resolve().parents[1] / 'kb'
books = kb.parents[1] / 'knowledge'
vn = books / 'vn-namphai-reference/markdown'
zh = books / 'public-domain-classics/markdown'
files = dict(TT=zh/'zh_ziwei_doushu_quanshu.md', TB=vn/'vi_tu_vi_dau_so_tan_bien_thai_thu_lang.md',
             TC=vn/'zh_ziwei_zhongzhou_shenzao_shang.md', NL=vn/'vi_tu_vi_nghiem_ly_toan_thu_thien_luong.md',
             TS=zh/'zh_liuyao_zeng_shan_bu_yi.md', NH=zh/'zh_bazi_yuan_hai_zi_ping.md')
files['MH'] = zh / 'zh_iching_mei_hua_yi_shu.md'
texts = {k: [''] + f.read_text(encoding='utf8').split('\n') for k, f in files.items()}
old = {r[0]: r for r in list(csv.reader((kb/'source-review.csv').open(encoding='utf-8-sig')))[1:]}
sections = dict(zip('menh huynh_de phu_the tu_tuc tai tat_ach thien_di no_boc quan dien phuc phu_mau'.split(),
                    [2190,2941,2966,2993,3028,3060,3086,3113,3140,3190,3216,3246]))
# Line numbers refer to LF-delimited text, not pages. A related passage may differ.
cases = {
 36:'TT:1550 TB:11269,11271',40:'TB:1882,1890',42:'TT:2345',46:'TB:13686,13688',47:'TB:9625,9627',
 68:'TB:2720,2728',89:'TB:1705,1709',
 1:'TT:634,915',2:'TT:625',3:'TT:901',4:'TB:14504',5:'TT:904',6:'TT:2193',
 7:'TT:3039',8:'TT:2201',9:'TT:3149',10:'TB:14699',11:'TT:635',12:'TT:1314',
 13:'TT:1333',14:'TB:3416',15:'TB:2723',16:'NL:608',17:'TT:778',18:'TB:14410',
 19:'TT:631,740,742',20:'TT:1404',21:'TB:5297',22:'TT:821',23:'TT:1260',24:'TB:1783',
 25:'TT:633,907',26:'TT:675,930',27:'TT:638',28:'TT:898',30:'TT:632,833',31:'TB:14515,14516',
 32:'TT:736,738',33:'TT:1451',34:'TB:14533,14534,14535',35:'TT:1550',37:'TT:1543',
 38:'TT:627',39:'TT:1544',41:'TT:641',43:'NL:598',44:'TB:1379,1462',45:'NL:3505',
 48:'TB:1705,1709',49:'TT:3216',50:'TT:825',63:'TT:634,914',64:'TT:905',
 65:'TT:967,970',66:'TT:189',67:'TT:138',70:'TB:19.1.5',71:'TT:155',72:'TB:14552,14553',
 73:'TT:634,915',74:'TT:635',75:'TB:14410',76:'TT:632',77:'TB:19.2.26',78:'TB:19.2.4',
 79:'TB:19.2.5',80:'TT:627',81:'TT:1550',84:'TT:904',85:'TT:638',86:'TT:898',
 87:'TT:634',88:'TT:736,738',90:'TT:1544',93:'TT:967,970'}
for n in range(51,63):
    cases[n] = 'TT:1704 TB:518' if n >= 61 else 'TT:1702 TB:516'
notes = {
 7:'Dòng 3039 nói về Phủ ở Tài Bạch, chưa đủ xác nhận tổ hợp Vũ Phủ.',
 8:'Đoạn về Tử Tướng trong Mệnh, không mặc nhiên áp dụng cho Quan Lộc.',
 36:'Toàn Thư nêu sao cản trở; mục 10.29 Tân Biên không ghi rõ loại Lộc ngay trong đoạn. Cùng cung Hóa Lộc là quy ước của API, không bảo đảm thu nhập.',
 40:'Đà cùng cung hoặc xung chiếu khác Triệt án ngữ. Quy tắc chỉ xét Đà đồng cung hoặc Triệt.',
 42:'Khác vị trí, điều kiện can và sao. Không có lời dự đoán hợp đồng.',
 46:'Có mục riêng, không suy thành dự báo chắc chắn về chia tay.',
 47:'Đoạn dẫn không xác nhận việc sửa nhà hay điều kiện loại Địa Kiếp.',
 68:'Hai trường hợp đổi vị trí Mệnh Thân được luận riêng. Không suy thành mốc tuổi.',
 89:'Sách còn liệt kê Dần Thân. Không xác nhận lời khuyên nghề nghiệp.',
 3:'Dòng 901 xét Tử Vi, Tả Hữu cùng thủ Mệnh. Hội chiếu không mặc nhiên là đồng cung.',
 4:'Không suy từ sao ở Quan Lộc sang cách cục thủ Mệnh.',
 14:'Sách nêu Dần, Thân. Kiểm tra thêm các sao hội hợp.',
 19:'Dòng 740 xét Thân Mệnh. Không chuyển nguyên kết luận sang Tài Bạch.',
 20:'Cần xét Thìn Tuất Sửu Mùi trước khi dùng kết luận trong câu phú.',
 21:'Đoạn dẫn xét Mệnh. Không xác nhận cùng lời đoán cho Quan Lộc.',
 22:'Dòng 821 còn nêu các sao hội hợp và vị trí tại Mệnh.',
 26:'Cần phân biệt thất huy với cách có thêm Cự Ám.',
 28:'Nguyệt tại Hợi thủ Mệnh. Điều kiện hội Nhật là phần bổ sung.',
 31:'Mão Dậu và đồng cung. Ứng dụng chỉ lấy trường hợp Quan Lộc.',
 32:'Cự Môn tại Tý Ngọ. Khoa Lộc chiếu là điều kiện bổ sung, không đồng nhất với mọi sao hóa.',
 33:'Có ngoại lệ theo can và vị trí. Không suy rộng từ Hóa Kỵ.',
 34:'Mục 19.2.14 không chứng minh trường hợp hai sao đồng cung Phu Thê.',
 44:'Chỉ xét tác động trên từng sao. Không dùng như phép đảo mọi hãm thành tốt.',
 64:'Dòng 905 không xác lập mọi trường hợp Kình và Mã hội nhau.',
 72:'Bản Tân Biên yêu cầu thêm Hình, Mã và vị trí Ngọ.',
 78:'Đòi hỏi đủ bộ hội hợp, không chọn một sao đại diện.',
 79:'Xét độ sáng của sao tọa thủ và sao chiếu.',
 93:'Dòng 967 xét Tài Quan, chưa chứng minh mượn trọn đối cung.'}
ly = ['TS:204,1010','HK:1','TS:2833','TS:3460','BP:18','TS:3460','BP:18','TS:210',
      'TS:208,1010','TS:230,266','TS:959','TS:253,266','BP:9','HK:1','HK:1','TS:437',
      'TS:437','TS:785','TS:409,596','TS:192,3460','TS:196,253','TS:266','TS:253',
      'HK:19','BP:13','TS:437','TS:785','TS:596','BP:18','TS:959','HK:出行','TS:437']
# The app splits paired branches into 60 entries covering 30 book sections.
tc = [1217,1809,2383,3303,4025,4793,2323,3215,3949,4709,5315,1745,
      3789,4567,5159,1615,2263,3047,4481,5081,1567,2209,2967,3725,
      5007,1509,2167,2875,3651,4401]

def collect(condition, field):
    if field in condition:
        yield condition[field]
    for child in condition.get('args', []):
        yield from collect(child, field)

def brightness(r, book, ref):
    levels = {v for group in collect(r['when'], 'levels') for v in group}
    markers = {'Miếu':'庙廟', 'Vượng':'旺', 'Đắc':'得', 'Bình':'平', 'Hãm':'陷'}
    start = int(ref.split()[0].rstrip(','))
    lines = texts[book]
    if book == 'TB':
        end = next((i for i in range(start+1,len(lines)) if re.match(r'^\d+\.\d+',lines[i])),start+1)
    else:
        end = start+1
    excerpt = ' '.join(lines[start:end])
    missing = [level for level in sorted(levels) if not (level.lower() in excerpt.lower()
        or any(c in excerpt for c in markers.get(level,'')))]
    flag = 'Chưa thấy từ chỉ ' + ', '.join(missing) if missing else 'Có từ liên quan đến độ sáng'
    return f'{flag} ở dòng {start}–{end-1}. Chỉ kiểm tra từ khóa, chưa xác nhận hệ quả.'

def assess(r):
    key = r['id']
    _, family, num = key.split('-')
    n = int(num)
    if r['classicalStatus'] == 'disputed':
        ref = {91:'TT:1702 TB:516',92:'TT:1704 TB:518'}.get(n) if family == 'CC' else {
            14:'TT:633,907',28:'TT:628,921',31:'TT:929',32:'TT:930',35:'TT:933'}[n]
        return 'Tranh luận',ref,r['claimVi']
    if key in ('VM-CT-115','VM-CT-163','VM-CT-103'):
        ref = {'VM-CT-115':13427,'VM-CT-163':13549,'VM-CT-103':13402}[key]
        return 'Phu Thê',f'TB:{ref}', 'Sáng không đủ kết luận thuận lợi. Phải xét vị trí và các sao đi cùng.'
    if key in ('VM-CT-151','VM-ST-027'):
        return 'Phu Thê','TB:13522,13524,13528,13536', 'Phân biệt đơn thủ với Tử Vi đồng cung. Không dùng quyền uy để kết luận hôn nhân thuận.'
    if family == 'TH40':
        return 'Bảng an sao','TT:1704 TB:518','Bản Toàn Thư ghi Phủ, không xác nhận Tả Phụ.'
    if family == 'CR':
        basis = {112}
        for god in collect(r['when'],'tenGod'):
            basis.add({'Thực Thần':392, 'Chính Tài':421, 'Chính Quan':494,
                       'Thất Sát':585, 'Thương Quan':270}.get(god,888))
        anchor = ','.join(map(str,sorted(basis)))
        return 'Liên hệ hai hệ',f"TT:{sections[r['domain']]} NH:{anchor}", 'Hai sách xét riêng. Không có phép kết hợp này trong hai đoạn dẫn.'
    if family == 'CT':
        if n >= 337:
            detailed = {
                341: ('TT:967,970,2966,2968,2972', 'Mục Phu Thê xét từng sao và tổ hợp, không chứng minh ngoại suy từ cờ Vô Chính Diệu/Tuần/Triệt.'),
                343: ('TT:967,970,2995,2996', 'Văn bản nói bản cung không có sao; khác điều kiện máy chỉ xét không có chính tinh. Không chuyển thành lời đoán về con cái.'),
                345: ('TT:967,970,3028,3030,3034,3035', 'Mục Tài Bạch xét từng sao, không suy tuổi phát tài hoặc dòng tiền từ cờ này.'),
                347: ('TT:967,970,3060,3062', 'Đối chiếu vị trí theo sách cổ, không kết luận bệnh hay giảm rủi ro từ Vô Chính Diệu/Tuần/Triệt.'),
                349: ('TT:967,970,3086,3088,3089', 'Điều kiện của Mệnh không phải cách luận Thiên Di; mục Thiên Di có tổ hợp riêng.'),
                351: ('TT:967,970,3113,3115,3116,3119', 'Nô Bộc xét sao và tổ hợp, không xác định phẩm chất bạn bè từ cờ Vô Chính Diệu/Tuần/Triệt.'),
                353: ('TT:967,970,3140,3142,3143,3148', 'Quan Lộc xét sao, độ sáng và hội hợp; không chuyển thành dự báo nghề hoặc thời điểm.'),
                355: ('TT:967,970,3190,3192,3196,3198', 'Điền Trạch xét từng sao và đồng cung; không suy thời điểm hay độ bền tài sản từ cờ.'),
                357: ('TT:967,970,3216,3218,3219,3222', 'Phúc Đức xét tổ hợp sao; không xác lập mức bình an hay độc lập tài chính.'),
                359: ('TT:967,970,3246,3248,3249,3250,3252', 'Phụ Mẫu có điều kiện riêng về Nhật–Nguyệt, giờ sinh và sao; không suy khoảng cách gia đình từ cờ.'),
            }
            if n in range(341,361):
                return 'Ngoại suy', *detailed[n if n % 2 else n-1]
            return 'Ngoại suy','TT:967,970', 'Đoạn này xét Mệnh và tam phương. Không xác lập phép mượn đối cung hoặc tác động của Tuần Triệt cho cả 12 cung.'
        context = {
            108: ('TT:3066,3068 TB:11509,11511,11513', 'Sách nêu đồng cung hoặc vị trí cụ thể. Không xác nhận cờ Hãm độc lập hay dự đoán sức khỏe.'),
            153: ('TT:3196,3198 TB:9446,9448,9452', 'Toàn Thư nêu đồng cung; Tân Biên phân biệt Dần/Thân và Tý/Ngọ. Không áp chung cho Miếu/Vượng/Đắc.'),
            268: ('TT:3066,3068 TB:11509,11511,11513', 'Các đoạn đối chiếu không xác nhận cờ Miếu/Vượng/Đắc độc lập hoặc hệ quả sức khỏe.'),
            302: ('TT:3219,3220,3224 TB:8301,8303,8310,8315', 'Các đoạn nêu vị trí hoặc đồng cung, không quy Thiên Lương hãm thành tính cách khắt khe.'),
            304: ('TT:3064,3067 TB:11561,11563,11565', 'Nguồn phân biệt tổ hợp và vị trí. Không xác nhận cờ Miếu/Vượng/Đắc độc lập hoặc hệ quả sức khỏe.'),
            313: ('TT:3196,3198 TB:9448,9452,9463,9467', 'Phân biệt từng vị trí và đồng cung; không suy chung từ Hãm sang biến động tài sản.'),
        }
        if n in context:
            return 'Nguồn khác', *context[n]
        ref = old[key][6]
        if not ref:
            alt = {108:11509,268:11509,153:9446,313:9446,302:8301,304:11561}
            return 'Nguồn khác',f"TT:{sections[r['domain']]} TB:{alt[n]}",'Không tìm được mục riêng trong Toàn Thư. Chỉ dùng Tân Biên đối chiếu chủ đề, không xác minh hệ quả.'
        book = 'TB' if 'Tân Biên' in r['classicalSource'] else 'TT'
        return 'Sao và cung',book+':'+ref.split(' ')[0] if book == 'TB' else 'TT:'+ref.replace(' ', ''), brightness(r,book,ref)
    if family == 'CC':
        if 51 <= n <= 62:
            return 'Bảng an sao', cases[n], 'Bảng chỉ cho vị trí Hóa. Không xác nhận hệ quả đời sống hoặc tên trường phái.'
        return 'Đối chiếu cách cục' if n in cases else 'Chưa tìm thấy',cases.get(n,''),notes.get(n,'Chưa xác nhận đủ các điều kiện và hệ quả của câu luận.')
    if family == 'LY':
        if n in (57,58,59,60,61,63,64,65,66,67,68,69,70,71,72,73,74,75) or 76 <= n <= 92:
            refs = {
                57:'TS:344,346,350',58:'TS:344,346,350',59:'TS:3460,4539,6019',60:'TS:3460,4539,6019',
                61:'TS:3460,4560,6019',63:'TS:3460,6019',64:'BP:18',
                65:'TS:5226,5228',66:'TS:5226,5228',67:'TS:1025,5226',68:'TS:1025,5226',
                69:'TS:251,255,4877',70:'TS:251,255,4877',71:'TS:977,5358,5360',72:'TS:5358,5360',
                73:'TS:977,5358,5360',74:'TS:5358,5360',75:'TS:953,2833,3460,5358',76:'TS:437,449',77:'TS:437,449',
                78:'TS:785,994,1257,5275',79:'TS:1257,5277',80:'TS:1221,1229',81:'TS:1221',82:'TS:5250',
                83:'TS:4942,4946',84:'TS:5126,5128,5130',85:'TS:4942,4946,4972',86:'TS:5128,5130',
                87:'TS:4942,4972',88:'TS:5128,5130',89:'TS:5292,5294,5300',90:'TS:5292,5294,5300',
                91:'TS:5507,5511,5513',92:'TS:5509,5513',
            }
            return 'Đối chiếu Lục Hào', refs[n], r['claimVi']
        if n in (18, 19):
            return 'Đối chiếu Lục Hào', 'TS:785,994,1257,5273,5275', 'Cờ chỉ xét một hào động; cần phân biệt hào dùng để luận và đoạn về cả quẻ biến.'
        if n in (21, 62):
            return 'Đối chiếu Lục Hào', 'TS:915,1004,3460,3464', 'Chỉ phát hiện Thế không vượng theo tháng và Ứng khắc Thế; không đủ xác nhận Kỵ Thần hoặc thiệt hại.'
        if n == 56:
            return 'Đối chiếu Lục Hào', 'TS:324,333,344,350', 'Vị trí Phục Thần không xác nhận thông tin thực tế bị che khuất hoặc ngày xuất lộ.'
        if n == 55:
            return 'Đối chiếu Lục Hào', 'TS:836,858', 'Chương Lưỡng Hiện có ngoại lệ ứng kỳ ở Không/Phá; không xác nhận số phương án thực tế.'
        if n == 54:
            return 'Đối chiếu Lục Hào', 'TS:342', 'Ví dụ chọn ngày/tháng làm Dụng Thần không xác nhận bảo chứng thời vận hay thị trường.'
        if n == 53:
            return 'Đối chiếu Lục Hào', 'TS:6003,6005,6007', 'Chương chọn Dụng Thần theo câu hỏi; nguồn hiện trên quẻ không chứng minh hiện diện thực tế.'
        if 48 <= n <= 52:
            return 'Đối chiếu Lục Hào', 'MH:1183,1185,1187', 'Điều kiện Thế–Ứng của hào không xác lập Thể–Dụng của quái.'
        if n == 47:
            return 'Đối chiếu Lục Hào', 'MH:1183,1185,1187', 'Có hào động chưa phân Thể–Dụng theo Mai Hoa; không xác lập toàn bộ diễn biến.'
        if n == 46:
            return 'Đối chiếu Lục Hào', 'TS:3460', 'Đoạn liên quan xét buôn bán; không xác nhận thiện chí hay tình cảm từ riêng quan hệ Ứng sinh Thế.'
        if n == 44:
            return 'Đối chiếu Lục Hào', 'TS:5273,5275', 'Đoạn dẫn xét quẻ biến; không tìm thấy câu Hán cũ tại đoạn này.'
        if n == 45:
            return 'Đối chiếu Lục Hào', 'TS:5273,5275,5277', 'Đoạn dẫn xét quẻ biến; điều kiện máy xét một hào động, không tương đương.'
        if n == 43:
            return 'Đối chiếu Lục Hào', 'TS:5226', 'Câu định nghĩa có trong nguồn; tác dụng còn phân biệt hỷ kỵ, không xác định tâm thế người hỏi.'
        if n == 42:
            return 'Đối chiếu Lục Hào', 'TS:344,346,350', 'Cờ gắn Phi với Phục bên dưới, nhưng chưa chọn Dụng Thần hoặc xét đủ ngoại lệ của Phục.'
        if n in (40, 41):
            return 'Đối chiếu Lục Hào', 'TS:333,342,344,350', 'Cờ quan hệ Phi–Phục chưa chọn Dụng Thần theo việc hỏi và chưa xét đủ ngoại lệ.'
        if n == 38:
            return 'Đối chiếu Lục Hào', 'TS:437,441,447,675', 'Tiến của một hào còn tùy hỷ kỵ và điều kiện; hình ảnh mùa xuân không xác nhận tăng trưởng thực tế.'
        if n == 39:
            return 'Đối chiếu Lục Hào', 'TS:437,445,449,530,675', 'Không mặc định thoái ngay; việc gần và hào được thời hoặc sinh phù có ngoại lệ.'
        if n == 37:
            return 'Đối chiếu Lục Hào', 'TS:255', 'Đoạn nguồn xét cả họa và phúc; ứng kỳ hết phá không chứng minh kết quả thuận lợi.'
        if n == 36:
            return 'Đối chiếu Lục Hào', 'TS:251,255', 'Quy tắc chưa kiểm tra điều kiện không có Nhật thần hoặc hào động sinh trợ trong đoạn sách.'
        if n == 33:
            return 'Đối chiếu Lục Hào', 'TS:5358,5360', 'Có nguyên lý về vượng, động và không; đoạn sau còn xét toàn quẻ, không bảo đảm thành công khi xuất Không.'
        if n == 34:
            return 'Đối chiếu Lục Hào', 'TS:5358,5360', 'Không tìm thấy câu trích cũ tại đoạn dẫn; đoạn này phân biệt trường hợp không và việc xét toàn quẻ.'
        if n == 35:
            return 'Đối chiếu Lục Hào', 'TS:5358', 'Mục Tuần Không phân biệt động, vượng và các trường hợp khác; không xác nhận ý định của người khác.'
        return 'Đối chiếu Lục Hào',ly[n-1],{
            24:'Mục cầu tài cần xét Tài và Phúc. Thế khắc Ứng chưa đủ.',
            30:'Có nêu cả hai hào Không. Không quy kết động cơ của cá nhân.',
            16:'Tiến hay thoái phải xét hào được mong đợi hoặc kiêng kỵ.',
            17:'Thoái không luôn bất lợi. Cần xét vai trò của hào.'}.get(n,'Mục tham chiếu hoặc ví dụ, chưa xác nhận kết luận cho mọi câu hỏi.')
    if family == 'BP':
        return 'Tổng hợp Bắc Phái','TT:960' if n == 40 else 'TT:1700,1702,1704', 'Chỉ đối chiếu nguyên lý nền. Không có đoạn xác nhận phép phi cung hoặc Lai Nhân trong các dòng này.'
    if family == 'ZZ60':
        args = r['when']['args']
        pos = tc[(n-1)//2]
        branch = '子丑寅卯辰巳午未申酉戌亥'[next(x for x in args if 'branches' in x)['branches'][0]]
        assert branch in texts['TC'][pos], key
        return 'Mục tinh hệ',f'TC:{pos}', 'Sách xét chung cặp địa chi. Phần tách từng chi và ví dụ hiện đại cần kiểm tra riêng.'
    raise ValueError(key)

rows = []
for r in json.loads((kb/'vanmenh_rules.json').read_text(encoding='utf8')):
    if r['classicalStatus'] == 'verified' and 'Tân Biên' not in r['classicalSource'] and r['id'] != 'VM-BP-040':
        continue
    kind, ref, note = assess(r)
    for item in ref.split():
        book, idx = item.split(':')
        if book in texts and '.' not in idx:
            for line in idx.split(','):
                assert texts[book][int(line)].strip(), (r['id'],item)
    rows.append([r['id'],kind,ref,note,r['classicalSource'],json.dumps(r['when'],ensure_ascii=False),r['claimVi'],r.get('actionableAdviceVi','')])
assert set(old).issubset({r[0] for r in rows})
assert len(rows) == len({r[0] for r in rows}) == 840
assert all(r[2] and r[3] for r in rows)
# Fail on source drift for critical variants rather than silently shifting the references.
assert '庚日武阴同' in texts['TT'][1702] and '壬梁紫府武' in texts['TT'][1704]
assert [v.strip() for v in texts['TB'][516].split('|') if v.strip()][-2:] == ['Thái Âm', 'Thiên Đồng']
assert [v.strip() for v in texts['TB'][518].split('|') if v.strip()][-2:] == ['Tả Phụ', 'Vũ Khúc']
assert 'Chiết Túc Mã' in texts['TB'][1882] and 'Tử Mã' in texts['TB'][1890]
with (kb/'evidence-ledger.csv').open('w',encoding='utf-8-sig',newline='') as out:
    writer = csv.writer(out,lineterminator='\n')
    writer.writerow(['ID','Phạm vi','Chỉ dẫn','Giới hạn','Nguồn kho','Điều kiện kho trước hiệu chỉnh API','Lời luận kho','Lời khuyên hiện đại'])
    writer.writerows(rows)
print(len(rows),Counter(r[1] for r in rows))
