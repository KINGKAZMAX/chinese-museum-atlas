import json
from collections import Counter

museums = [
    {
        "id": "mo-macao-museum",
        "name_zh": "澳门博物馆",
        "name_original": "澳門博物館 / Museu de Macau",
        "name_en": "Macao Museum",
        "region": "macau",
        "district": "圣安多尼堂区",
        "category": "历史考古",
        "operator": "澳门特别行政区政府文化局",
        "founded_year": 1998,
        "status": "开放中",
        "address": "澳门博物馆前地112号（大炮台之上）",
        "coordinates": {"lat": 22.1972, "lng": 113.5422},
        "opening_hours": "10:00-18:00（17:30停止入场），逢星期一休馆（公众假期照常开放）",
        "admission": "成人15澳门元；学生8澳门元；澳门居民、12岁及以下儿童、65岁及以上长者免费；逢星期二及每月15日免费",
        "official_url": "https://www.macaumuseum.gov.mo",
        "architect": "Carlos Marreiros（马若龙）",
        "building_style": "融合17世纪葡式军事堡垒与地下现代博物馆结构，两层位于大炮台地表之下，顶层利用原气象台建筑改建",
        "summary": "澳门博物馆于1998年4月18日开幕，坐落于世界遗产大炮台建筑群内。展馆面积约2100平方米，共分三层，为保留炮台原有地形与历史风貌，其中两层建于地下，顶层依托原气象台改建。博物馆系统呈现澳门数百年来东西文化交融的历史脉络、早期贸易繁盛景象、民间信仰习俗与当代城市发展。",
        "highlights": [
            "一楼：澳门地区早期历史、东西文明交汇与1:5比例传统贸易船货舱模型",
            "二楼：澳门民间艺术、传统节庆、宗教民俗与中西生活习俗展示",
            "三楼：当代澳门城市发展、本地建筑与历史及当代艺术展区",
            "大炮台顶层全景平台可俯瞰澳门半岛与大三巴牌坊"
        ],
        "wikimedia_query": "Macao Museum Fortaleza do Monte",
        "sources": [
            "https://www.macaumuseum.gov.mo",
            "https://www.macaotourism.gov.mo",
            "https://www.museums.gov.mo",
            "https://en.wikipedia.org/wiki/Macau_Museum"
        ]
    },
    {
        "id": "mo-macao-museum-of-art",
        "name_zh": "澳门艺术博物馆",
        "name_original": "澳門藝術博物館 / Museu de Arte de Macau",
        "name_en": "Macao Museum of Art",
        "region": "macau",
        "district": "大堂区",
        "category": "艺术美术",
        "operator": "澳门特别行政区政府文化局",
        "founded_year": 1999,
        "status": "开放中",
        "address": "澳门新口岸冼星海大马路（澳门文化中心旁）",
        "coordinates": {"lat": 22.188917, "lng": 113.555222},
        "opening_hours": "10:00-19:00（18:30停止入场），逢星期一休馆（公众假期照常开放）",
        "admission": "免费入场",
        "official_url": "https://www.mam.gov.mo",
        "architect": "o.bs arquitectos（Francisco Caldeira Cabral 主持设计）",
        "building_style": "现代主义文化综合体建筑，与澳门文化中心连为一体，总面积逾4000平方米，设多层挑高展厅",
        "summary": "澳门艺术博物馆（艺博馆）于1999年3月19日开幕，是澳门规模最大的文物艺术类博物馆及唯一的公营美术馆。现有馆藏逾1.6万件（套），涵盖中国书画、历史绘画、石湾陶瓷、摄影及当代艺术。场馆常年与故宫博物院及国内外顶尖艺术机构合作举办专题特展，零层于2024年开设澳门故宫文化遗产保护传承中心。",
        "highlights": [
            "明代林良《孔雀松竹图》《鷹攫图》及明清广东名家书画藏品",
            "19世纪乔治·钱纳利（George Chinnery）、博尔杰、啉呱等描绘澳门及华南的历史绘画",
            "石湾陶瓷系列精品藏品（黄炳、陈渭岩、潘玉书等名家作品）",
            "零层设澳门故宫文化遗产保护传承中心"
        ],
        "wikimedia_query": "Macao Museum of Art",
        "sources": [
            "https://www.mam.gov.mo",
            "https://en.wikipedia.org/wiki/Macao_Museum_of_Art",
            "https://www.macaotourism.gov.mo"
        ]
    },
    {
        "id": "mo-palace-museum-heritage-center",
        "name_zh": "澳门故宫文化遗产保护传承中心",
        "name_original": "澳門故宮文化遺產保護傳承中心",
        "name_en": "Macao Palace Museum Cultural Heritage Conservation Centre",
        "region": "macau",
        "district": "大堂区",
        "category": "历史考古",
        "operator": "澳门特别行政区政府文化局与故宫博物院合作",
        "founded_year": 2024,
        "status": "开放中",
        "address": "澳门新口岸冼星海大马路澳门艺术博物馆零层（地下）",
        "coordinates": {"lat": 22.188917, "lng": 113.555222},
        "opening_hours": "10:00-19:00（18:30停止入场），逢星期一休馆（公众假期照常开放）",
        "admission": "免费入场",
        "official_url": "https://www.mam.gov.mo",
        "architect": None,
        "building_style": "设于澳门艺术博物馆地下零层之现代文物修复实验室与展陈空间，总面积近900平方米",
        "summary": "澳门故宫文化遗产保护传承中心于2024年11月正式开幕，由国家文化和旅游部与澳门特区政府合作建设，是澳门特区政府与故宫博物院长期合作的首个实体文化场馆。场馆内设文物修复区与展览空间，承担澳门世界遗产及建筑构构件的检测修复与人才培养工作，并以《紫禁城建筑保护展》作为开馆首展。",
        "highlights": [
            "文物修复实验室（材料测试、环境模拟、微观分析及可移动建筑构件修复室）",
            "开馆首展《紫禁城建筑保护展》",
            "澳门历史城区壁画、灰塑、石雕、木雕、牌匾等保护技术展示"
        ],
        "wikimedia_query": "Macao Museum of Art",
        "sources": [
            "https://www.macaotourism.gov.mo",
            "https://www.gov.mo",
            "https://www.dscd.gov.mo"
        ]
    },
    {
        "id": "mo-handover-gifts-museum",
        "name_zh": "澳门回归贺礼陈列馆",
        "name_original": "澳門回歸賀禮陳列館 / Museu das Ofertas sobre a Transferência de Soberania de Macau",
        "name_en": "Handover Gifts Museum of Macao",
        "region": "macau",
        "district": "大堂区",
        "category": "特色专题",
        "operator": "澳门特别行政区政府文化局",
        "founded_year": 2004,
        "status": "开放中",
        "address": "澳门新口岸孙逸仙大马路（澳门文化中心旁）",
        "coordinates": {"lat": 22.189889, "lng": 113.554056},
        "opening_hours": "10:00-19:00（18:30停止入场），逢星期一休馆（公众假期照常开放）",
        "admission": "免费入场",
        "official_url": "https://www.icm.gov.mo/handovermuseum",
        "architect": "Vicente Bravo Ferreira",
        "building_style": "现代简约几何建筑，建于1999年澳门政权交接仪式临时花园馆原址之上",
        "summary": "澳门回归贺礼陈列馆于2004年12月30日正式开幕，由曾设计1999年交接仪式场馆的建筑师 Vicente Bravo Ferreira 操刀，坐落于原政权交接仪式临时场馆旧址。馆内常设展出国务院、全国各省自治区直辖市及香港特区在1999年澳门回归时送赠的56件（套）珍贵贺礼，楼内亦设有青少年爱国爱澳教育基地。",
        "highlights": [
            "中央人民政府及全国各省市自治区、香港特区赠送的56件（套）回归贺礼",
            "代表性工艺珍品：《花好月圆》《椰树传说》《九寨沟大熊猫图》《天涯欢歌》",
            "澳门政权交接仪式历史回顾空间"
        ],
        "wikimedia_query": "Handover Gifts Museum of Macao",
        "sources": [
            "https://www.icm.gov.mo/handovermuseum",
            "https://www.macaotourism.gov.mo",
            "https://en.wikipedia.org/wiki/Handover_Gifts_Museum_of_Macao"
        ]
    },
    {
        "id": "mo-youth-patriotism-education-base",
        "name_zh": "青少年爱国爱澳教育基地",
        "name_original": "青少年愛國愛澳教育基地",
        "name_en": "Base de Educação do Amor pela Pátria e por Macau para Jovens",
        "region": "macau",
        "district": "大堂区",
        "category": "特色专题",
        "operator": "澳门特别行政区政府教育及青年发展局",
        "founded_year": 2020,
        "status": "开放中",
        "address": "澳门孙逸仙大马路澳门回归贺礼陈列馆一楼及二楼",
        "coordinates": {"lat": 22.189889, "lng": 113.554056},
        "opening_hours": "10:00-19:00（18:30停止入场），逢星期一休馆",
        "admission": "免费入场",
        "official_url": "https://www.dsedj.gov.mo/webdsejspace/site/beapmj/index.php",
        "architect": None,
        "building_style": "设于澳门回归贺礼陈列馆一二楼之现代多媒体互动教育展示空间",
        "summary": "青少年爱国爱澳教育基地于2020年12月16日正式揭幕，设于澳门回归贺礼陈列馆内。场馆集展览、培训、多媒体及影视于一体，设有历史文化艺术科技互动教育展区、神州光影馆、萃文阁及普法教育工作长廊，为澳门学生及青年提供系统了解国家与澳门发展历程的研学场所。",
        "highlights": [
            "历史、文化、艺术与科技主题互动教育展区",
            "神州光影馆（爱国教育影视厅）",
            "萃文阁（中华文化博雅活动及工作坊）",
            "普法教育工作长廊"
        ],
        "wikimedia_query": "Handover Gifts Museum of Macao",
        "sources": [
            "https://www.dsedj.gov.mo/webdsejspace/site/beapmj/index.php",
            "https://www.gov.mo"
        ]
    },
    {
        "id": "mo-macao-science-center",
        "name_zh": "澳门科学馆",
        "name_original": "澳門科學館 / Centro de Ciência de Macau",
        "name_en": "Macao Science Center",
        "region": "macau",
        "district": "大堂区",
        "category": "自然科技",
        "operator": "澳门科学馆股份有限公司（特区政府支持）",
        "founded_year": 2009,
        "status": "开放中",
        "address": "澳门孙逸仙大马路澳门科学馆",
        "coordinates": {"lat": 22.1861, "lng": 113.5568},
        "opening_hours": "10:00-18:00（17:30停止售票），逢星期四及农历年除夕休馆（公众假期及指定暑假月照常开放）",
        "admission": "需购票（具体展厅及天文馆分设门票）",
        "official_url": "https://www.msc.org.mo",
        "architect": "Pei Partnership Architects（贝氏建筑事务所）及 I. M. Pei（贝聿铭）",
        "building_style": "现代几何地标建筑，由标志性银色倾斜圆锥体展览中心、半球体天文馆及菱形会议中心组成",
        "summary": "澳门科学馆由著名建筑大师贝聿铭联合贝氏建筑事务所设计，2009年落成启用，坐落于新口岸海滨。独特的银灰色斜锥体外观已成为澳门现代海岸线地标，内部呈螺旋上升布局，设有十余个互动科普常设展厅、心形树广场、会议中心及配备高解像度立体投影系统的球幕天文馆。",
        "highlights": [
            "贝聿铭设计的标志性银色斜锥体与螺旋上升展厅中庭",
            "半球体球幕天文馆（立体穹幕天象放映）",
            "太空科学、机器人、航海、声光与儿童科技等互动常设展厅"
        ],
        "wikimedia_query": "Macao Science Center",
        "sources": [
            "https://www.msc.org.mo",
            "https://en.wikipedia.org/wiki/Macao_Science_Center",
            "https://www.macaotourism.gov.mo"
        ]
    },
    {
        "id": "mo-macao-grand-prix-museum",
        "name_zh": "澳门大赛车博物馆",
        "name_original": "澳門大賽車博物館 / Museu do Grande Prémio de Macau",
        "name_en": "Macao Grand Prix Museum",
        "region": "macau",
        "district": "大堂区",
        "category": "赛事体育",
        "operator": "澳门特别行政区政府旅游局",
        "founded_year": 1993,
        "status": "开放中",
        "address": "澳门高美士街431号",
        "coordinates": {"lat": 22.19361, "lng": 113.55194},
        "opening_hours": "10:00-18:00（17:30停止入场），逢星期二休馆",
        "admission": "非澳门居民成人80澳门元；澳门居民、12岁以下儿童、65岁以上长者及学生40澳门元；3岁以下免费",
        "official_url": "https://mgpm.macaotourism.gov.mo",
        "architect": None,
        "building_style": "四层现代扩建博物馆建筑（总面积约16000平方米），获LEED绿建筑金级认证",
        "summary": "澳门大赛车博物馆始建于1993年纪念澳门格兰披治大赛车40周年。原址与澳门葡萄酒博物馆相邻；2017年闭馆并将整座旅游活动中心大楼全面改建扩建，2021年6月1日以四层、约16000平方米的新馆面貌重开，集经典赛车珍藏、杜莎夫人蜡像馆合作车手蜡像及VR/模拟器互动体验于一体。",
        "highlights": [
            "历届澳门格兰披治三级方程式、GT及电单车经典功勋赛车",
            "著名车手蜡像展示区（与杜莎夫人蜡像馆合作打造）",
            "模拟赛车驾驶舱、换胎挑战与东望洋赛道多媒体互动体验",
            "2021年扩建后整合原旅游活动中心及葡萄酒博物馆全部空间"
        ],
        "wikimedia_query": "Macao Grand Prix Museum",
        "sources": [
            "https://www.macaotourism.gov.mo",
            "https://www.museums.gov.mo",
            "https://zh.wikipedia.org/wiki/澳門大賽車博物館"
        ]
    },
    {
        "id": "mo-maritime-museum",
        "name_zh": "海事博物馆",
        "name_original": "海事博物館 / Museu Marítimo",
        "name_en": "Maritime Museum",
        "region": "macau",
        "district": "风顺堂区",
        "category": "海事交通",
        "operator": "澳门特别行政区政府海事及水务局",
        "founded_year": 1987,
        "status": "开放中",
        "address": "澳门妈阁庙前地1号",
        "coordinates": {"lat": 22.185944, "lng": 113.530583},
        "opening_hours": "10:00-18:00（17:30停止入场），逢星期二休馆",
        "admission": "免费入场",
        "official_url": "https://www.museumaritimo.gov.mo",
        "architect": "José Gaspar Soares",
        "building_style": "仿帆船造型的三层现代博物馆建筑，如同一艘扬帆停泊于妈阁内港水面的白色三桅船",
        "summary": "海事博物馆创于1987年，1990年迁入由葡籍建筑师 José Gaspar Soares 设计的现址大楼，毗邻妈阁庙面对内港。建筑外观恰似一艘白色帆船，馆内分为海事民俗、海事历史、海事技术及水族馆等展区，系统展现澳门、中国华南及葡萄牙的航海传统、渔民习俗与中葡海上贸易史。",
        "highlights": [
            "仿帆船造型三层地标建筑与妈阁码头",
            "华南传统渔船模型与妈祖信仰/水上人生活民俗展",
            "15至17世纪大航海时代与郑和下西洋导航技术对比展",
            "底层水族馆及传统捕鱼器械展示"
        ],
        "wikimedia_query": "Maritime Museum of Macau",
        "sources": [
            "https://www.museums.gov.mo",
            "https://www.macaotourism.gov.mo",
            "https://en.wikipedia.org/wiki/Maritime_Museum_(Macau)"
        ]
    },
    {
        "id": "mo-communications-museum",
        "name_zh": "通讯博物馆",
        "name_original": "通訊博物館 / Museu das Comunicações",
        "name_en": "Communications Museum",
        "region": "macau",
        "district": "望德堂区",
        "category": "自然科技",
        "operator": "澳门特别行政区政府邮电局",
        "founded_year": 2006,
        "status": "开放中",
        "address": "澳门马交石炮台马路7号",
        "coordinates": {"lat": 22.19986, "lng": 113.54667},
        "opening_hours": "09:00-17:30（公众假期照常开放，农历年初一至初三休馆）",
        "admission": "免费入场",
        "official_url": "https://www.cmm.gov.mo",
        "architect": None,
        "building_style": "现代公共科技展馆建筑，与马交石炮台绿坡相邻，设有邮政、电信及实验互动楼层",
        "summary": "通讯博物馆由澳门邮电局筹建营运，于2006年3月1日正式开馆。馆内分为邮政与集邮、电讯两大核心展区，涵盖澳门百余年邮政发展史、珍贵邮票收藏、无线电与光纤通信原理以及大量可亲手操作的物理与电讯科学实验装置，是一座兼具历史档案与科学互动的专题博物馆。",
        "highlights": [
            "澳门邮政发展史及历代珍贵邮票、首日封收藏",
            "亲手制作个性邮票与古董邮筒、分拣设备展示",
            "电讯互动实验区（无线电、电磁波、光纤及电子实验室）"
        ],
        "wikimedia_query": "Communications Museum Macau",
        "sources": [
            "https://www.cmm.gov.mo",
            "https://www.macaotourism.gov.mo",
            "https://www.museums.gov.mo"
        ]
    },
    {
        "id": "mo-fire-services-museum",
        "name_zh": "消防博物馆",
        "name_original": "消防博物館 / Museu dos Bombeiros",
        "name_en": "Fire Services Museum",
        "region": "macau",
        "district": "圣安多尼堂区",
        "category": "特色专题",
        "operator": "澳门特别行政区政府消防局",
        "founded_year": 1999,
        "status": "开放中",
        "address": "澳门连胜马路2至6号（消防局总部大楼内）",
        "coordinates": {"lat": 22.20011, "lng": 113.54347},
        "opening_hours": "10:00-18:00（公众假期照常开放）",
        "admission": "免费入场",
        "official_url": "https://www.fsm.gov.mo",
        "architect": None,
        "building_style": "依托南欧古典风格消防总局大楼（建于1920年代）内部辟建之两层专题展馆",
        "summary": "消防博物馆于1999年12月11日开幕，设于历史悠久的澳门消防局总部大楼内。展馆占地约350平方米，设两个主展厅，珍藏逾700件消防历史文物，包括19世纪英国制造的手摇水泵车、古董救火车、历代消防制服、警钟、勋章及早期救援器材，见证澳门消防逾百年的发展历程。",
        "highlights": [
            "19世纪英国制手摇式救火车与古董消防泵",
            "中葡消防队历代制服、头盔、消防水带及徽章收藏",
            "澳门大型火灾历史资料及现代救援装备展示"
        ],
        "wikimedia_query": "Fire Services Museum Macau",
        "sources": [
            "https://www.macaotourism.gov.mo",
            "https://en.wikipedia.org/wiki/Fire_Services_Museum_(Macau)"
        ]
    },
    {
        "id": "mo-security-forces-museum",
        "name_zh": "澳门保安部队博物馆",
        "name_original": "澳門保安部隊博物館 / Museu das Forças de Segurança de Macau",
        "name_en": "Museum of the Macao Security Forces",
        "region": "macau",
        "district": "大堂区",
        "category": "特色专题",
        "operator": "澳门特别行政区政府保安部队事务局",
        "founded_year": 1991,
        "status": "开放中",
        "address": "澳门嘉思栏兵营斜巷（嘉思栏兵营内）",
        "coordinates": {"lat": 22.19167, "lng": 113.54472},
        "opening_hours": "星期一至五 09:00-17:45；星期六、日及公众假期 09:00-17:00",
        "admission": "免费入场",
        "official_url": "https://www.fsm.gov.mo",
        "architect": None,
        "building_style": "粉红色新古典主义葡式军事建筑（前身为圣方济各修院，1861年改建为嘉思栏兵营）",
        "summary": "澳门保安部队博物馆创于1991年，位于加思栏兵营大堂内，该建筑前身为16世纪西班牙方济各会创办的圣方济各修院，1861年改建为兵营。馆内陈列澳门治安警察、水警稽查队及保安部队历代制服、武器装备、军号、徽章、历史图片及古炮等，展现澳门治安与防务历史。",
        "highlights": [
            "嘉思栏兵营新古典主义粉红拱廊历史建筑与院前古炮",
            "历代治安警察、消防及海关/水警制服与徽章",
            "历史上使用的枪械、警械与通讯装备模型"
        ],
        "wikimedia_query": "Sao Francisco Barracks Macau",
        "sources": [
            "https://www.macaotourism.gov.mo",
            "https://zh.wikipedia.org/wiki/嘉思欄兵營"
        ]
    },
    {
        "id": "mo-basic-law-memorial-museum",
        "name_zh": "澳门基本法纪念馆",
        "name_original": "澳門基本法紀念館",
        "name_en": "Macao Basic Law Memorial Museum",
        "region": "macau",
        "district": "大堂区",
        "category": "纪念馆",
        "operator": "澳门特别行政区政府市政署",
        "founded_year": 2013,
        "status": "开放中",
        "address": "澳门新口岸毕仕达大马路（综艺馆正门左侧，毗邻金莲花广场）",
        "coordinates": {"lat": 22.194389, "lng": 113.553278},
        "opening_hours": "10:00-19:00，逢星期一休馆（公众假期照常开放）",
        "admission": "免费入场",
        "official_url": "https://www.basiclaw.gov.mo",
        "architect": None,
        "building_style": "毗邻金莲花广场与综艺馆之现代专题纪念馆",
        "summary": "澳门基本法纪念馆于2013年开幕，毗邻金莲花广场与综艺馆。馆内系统展示《中华人民共和国澳门特别行政区基本法》的起草背景、咨询审议历程、颁布及“一国两制”在澳门成功实践的历史图文、实物文献及多媒体互动展项。",
        "highlights": [
            "《澳门基本法》起草与颁布历史文献及照片",
            "“一国两制”在澳门成功实践专题展区",
            "普法多媒体互动及儿童活动区"
        ],
        "wikimedia_query": "Macao Basic Law Memorial Museum",
        "sources": [
            "https://www.basiclaw.gov.mo",
            "https://www.wikidata.org/wiki/Q10913144"
        ]
    },
    {
        "id": "mo-taipa-coloane-history-museum",
        "name_zh": "路氹历史馆",
        "name_original": "路氹歷史館 / Museu da História da Taipa e Coloane",
        "name_en": "Museum of Taipa and Coloane History",
        "region": "macau",
        "district": "氹仔",
        "category": "历史考古",
        "operator": "澳门特别行政区政府文化局",
        "founded_year": 2006,
        "status": "开放中",
        "address": "澳门氹仔告利雅施利华街",
        "coordinates": {"lat": 22.15244, "lng": 113.55570},
        "opening_hours": "10:00-18:00（17:30停止入场），逢星期一休馆",
        "admission": "免费入场",
        "official_url": "https://www.macaumuseum.gov.mo",
        "architect": None,
        "building_style": "建于1920年的薄荷绿配白色线条新古典主义两层葡式市政建筑（前海岛市政厅大楼）",
        "summary": "路氹历史馆于2006年5月7日对外开放，馆址为建于1920年的前海岛市政厅大楼，属新古典主义两层欧式建筑。馆内分为二层九个展室，完整呈现路环与氹仔两岛自新石器时代起的考古出土文物、昔日海岛村落生活、传统手工业（炮竹、造船、渔业）、宗教信仰及近代填海发展历程。",
        "highlights": [
            "前海岛市政厅大楼地下考古石室遗址及新石器时代文物",
            "路环与氹仔早期乡村民俗、天后与土地信仰文物",
            "路氹传统手工业（炮竹业、造船业、蚝业）专题展厅",
            "前海岛市政厅会议室及海岛行政沿革展"
        ],
        "wikimedia_query": "Museum of Taipa and Coloane History",
        "sources": [
            "https://www.macaotourism.gov.mo",
            "https://zh.wikipedia.org/wiki/路氹歷史館"
        ]
    },
    {
        "id": "mo-natural-agrarian-museum",
        "name_zh": "土地暨自然博物馆",
        "name_original": "土地暨自然博物館 / Museu da Natureza e Agrário",
        "name_en": "Natural and Agrarian Museum",
        "region": "macau",
        "district": "路环",
        "category": "自然科技",
        "operator": "澳门特别行政区政府市政署",
        "founded_year": 1997,
        "status": "开放中",
        "address": "澳门路环石排湾郊野公园内",
        "coordinates": {"lat": 22.1258, "lng": 113.5565},
        "opening_hours": "10:00-17:00（具体以公园最新公告为准）",
        "admission": "免费入场",
        "official_url": "https://www.iam.gov.mo",
        "architect": None,
        "building_style": "隐于石排湾郊野公园林荫间的传统岭南乡村庭院风貌展馆，白墙灰瓦",
        "summary": "土地暨自然博物馆于1997年3月21日开幕，坐落于路环石排湾郊野公园内。博物馆以澳门的自然地理、生态环境和早期农村生活为主题，展示澳门动植物标本、地质矿产、传统农耕渔业工具及中式厨房民居场景，是澳门主要的自然生态科普与乡土教育基地。",
        "highlights": [
            "澳门自然地理、植被、昆虫与鸟类动物标本展区",
            "昔日路环、氹仔乡村传统农具及渔业工具",
            "早期离岛农村厨房及民居生活复原场景"
        ],
        "wikimedia_query": "Natural and Agrarian Museum Macau",
        "sources": [
            "https://en.wikipedia.org/wiki/Natural_and_Agrarian_Museum",
            "https://www.macaotourism.gov.mo"
        ]
    },
    {
        "id": "mo-macao-giant-panda-information-centre",
        "name_zh": "澳门大熊猫资讯中心（含澳门大熊猫馆）",
        "name_original": "澳門大熊貓資訊中心（連澳門大熊貓館）",
        "name_en": "Macao Giant Panda Information Centre (with Pavilion)",
        "region": "macau",
        "district": "路环",
        "category": "自然科技",
        "operator": "澳门特别行政区政府市政署",
        "founded_year": 2011,
        "status": "开放中",
        "address": "澳门路环石排湾郊野公园内",
        "coordinates": {"lat": 22.1266, "lng": 113.5591},
        "opening_hours": "资讯中心 10:00-17:00；大熊猫馆 10:00-13:00及14:00-17:00（16:45停止入馆），逢星期一休馆（遇公众假期顺延）",
        "admission": "免费入场",
        "official_url": "https://www.iam.gov.mo",
        "architect": None,
        "building_style": "扇形半透明穹顶生态展馆与两层科普资讯中心，融合石排湾山坡林地地形",
        "summary": "澳门大熊猫馆于2011年启用，连同毗邻的两层高澳门大熊猫资讯中心坐落于路环石排湾郊野公园内。资讯中心设有多功能影视厅、互动生态展区及图书角，向公众普及大熊猫及珍稀野生动物保育知识，与大熊猫馆、土地暨自然博物馆共同构成路环自然科普聚落。",
        "highlights": [
            "扇形设计大熊猫室内活动场及户外生态栖息区",
            "大熊猫资讯中心两层互动科普展区与影视厅",
            "保育图书角及特色生态主题纪念印章体验"
        ],
        "wikimedia_query": "Macao Giant Panda Pavilion",
        "sources": [
            "https://www.iam.gov.mo",
            "https://www.macaotourism.gov.mo",
            "https://en.wikipedia.org/wiki/Macao_Giant_Panda_Pavilion"
        ]
    },
    {
        "id": "mo-macao-tea-culture-house",
        "name_zh": "澳门茶文化馆",
        "name_original": "澳門茶文化館 / Casa Cultural de Chá de Macau",
        "name_en": "Macao Tea Culture House",
        "region": "macau",
        "district": "望德堂区",
        "category": "文化民俗",
        "operator": "澳门特别行政区政府市政署",
        "founded_year": 2005,
        "status": "开放中",
        "address": "澳门罗利老马路卢廉若公园内",
        "coordinates": {"lat": 22.199778, "lng": 113.547778},
        "opening_hours": "09:00-19:00，逢星期一休馆（公众假期照常开放）",
        "admission": "免费入场",
        "official_url": "https://www.iam.gov.mo",
        "architect": "Carlos Marreiros（马若龙）",
        "building_style": "中葡合璧风格建筑，橙黄葡式外墙与中式瓦顶融合，掩映于苏州园林风貌的卢廉若公园中",
        "summary": "澳门茶文化馆于2005年6月1日揭幕，由建筑师马若龙设计，建于苏州园林风格的卢廉若公园内，是澳门首家以茶文化为主题的博物馆。建筑结合葡萄牙外立面色彩与中国传统瓦顶，系统展示澳门自17世纪作为东西方茶叶贸易中转港的历史、中国茶艺及葡萄牙与欧洲饮茶文化。",
        "highlights": [
            "葡式黄墙与中式瓦顶融合的标志性园林展馆",
            "澳门早期茶叶出口贸易历史图文及旧式茶庄模型",
            "历代紫砂茶具、外销茶箱及中西茶艺展示"
        ],
        "wikimedia_query": "Macao Tea Culture House",
        "sources": [
            "https://en.wikipedia.org/wiki/Macao_Tea_Culture_House",
            "https://www.macaotourism.gov.mo"
        ]
    },
    {
        "id": "mo-pawnshop-exhibition",
        "name_zh": "典当业展示馆（德成按）",
        "name_original": "典當業展示館（德成按） / Espaço Patrimonial de Uma Casa de Penhores Tradicional",
        "name_en": "Heritage Exhibition of a Traditional Pawnshop Business (Tak Seng On)",
        "region": "macau",
        "district": "大堂区",
        "category": "文化民俗",
        "operator": "澳门特别行政区政府文化局",
        "founded_year": 2003,
        "status": "开放中",
        "address": "澳门新马路396号",
        "coordinates": {"lat": 22.190, "lng": 113.540},
        "opening_hours": "10:30-19:00（18:30停止入场），每月第一个星期一休馆（公众假期照常开放）",
        "admission": "免费入场",
        "official_url": "https://www.icm.gov.mo",
        "architect": None,
        "building_style": "建于1917年的传统广东大押建筑，含当楼与货楼（碉楼式青砖防火防盗高塔）",
        "summary": "典当业展示馆位于始建于1917年的传统当铺“德成按”旧址，2003年3月21日修复开幕，曾获联合国教科文组织亚太区文物古迹保护奖嘉许奖。展馆完整保留高大“遮羞板”、高柜台、青砖“货楼”碉楼与钢门铁窗，生动再现上世纪初期澳门典当业的经营流程与行业暗语。",
        "highlights": [
            "高逾两米的木质遮羞板与防盗高柜台",
            "碉楼式青砖货楼、铁栏窗及历年当票与账簿",
            "传统典当行业秤具、算盘及运作流程复原"
        ],
        "wikimedia_query": "Tak Seng On Pawnshop",
        "sources": [
            "https://www.icm.gov.mo",
            "https://www.museums.gov.mo",
            "https://en.wikipedia.org/wiki/Tak_Seng_On"
        ]
    },
    {
        "id": "mo-taipa-houses-museum",
        "name_zh": "龙环葡韵住宅式博物馆",
        "name_original": "龍環葡韻住宅式博物館 / Casas-Museu da Taipa",
        "name_en": "Taipa Houses-Museum",
        "region": "macau",
        "district": "氹仔",
        "category": "文化民俗",
        "operator": "澳门特别行政区政府文化局",
        "founded_year": 1999,
        "status": "开放中",
        "address": "澳门氹仔海边马路",
        "coordinates": {"lat": 22.153889, "lng": 113.559935},
        "opening_hours": "10:00-19:00（18:30停止入场），逢星期一休馆",
        "admission": "免费入场",
        "official_url": "https://www.icm.gov.mo",
        "architect": None,
        "building_style": "五幢1921年建成的薄荷绿配白边葡式滨海别墅建筑群，被列为“澳门八景”之一",
        "summary": "龙环葡韵住宅式博物馆由五幢建于1921年的翠绿色葡萄牙式海边住宅组成，曾为离岛高级官员官邸。经修缮后于1999年作为博物馆对外开放，是“澳门八景”之一。建筑群现规划为“葡韵生活馆”“汇艺廊”“创荟馆”“风貌馆”及“迎宾馆”，集中呈现20世纪初土生葡人家庭生活面貌与中葡交流文化。",
        "highlights": [
            "五幢薄荷绿葡式住宅群与红树林湿地景观",
            "葡韵生活馆：20世纪初土生葡人家庭起居陈设与服饰复原",
            "汇艺廊与创荟馆：常态化展出葡语国家及本地文化艺术作品"
        ],
        "wikimedia_query": "Taipa Houses-Museum",
        "sources": [
            "https://www.icm.gov.mo",
            "https://www.macaotourism.gov.mo",
            "https://en.wikipedia.org/wiki/Taipa_Houses%E2%80%93Museum"
        ]
    },
    {
        "id": "mo-sacred-art-crypt",
        "name_zh": "天主教艺术博物馆与墓室",
        "name_original": "天主教藝術博物館與墓室 / Museu de Arte Sacra e Cripta",
        "name_en": "Museum of Sacred Art and Crypt",
        "region": "macau",
        "district": "圣安多尼堂区",
        "category": "宗教文物",
        "operator": "澳门特别行政区政府文化局",
        "founded_year": 1996,
        "status": "开放中",
        "address": "澳门大三巴牌坊后（圣保禄教堂遗址内）",
        "coordinates": {"lat": 22.1975, "lng": 113.5406},
        "opening_hours": "09:00-18:00（17:30停止入场），逢星期二下午休馆（星期二09:00-14:00开放，公众假期照常）",
        "admission": "免费入场",
        "official_url": "https://www.macaumuseum.gov.mo",
        "architect": None,
        "building_style": "隐建于17世纪圣保禄教堂遗址主祭坛后方及地下墓室之石筑与现代保护架构空间",
        "summary": "天主教艺术博物馆与墓室于1996年落成开放，建于世界遗产大三巴牌坊（圣保禄教堂遗址）主祭坛后方地下。墓室安放了17世纪在日本长崎等地殉道的传教士遗骨，并可见原教堂花岗岩基础。相邻的博物馆展出澳门天主教会及修会珍藏的圣像油画、金银圣器、祭衣及宗教雕刻。",
        "highlights": [
            "17世纪殉道传教士遗骨安放墓室与圣保禄教堂地基遗迹",
            "油画《圣弥额尔大天神》（Saint Michael the Archangel）等早期天主教名作",
            "金银十字架、圣杯、圣物箱及东亚天主教雕塑艺术品"
        ],
        "wikimedia_query": "Museum of Sacred Art and Crypt Macau",
        "sources": [
            "https://www.museums.gov.mo",
            "https://www.macaumuseum.gov.mo",
            "https://en.wikipedia.org/wiki/Museum_of_Sacred_Art_and_Crypt"
        ]
    },
    {
        "id": "mo-st-dominic-treasury",
        "name_zh": "玫瑰堂圣物宝库",
        "name_original": "玫瑰堂聖物寶庫 / Tesouro de Arte Sacra da Igreja de São Domingos",
        "name_en": "Treasure of Sacred Art of St. Dominic's Church",
        "region": "macau",
        "district": "大堂区",
        "category": "宗教文物",
        "operator": "天主教澳门教区",
        "founded_year": 1997,
        "status": "开放中",
        "address": "澳门板樟堂前地（玫瑰圣母堂内）",
        "coordinates": {"lat": 22.19472, "lng": 113.54056},
        "opening_hours": "10:00-18:00（具体维护安排以官方通告为准）",
        "admission": "免费入场",
        "official_url": "https://www.museums.gov.mo",
        "architect": None,
        "building_style": "设于1587年始建之巴洛克风格明黄白边玫瑰圣母堂三层钟楼内",
        "summary": "玫瑰堂由西班牙道明会传教士始建于1587年，属世界遗产“澳门历史城区”核心教堂。1997年，教会将教堂后侧三层高钟楼修缮并辟为圣物宝库对外开放，珍藏约300余件16至19世纪澳门天主教弥撒礼器、油画、象牙圣像、金银十字架与花地玛巡游圣物，以及旧教堂铜钟。",
        "highlights": [
            "玫瑰堂三层巴洛克明黄钟楼与古铜大钟",
            "约300件16至19世纪弥撒金银圣器、木雕及象牙圣像",
            "早期圣经油画、刺绣祭衣与天主教法蒂玛巡游礼器"
        ],
        "wikimedia_query": "St Dominic Church Macau",
        "sources": [
            "https://www.museums.gov.mo",
            "https://www.macaumuseum.gov.mo",
            "https://www.macaotourism.gov.mo"
        ]
    },
    {
        "id": "mo-holy-house-of-mercy-museum",
        "name_zh": "仁慈堂博物馆",
        "name_original": "仁慈堂博物館 / Museu da Santa Casa da Misericórdia",
        "name_en": "Museum of the Holy House of Mercy",
        "region": "macau",
        "district": "大堂区",
        "category": "宗教文物",
        "operator": "澳门仁慈堂",
        "founded_year": 2001,
        "status": "开放中",
        "address": "澳门议事亭前地（仁慈堂大楼二楼，入口位于仁慈堂右巷2号）",
        "coordinates": {"lat": 22.19361, "lng": 113.54028},
        "opening_hours": "10:00-13:00及14:30-17:30，逢星期一及公众假期休馆",
        "admission": "成人10澳门元；学生及65岁以上长者免费",
        "official_url": "https://www.scmm.mo",
        "architect": None,
        "building_style": "纯白色新古典主义双层拱廊历史建筑（18世纪中叶主楼，1905年增建欧式拱廊立面）",
        "summary": "澳门仁慈堂由澳门首任主教贾尼路于1569年创立，是澳门历史最悠久的慈善机构。仁慈堂博物馆位于议事亭前地标志性白色新古典主义仁慈堂大楼二楼，于2001年设立。馆内收藏1569年起仁慈堂原始手抄会章、贾尼路主教半身铜像、18至19世纪欧洲与亚洲瓷器、天主教祭器及历史档案。",
        "highlights": [
            "1569年创立的仁慈堂手抄《会章》原件复制及慈善史料",
            "澳门首任主教贾尼路（Belchior Carneiro）头颅遗物与铜像",
            "仁慈堂珍藏之明清外销青花瓷及天主教金银圣器"
        ],
        "wikimedia_query": "Holy House of Mercy Macau",
        "sources": [
            "https://www.scmm.mo",
            "https://www.macaotourism.gov.mo",
            "https://en.wikipedia.org/wiki/Holy_House_of_Mercy"
        ]
    },
    {
        "id": "mo-st-joseph-seminary-treasure",
        "name_zh": "圣若瑟修院藏珍馆",
        "name_original": "聖若瑟修院藏珍館 / Tesouro de Arte Sacra do Seminário de São José",
        "name_en": "Treasure of Sacred Art of St. Joseph's Seminary",
        "region": "macau",
        "district": "风顺堂区",
        "category": "宗教文物",
        "operator": "澳门特别行政区政府文化局与天主教澳门教区合作",
        "founded_year": 2016,
        "status": "开放中",
        "address": "澳门三巴仔横街（圣若瑟修院圣堂旁）",
        "coordinates": {"lat": 22.1919, "lng": 113.5397},
        "opening_hours": "10:00-17:00，逢星期三休馆（公众假期照常开放）",
        "admission": "免费入场",
        "official_url": "https://www.macaotourism.gov.mo",
        "architect": None,
        "building_style": "1728年创立之巴洛克风格修院建筑群旁历史藏珍室（圣堂落成于1758年）",
        "summary": "圣若瑟修院由耶稣会士创办于1728年，其圣堂落成于1758年，是澳门历史城区内极具巴洛克艺术风格的宗教建筑。藏珍馆由澳门文化局与澳门教区合作设立，集中展示修院数百年来积攒的珍贵宗教文物，包括圣方济各·沙勿略臂骨圣物箱、油画、古籍善本、金属圣器与雕塑。",
        "highlights": [
            "东方宗徒圣方济各·沙勿略（St. Francis Xavier）圣髑匣",
            "巴洛克时期油画、木雕及金银礼器",
            "圣若瑟修院珍藏早期拉丁文与中文古籍文献"
        ],
        "wikimedia_query": "St Joseph's Seminary and Church Macau",
        "sources": [
            "https://www.macaotourism.gov.mo",
            "https://zh.wikipedia.org/wiki/聖若瑟修院及聖堂"
        ]
    },
    {
        "id": "mo-house-of-macao-literature",
        "name_zh": "澳门文学馆",
        "name_original": "澳門文學館 / Casa da Literatura de Macau",
        "name_en": "House of Macao Literature",
        "region": "macau",
        "district": "望德堂区",
        "category": "文化民俗",
        "operator": "澳门特别行政区政府文化局",
        "founded_year": 2022,
        "status": "开放中",
        "address": "澳门荷兰园大马路95号A-B座",
        "coordinates": {"lat": 22.19913, "lng": 113.54730},
        "opening_hours": "10:00-18:00（17:30停止入场），逢星期一休馆（公众假期照常开放）",
        "admission": "免费入场",
        "official_url": "https://www.clm.gov.mo",
        "architect": None,
        "building_style": "1920年代葡萄牙风貌两层淡黄白边历史住宅建筑，属荷兰园大马路建筑群",
        "summary": "澳门文学馆于2022年9月17日正式对外开放，坐落于建于1920年代的葡式历史别墅群内，毗邻塔石广场。馆内设常设展厅、专题展厅、阅览室及庭院，系统梳理中葡双语澳门文学的起源与演变，收藏历代作家手稿、绝版报刊与代表作，并打造了标志性的“书封面墙”装置。",
        "highlights": [
            "象征澳门文学过去、现在与未来的“书封面墙”装置",
            "中葡双语文学发展脉络常设展与多媒体阅读空间",
            "本地文学名家手稿、早期刊物与著作收藏"
        ],
        "wikimedia_query": "House of Macao Literature",
        "sources": [
            "https://www.clm.gov.mo",
            "https://www.macaotourism.gov.mo",
            "https://zh.wikipedia.org/wiki/澳門文學館"
        ]
    },
    {
        "id": "mo-jao-tsung-i-academy",
        "name_zh": "饶宗颐学艺馆",
        "name_original": "饒宗頤學藝館 / Academia Jao Tsung-I",
        "name_en": "Jao Tsung-I Academy",
        "region": "macau",
        "district": "望德堂区",
        "category": "艺术美术",
        "operator": "澳门特别行政区政府文化局",
        "founded_year": 2015,
        "status": "开放中",
        "address": "澳门荷兰园大马路95号C-D座",
        "coordinates": {"lat": 22.1993, "lng": 113.5474},
        "opening_hours": "10:00-18:00（17:30停止入场），逢星期一休馆（公众假期照常开放）",
        "admission": "免费入场",
        "official_url": "https://www.ajti.gov.mo",
        "architect": None,
        "building_style": "1920年代新古典主义风格两层葡式历史住宅建筑，属荷兰园大马路建筑群",
        "summary": "饶宗颐学艺馆于2015年开馆，与塔石艺文馆、澳门文学馆同属荷兰园大马路95号历史建筑群。展馆致力于推广国学大师饶宗颐教授的学术研究与书画艺术成就，常设展厅陈列饶公捐赠的书画墨宝、印章、学术专著及生平资料，并设图书室与讲堂。",
        "highlights": [
            "国学大师饶宗颐亲赠之书法、山水及人物画作",
            "饶宗颐汉学研究专著、手稿及文房印章陈列",
            "二楼图书室与学术讲座文化交流空间"
        ],
        "wikimedia_query": "Jao Tsung-I Academy Macau",
        "sources": [
            "https://www.macaotourism.gov.mo",
            "https://www.wikidata.org/wiki/Q25410786"
        ]
    },
    {
        "id": "mo-tap-seac-gallery",
        "name_zh": "塔石艺文馆",
        "name_original": "塔石藝文館 / Galeria Tap Seac",
        "name_en": "Tap Seac Gallery",
        "region": "macau",
        "district": "望德堂区",
        "category": "艺术美术",
        "operator": "澳门特别行政区政府文化局",
        "founded_year": 2003,
        "status": "开放中",
        "address": "澳门荷兰园大马路95号",
        "coordinates": {"lat": 22.1993, "lng": 113.5474},
        "opening_hours": "10:00-19:00（视具体展览档期而定）",
        "admission": "免费入场",
        "official_url": "https://www.icm.gov.mo",
        "architect": None,
        "building_style": "建于20世纪初的两层南欧新古典主义住宅建筑，室内设两口古井并改建为现代通透美术展厅",
        "summary": "塔石艺文馆于2003年启用，坐落于荷兰园大马路95号历史建筑群内，是澳门文化局辖下重要的视觉艺术与当代艺术展览场地。原为贵族住宅，改造时巧妙保留建筑原貌与室内两口古井结构，常年举办本土、内地及国际艺术家的绘画、雕塑、摄影、设计与装置艺术展览。",
        "highlights": [
            "南欧新古典主义老宅改造的挑高艺术展厅",
            "展厅地面保留的原住宅两口古井建筑遗存",
            "常年承办“艺文荟澳”及国内外视觉艺术联展"
        ],
        "wikimedia_query": "Tap Seac Gallery Macau",
        "sources": [
            "https://www.macaotourism.gov.mo",
            "https://www.icm.gov.mo"
        ]
    },
    {
        "id": "mo-patane-night-watch-house",
        "name_zh": "沙梨头更馆",
        "name_original": "沙梨頭更館 / Casa do Guarda de Patane",
        "name_en": "Patane Night Watch House",
        "region": "macau",
        "district": "圣安多尼堂区",
        "category": "文化民俗",
        "operator": "澳门特别行政区政府文化局",
        "founded_year": 2015,
        "status": "开放中",
        "address": "澳门麻子街52至54号（沙梨头土地庙旁）",
        "coordinates": {"lat": 22.20194, "lng": 113.53944},
        "opening_hours": "10:00-18:00（17:30停止入场），逢星期一休馆（公众假期照常开放）",
        "admission": "免费入场",
        "official_url": "https://www.culturalheritage.mo",
        "architect": None,
        "building_style": "澳门及珠三角罕见保存的清末传统砖木结构单层更馆建筑",
        "summary": "沙梨头更馆是澳门乃至珠三角地区目前唯一幸存的传统更馆建筑，经澳门文化局修复后于2015年12月18日正式开放。馆内以“澳门更练”“更馆建筑”等展区展示昔日更夫击锣敲梆、守望相助、防火防盗的民间社区制度，同时展示沙梨头旧区生活风貌与历史口述资料。",
        "highlights": [
            "珠三角唯一现存的清末传统砖木更馆原址",
            "传统打更器具（铜锣、竹梆、灯笼）及更练制服展示",
            "沙梨头旧区守望相助文化与口述历史影像"
        ],
        "wikimedia_query": "Patane Night Watch House Macau",
        "sources": [
            "https://www.culturalheritage.mo",
            "https://www.macaotourism.gov.mo",
            "https://zh.wikipedia.org/wiki/沙梨頭更館"
        ]
    },
    {
        "id": "mo-master-lu-ban-woodcraft-museum",
        "name_zh": "鲁班先师木工艺陈列馆",
        "name_original": "魯班先師木工藝陳列館",
        "name_en": "Exhibition Room of Master Lu Ban's Woodcraft Works",
        "region": "macau",
        "district": "圣安多尼堂区",
        "category": "文化民俗",
        "operator": "澳门特别行政区政府文化局",
        "founded_year": 2015,
        "status": "开放中",
        "address": "澳门庇山耶街39至41号（上架行会馆内）",
        "coordinates": {"lat": 22.1965, "lng": 113.5382},
        "opening_hours": "10:00-18:00，逢星期三休馆（公众假期照常开放）",
        "admission": "免费入场",
        "official_url": "https://www.culturalheritage.mo",
        "architect": None,
        "building_style": "始建于清道光二十年（1840年）的传统岭南木艺行业会馆（青砖硬山顶木构）",
        "summary": "鲁班先师木工艺陈列馆设于始建于1840年的历史建筑上架行会馆内，2015年7月修缮开幕。馆内展出逾80件传统木工工具（如锯、刨、凿、墨斗、鲁班尺）以及榫卯构件模型与鲁班锁体验装置，展现澳门传统木工艺及获列入非遗名录的鲁班信俗文化。",
        "highlights": [
            "1840年清代上架行会馆原貌木构建筑与脱盐加固保护遗迹",
            "逾80件传统木作锯、刨、凿、墨斗及鲁班尺实物",
            "传统中式榫卯建筑构件模型与鲁班锁互动体验"
        ],
        "wikimedia_query": "Master Lu Ban Woodcraft Works Macau",
        "sources": [
            "https://www.macaotourism.gov.mo",
            "https://www.icm.gov.mo"
        ]
    },
    {
        "id": "mo-na-tcha-exhibition-room",
        "name_zh": "大三巴哪咤展馆",
        "name_original": "大三巴哪咤展館 / Sala de Exposições de Na Tcha junto às Ruínas de S. Paulo",
        "name_en": "The Na Tcha Exhibition Room",
        "region": "macau",
        "district": "圣安多尼堂区",
        "category": "文化民俗",
        "operator": "澳门特别行政区政府文化局",
        "founded_year": 2012,
        "status": "开放中",
        "address": "澳门茨林围6号（大三巴牌坊旁哪咤庙毗邻）",
        "coordinates": {"lat": 22.1976, "lng": 113.5403},
        "opening_hours": "10:00-18:00（17:30停止入场），逢星期三休馆（公众假期照常开放）",
        "admission": "免费入场",
        "official_url": "https://www.macaotourism.gov.mo",
        "architect": None,
        "building_style": "毗邻大三巴哪咤庙的小型现代玻璃与旧砖墙结合展示空间",
        "summary": "大三巴哪咤展馆于2012年启用，紧邻世界遗产大三巴哪咤庙与圣保禄学院遗址西翼。展馆旨在保护并推广2014年列入国家级非物质文化遗产名录的“哪咤信俗”，展出哪咤太子出巡仪仗神轿、传统祭典照片，以及地面下保护展示的圣保禄学院考古墙基遗迹。",
        "highlights": [
            "国家级非物质文化遗产“哪咤信俗”历史与神轿仪仗",
            "大三巴哪咤庙香火节庆纪实影像",
            "展馆地坪下原址展示的圣保禄学院西翼建筑考古遗址"
        ],
        "wikimedia_query": "Na Tcha Exhibition Room Macau",
        "sources": [
            "https://www.macaotourism.gov.mo",
            "https://www.cdqq.gov.mo"
        ]
    },
    {
        "id": "mo-xian-xinghai-memorial-museum",
        "name_zh": "冼星海纪念馆",
        "name_original": "冼星海紀念館 / Museu Memorial de Xian Xinghai",
        "name_en": "Xian Xinghai Memorial Museum",
        "region": "macau",
        "district": "望德堂区",
        "category": "纪念馆",
        "operator": "澳门特别行政区政府文化局",
        "founded_year": 2019,
        "status": "开放中",
        "address": "澳门俾利喇街151至153号（美副将大马路交界）",
        "coordinates": {"lat": 22.2036, "lng": 113.5467},
        "opening_hours": "10:00-18:00（17:30停止入场），逢星期二休馆（公众假期照常开放）",
        "admission": "免费入场",
        "official_url": "https://www.icm.gov.mo",
        "architect": None,
        "building_style": "1950年代建成的两层高折衷主义浅粉/灰白独栋别墅，前院矗立冼星海铜像",
        "summary": "冼星海纪念馆于2019年11月23日开幕，坐落于俾利喇街两层别墅建筑内，纪念出生于澳门的人民音乐家冼星海。馆内通过珍贵手稿、证件、乐器、历史照片及多媒体音响装置，展现其成长历程、《黄河大合唱》创作背景及在抗战时期的音乐贡献。",
        "highlights": [
            "《黄河大合唱》相关珍贵乐谱手稿文献与复制件",
            "冼星海在巴黎求学及延安时期使用过的物品与证件",
            "互动音乐体验区与庭院冼星海立式铜像"
        ],
        "wikimedia_query": "Xian Xinghai Memorial Museum Macau",
        "sources": [
            "https://www.icm.gov.mo",
            "https://zh.wikipedia.org/wiki/冼星海紀念館"
        ]
    },
    {
        "id": "mo-former-residence-of-ye-ting",
        "name_zh": "叶挺将军故居",
        "name_original": "葉挺將軍故居 / Antiga Residência do General Ye Ting",
        "name_en": "Former Residence of General Ye Ting",
        "region": "macau",
        "district": "望德堂区",
        "category": "纪念馆",
        "operator": "澳门特别行政区政府文化局",
        "founded_year": 2014,
        "status": "开放中",
        "address": "澳门贾伯乐提督街76号",
        "coordinates": {"lat": 22.2006, "lng": 113.5443},
        "opening_hours": "10:00-18:00（17:30停止入场），逢星期三休馆（公众假期照常开放）",
        "admission": "免费入场",
        "official_url": "https://www.macaumuseum.gov.mo",
        "architect": None,
        "building_style": "1920年代典型两层高西式独栋民居别墅，白墙绿百叶窗配前后庭院",
        "summary": "叶挺将军故居位于贾伯乐提督街76号，叶挺将军1932年至1942年间曾携家眷居于此处，并在澳开展抗日救亡工作。故居经修复后于2014年5月28日对外开放，一楼复原当年客厅、餐厅与书房等生活场景，二楼专题陈列叶挺将军生平及在澳时期史料与家庭照片。",
        "highlights": [
            "复原1930年代叶挺将军与家人生活的客厅、饭厅及卧房场景",
            "叶挺将军在澳门生活与参与抗日活动的珍贵历史照片",
            "庭院内将军半身铜像与旧居历史建筑结构"
        ],
        "wikimedia_query": "Former Residence of General Ye Ting Macau",
        "sources": [
            "https://www.macaumuseum.gov.mo",
            "https://www.macaotourism.gov.mo"
        ]
    },
    {
        "id": "mo-sun-yat-sen-pharmacy-site",
        "name_zh": "中西药局旧址（草堆街80号）",
        "name_original": "中西藥局舊址 / Antiga Farmácia Chong Sai",
        "name_en": "Former Chong Sai Pharmacy",
        "region": "macau",
        "district": "圣安多尼堂区",
        "category": "纪念馆",
        "operator": "澳门特别行政区政府文化局",
        "founded_year": 2016,
        "status": "开放中",
        "address": "澳门草堆街80号",
        "coordinates": {"lat": 22.1995, "lng": 113.5391},
        "opening_hours": "10:00-18:00（17:30停止入场），逢星期二休馆（公众假期照常开放）",
        "admission": "免费入场",
        "official_url": "https://www.culturalheritage.mo",
        "architect": None,
        "building_style": "清末传统两层砖木结构广州/澳门式铺屋（金字瓦顶、趟拢木门与天井）",
        "summary": "草堆街80号中西药局旧址由孙中山先生于1893年创立，是其早年在澳门悬壶济世、行医并酝酿革命思想的重要场所，亦是澳门现存较具特色的传统商铺民居。2016年底修复完成后作为专题展示空间对外开放，介绍孙中山在澳行医历程与原铺屋的建筑考古及修缮技术。",
        "highlights": [
            "孙中山1893年创立中西药局的原始商铺两进格局与天井",
            "传统青砖铺屋修缮工艺及考古地层展示窗口",
            "孙中山在澳行医及早期革命活动文献展板"
        ],
        "wikimedia_query": "Chong Sai Pharmacy Macau",
        "sources": [
            "https://www.culturalheritage.mo",
            "https://www.macaotourism.gov.mo",
            "https://www.museums.gov.mo"
        ]
    },
    {
        "id": "mo-mandarin-house",
        "name_zh": "郑家大屋（含郑观应纪念馆）",
        "name_original": "鄭家大屋 / Casa do Mandarim",
        "name_en": "Mandarin's House (with Zheng Guanying Memorial)",
        "region": "macau",
        "district": "风顺堂区",
        "category": "历史考古",
        "operator": "澳门特别行政区政府文化局",
        "founded_year": 2010,
        "status": "开放中",
        "address": "澳门龙头左巷10号（阿婆井前地对面）",
        "coordinates": {"lat": 22.19129, "lng": 113.53646},
        "opening_hours": "10:00-18:00（17:30停止入场），逢星期三休馆（公众假期照常开放）",
        "admission": "免费入场",
        "official_url": "https://www.culturalheritage.mo",
        "architect": None,
        "building_style": "约建于1869年前之岭南传统大宅院落群，融汇灰塑、趟拢门、满洲窗与西式百叶门楣装饰，占地约4000平方米",
        "summary": "郑家大屋是中国近代著名思想家、实业家郑观应的故居，其名著《盛世危言》便在此撰写完成。作为澳门现存规模最大的家族式院落大宅（世界遗产“澳门历史城区”组成部分），经大规模修复后于2010年开放，宅内并设郑观应纪念馆，展示郑观应生平思想及中西合璧的建筑特色。",
        "highlights": [
            "余庆堂、积善堂与通奉第牌匾及长达120米的进深轴线",
            "郑观应撰写《盛世危言》专题展区与郑观应纪念馆",
            "岭南灰塑、趟拢门、贝壳窗与西式灰泥拱楣交融工艺"
        ],
        "wikimedia_query": "Mandarin's House Macau",
        "sources": [
            "https://www.culturalheritage.mo",
            "https://www.museums.gov.mo",
            "https://en.wikipedia.org/wiki/Mandarin%27s_House"
        ]
    },
    {
        "id": "mo-lou-kau-mansion",
        "name_zh": "卢家大屋",
        "name_original": "盧家大屋 / Casa de Lou Kau",
        "name_en": "Lou Kau Mansion",
        "region": "macau",
        "district": "大堂区",
        "category": "历史考古",
        "operator": "澳门特别行政区政府文化局",
        "founded_year": 2005,
        "status": "开放中",
        "address": "澳门大堂巷7号",
        "coordinates": {"lat": 22.194222, "lng": 113.541222},
        "opening_hours": "10:00-18:00（17:30停止入场），逢星期一休馆（公众假期照常开放）",
        "admission": "免费入场",
        "official_url": "https://www.culturalheritage.mo",
        "architect": None,
        "building_style": "清末两层青砖厚墙西关大屋形制，结合满洲彩色玻璃窗、岭南砖雕灰塑与葡萄牙百叶装饰",
        "summary": "卢家大屋约落成于1889年，为澳门富商卢华绍（卢九）家族旧宅，属世界遗产“澳门历史城区”核心民居。大屋以传统广东青砖建筑格局为骨，细部广泛采用满洲彩色玻璃窗、灰塑、木雕屏风与葡式假天花、铸铁栏杆，是澳门中西建筑美学交融的杰出缩影。",
        "highlights": [
            "典型岭南两进院落格局与通风采光天井设计",
            "精美的满洲彩色玻璃窗、蚝壳窗、砖雕及灰塑",
            "西式石膏装饰天花与澳门世遗手工技艺展示活动"
        ],
        "wikimedia_query": "Lou Kau Mansion Macau",
        "sources": [
            "https://www.culturalheritage.mo",
            "https://www.wh.mo",
            "https://en.wikipedia.org/wiki/Lou_Kau_Mansion"
        ]
    },
    {
        "id": "mo-iam-gallery",
        "name_zh": "市政署画廊",
        "name_original": "市政署畫廊 / Galeria do Instituto para os Assuntos Municipais",
        "name_en": "Municipal Affairs Bureau Gallery",
        "region": "macau",
        "district": "大堂区",
        "category": "艺术美术",
        "operator": "澳门特别行政区政府市政署",
        "founded_year": None,
        "status": "开放中",
        "address": "澳门亚美打利庇卢大马路（新马路）163号市政署大楼地下",
        "coordinates": {"lat": 22.1933, "lng": 113.5396},
        "opening_hours": "09:00-21:00（仅于举办文化艺术展览期间对外开放）",
        "admission": "免费入场",
        "official_url": "https://www.iam.gov.mo",
        "architect": None,
        "building_style": "设于建于1784年之新古典主义市政署大楼（原议事公局/民政总署大楼）地下展厅",
        "summary": "市政署画廊（原称民政总署画廊）位于世界遗产市政署大楼地下，是澳门历史最悠久且具代表性的公共艺术展览场地之一。依托议事亭前地的核心位置，画廊于各类展览档期内免费向市民及游客开放，定期举办本土及国内外书法、绘画、摄影与市政历史文化主题展览。",
        "highlights": [
            "世界遗产市政署大楼新古典主义拱廊与葡式青花瓷砖墙裙",
            "地下通透画廊常态化主办本土书画摄影及文化特展",
            "毗邻大楼后方葡式喷泉庭院及市政署图书馆"
        ],
        "wikimedia_query": "Leal Senado Building Macau",
        "sources": [
            "https://www.macaotourism.gov.mo",
            "https://www.iam.gov.mo"
        ]
    },
    {
        "id": "mo-mount-fortress",
        "name_zh": "大炮台（圣保禄炮台）",
        "name_original": "大炮台（聖保祿炮台） / Fortaleza do Monte",
        "name_en": "Mount Fortress",
        "region": "macau",
        "district": "圣安多尼堂区",
        "category": "历史考古",
        "operator": "澳门特别行政区政府文化局",
        "founded_year": 1626,
        "status": "开放中",
        "address": "澳门博物馆前地（柿山之巅）",
        "coordinates": {"lat": 22.1956, "lng": 113.5467},
        "opening_hours": "07:00-19:00",
        "admission": "免费入场（炮台内之澳门博物馆另行购票）",
        "official_url": "https://www.wh.mo",
        "architect": None,
        "building_style": "17世纪初耶稣会修筑之不规则四边形花岗岩棱堡防御工事，面积约8000平方米",
        "summary": "大炮台（圣保禄炮台）建于1617至1626年间，由耶稣会士设计兴建，曾为澳门古代军事防御系统的核心，长期为军事禁区，1965年解禁并先后用作气象台及1998年落成的澳门博物馆所在。作为“澳门历史城区”世界遗产核心古迹，平台保留古铜炮台与垛口，可全方位俯瞰澳门半岛。",
        "highlights": [
            "17世纪花岗岩棱堡城墙及保存完好的古铁铸大炮",
            "1998年嵌建于炮台地下的澳门博物馆与大炮台花园",
            "俯瞰澳门历史城区与新葡京天际线的全景平台"
        ],
        "wikimedia_query": "Fortaleza do Monte Macau",
        "sources": [
            "https://www.wh.mo",
            "https://www.culturalheritage.mo",
            "https://en.wikipedia.org/wiki/Fortaleza_do_Monte"
        ]
    },
    {
        "id": "mo-guia-fortress-lighthouse",
        "name_zh": "东望洋炮台、灯塔与圣母雪地殿教堂",
        "name_original": "東望洋炮台、燈塔及聖母雪地殿聖堂 / Fortaleza da Guia",
        "name_en": "Guia Fortress, Lighthouse and Chapel",
        "region": "macau",
        "district": "望德堂区",
        "category": "历史考古",
        "operator": "澳门特别行政区政府文化局",
        "founded_year": 1622,
        "status": "开放中",
        "address": "澳门东望洋山山顶",
        "coordinates": {"lat": 22.1965, "lng": 113.5497},
        "opening_hours": "炮台及询问处 09:00-18:00（17:30停止入场）；圣母雪地殿教堂 10:00-17:00；灯塔内部不开放",
        "admission": "免费入场",
        "official_url": "https://www.wh.mo",
        "architect": None,
        "building_style": "17世纪葡式山顶军事堡垒与小圣堂，配1865年建成之白墙红顶圆柱形灯塔",
        "summary": "东望洋炮台位于澳门半岛最高点东望洋山之巅，始建于1622年，是世界遗产“澳门历史城区”的重要组成部分。炮台内设有建于同期的圣母雪地殿小教堂，内藏罕见的中西合璧彩色壁画；建于1865年的东望洋灯塔更是中国海岸第一座现代灯塔，其坐标长期用作世界地图上澳门的地理基准点。",
        "highlights": [
            "东望洋灯塔（1865年启用）：中国沿海第一座现代灯塔",
            "圣母雪地殿教堂内珍贵的中西合璧圣经主题彩色壁画",
            "17世纪山顶军事防御工事与高台俯瞰澳门半岛景观"
        ],
        "wikimedia_query": "Guia Fortress Macau",
        "sources": [
            "https://www.wh.mo",
            "https://www.culturalheritage.mo",
            "https://www.macaotourism.gov.mo"
        ]
    },
    {
        "id": "mo-kun-iam-ecumenical-centre",
        "name_zh": "观音莲花苑",
        "name_original": "觀音蓮花苑 / Centro Ecuménico Kun Iam",
        "name_en": "Kun Iam Ecumenical Centre",
        "region": "macau",
        "district": "大堂区",
        "category": "宗教文物",
        "operator": "澳门特别行政区政府文化局",
        "founded_year": 1999,
        "status": "开放中",
        "address": "澳门新口岸孙逸仙大马路对开人工岛",
        "coordinates": {"lat": 22.1867, "lng": 113.5518},
        "opening_hours": "户外空间 07:00-23:00；苑内展厅 10:00-18:00（逢星期五休馆，公众假期照常）",
        "admission": "免费入场",
        "official_url": "https://www.culturalheritage.mo",
        "architect": "Cristina Rocha Leiria（李洁莲）",
        "building_style": "现代雕塑地标，总高32米（20米青铜观音立像与7米莲花座，内设两层圆穹形文化展厅）",
        "summary": "观音莲花苑于1999年3月21日揭幕，是“中葡友好纪念物”系列最后一件作品，由葡萄牙女建筑师兼雕塑家李洁莲设计。总高32米的青铜观音像立于人工岛七米莲花座上，底座内部设有多功能展厅、宗教图书角及绘制于穹顶的壁画，以倡导不同宗教文明的和平共融与对话。",
        "highlights": [
            "总高32米、重50吨的青铜观音与莲花座雕塑",
            "莲花座内部穹顶壁画（郭桓与琥茹创作）",
            "东方哲学与宗教文化主题图书室及多功能展厅"
        ],
        "wikimedia_query": "Kun Iam Ecumenical Centre Macau",
        "sources": [
            "https://www.culturalheritage.mo",
            "https://www.macaotourism.gov.mo",
            "https://zh.wikipedia.org/wiki/觀音蓮花苑"
        ]
    },
    {
        "id": "mo-iec-long-firecracker-factory",
        "name_zh": "益隆炮竹厂旧址（含历史影像馆）",
        "name_original": "益隆炮竹廠舊址 / Antiga Fábrica de Panchões Iec Long",
        "name_en": "Former Iec Long Firecracker Factory",
        "region": "macau",
        "district": "氹仔",
        "category": "历史考古",
        "operator": "澳门特别行政区政府文化局（部分展馆与综合度假企业活化合作）",
        "founded_year": 2022,
        "status": "开放中",
        "address": "澳门氹仔施督宪正街",
        "coordinates": {"lat": 22.1550, "lng": 113.5584},
        "opening_hours": "园区参观游径及展厅日常开放（具体时间以文化局最新公告为准）",
        "admission": "免费入场",
        "official_url": "https://www.icm.gov.mo",
        "architect": None,
        "building_style": "占地约2万平方米的百年传统炮竹工业园遗址，由砖石瓦顶防爆工房、水道与老榕林构成",
        "summary": "益隆炮竹厂旧址是澳门目前保存最完整的百年炮竹工业遗址，见证了20世纪澳门三大传统手工业之一的炮竹业盛衰。经文化局修缮活化后于2022年起对外开放，园内设参观游径与“烟花三月”等主题常设展览，并利用原机械打引房辟建结合数字艺术的“益隆炮竹厂历史影像馆”与环幕影院。",
        "highlights": [
            "澳门仅存最完整的百年炮竹工业作坊、浆引房及安全水道布局",
            "益隆炮竹厂历史影像馆（流光溢彩──益隆百年荣光）",
            "全澳首个LED环幕影院沉浸式体验项目《悦赏澳门》"
        ],
        "wikimedia_query": "Iec Long Firecracker Factory Macau",
        "sources": [
            "https://www.macaotourism.gov.mo",
            "https://www.sandschina.com",
            "https://www.gdhmo.gov.cn"
        ]
    },
    {
        "id": "mo-lai-chi-vun-shipyards",
        "name_zh": "荔枝碗船厂片区（含造船业展示馆）",
        "name_original": "荔枝碗船廠片區 / Estaleiros Navais de Lai Chi Vun",
        "name_en": "Lai Chi Vun Shipyards",
        "region": "macau",
        "district": "路环",
        "category": "海事交通",
        "operator": "澳门特别行政区政府文化局",
        "founded_year": 2023,
        "status": "开放中",
        "address": "澳门路环荔枝碗马路",
        "coordinates": {"lat": 22.1221, "lng": 113.5504},
        "opening_hours": "日常开放（具体展览及市集时段以官方最新公告为准）",
        "admission": "免费入场",
        "official_url": "https://www.culturalheritage.mo",
        "architect": None,
        "building_style": "华南现存规模最大的木结构及铁皮棚架滨海造船工业遗存建筑群",
        "summary": "荔枝碗船厂片区位于路环西南岸，是华南保存规模最大且最具代表性的传统造船工业遗址之一。片区经特区政府修缮活化并于2023年起分阶段开放，转化为滨水历史文旅空间。其中“造船业展示馆”集中展出老船匠工具、传统渔船模型与片区造船工艺史料，延续路环百年造船文化记忆。",
        "highlights": [
            "华南地区保存最完整的木船厂棚架建筑群与滑道遗迹",
            "造船业展示馆：传统木造船工匠“架撑”工具与渔船模型",
            "活化滨水文化市集、多媒体记忆展墙与观景廊道"
        ],
        "wikimedia_query": "Lai Chi Vun Shipyards Coloane",
        "sources": [
            "https://www.culturalheritage.mo",
            "https://www.macaotourism.gov.mo",
            "https://zh.wikipedia.org/wiki/荔枝碗船廠片區"
        ]
    },
    {
        "id": "mo-our-lady-of-ka-ho-village",
        "name_zh": "九澳圣母村（盼望之地——澳门痲疯病院舍历史档案展）",
        "name_original": "九澳聖母村 / Vila de Nossa Senhora de Ká Hó",
        "name_en": "Village of Our Lady of Ka Ho",
        "region": "macau",
        "district": "路环",
        "category": "历史考古",
        "operator": "澳门特别行政区政府文化局",
        "founded_year": 2021,
        "status": "开放中",
        "address": "澳门路环九澳圣母马路九澳村",
        "coordinates": {"lat": 22.132, "lng": 113.582},
        "opening_hours": "日常开放（部分小屋展厅按文化局公告时段开放）",
        "admission": "免费入场",
        "official_url": "https://www.icm.gov.mo",
        "architect": "Oseo Acconci（夏刚志，1966年七苦圣母小堂设计）",
        "building_style": "1885年始建之欧式山林院舍小屋群，配1966年现代三角形几何立面七苦圣母小堂",
        "summary": "九澳圣母村是澳门仅存的痲疯病院旧址，始建于1885年，1960年代经胡子義神父倡议更名为圣母村。经文化局全面修缮，2021年11月重开并常设《盼望之地──澳门痲疯病院舍历史档案展》，通过历史文献与复原院舍讲述人道医疗救援故事；村内九澳七苦圣母小堂由意大利建筑师夏刚志设计，极具建筑史价值。",
        "highlights": [
            "常设展《盼望之地──澳门痲疯病院舍历史档案展》",
            "1966年三角形几何现代主义教堂——九澳七苦圣母小堂",
            "北门外青铜十架苦像雕塑与静谧山林历史院舍建筑群"
        ],
        "wikimedia_query": "Our Lady of Sorrows Church Ka Ho Macau",
        "sources": [
            "https://www.icm.gov.mo",
            "https://www.culturalheritage.mo",
            "https://www.gov.mo"
        ]
    },
    {
        "id": "mo-navy-yard-no1",
        "name_zh": "澳门当代艺术中心・海事工房1号",
        "name_original": "澳門當代藝術中心・海事工房1號 / Oficinas Navais N.º 1",
        "name_en": "Macao Contemporary Art Center - Navy Yard No. 1",
        "region": "macau",
        "district": "风顺堂区",
        "category": "艺术美术",
        "operator": "澳门特别行政区政府文化局（妈阁塘片区活化空间）",
        "founded_year": None,
        "status": "开放中",
        "address": "澳门妈阁上街（妈阁塘片区）",
        "coordinates": None,
        "opening_hours": "10:00-19:00（视具体展览档期而定）",
        "admission": "免费入场",
        "official_url": "https://www.macaotourism.gov.mo",
        "architect": None,
        "building_style": "始创于1884年的原澳门政府船坞（嘉路士一世船坞）机械室，高挑工业砖木与钢构厂房",
        "summary": "海事工房1号位于妈阁塘片区，前身是原澳门政府船坞（嘉路士一世船坞）的机械室。经修缮活化后转变为“澳门当代艺术中心・海事工房1号”，保留高挑的工业厂房结构与历史肌理，常年作为视觉艺术、装置艺术、非遗文化大展及实验性演艺的重要据点。",
        "highlights": [
            "高挑工业风百年政府船坞机械室空间肌理",
            "妈阁塘片区活化枢纽，毗邻海事工房2号及妈阁庙",
            "定期举行高规格当代艺术与跨界文化专题展"
        ],
        "wikimedia_query": "Navy Yard No 1 Macau",
        "sources": [
            "https://www.macaotourism.gov.mo",
            "https://zh.wikipedia.org/wiki/澳門政府船塢"
        ]
    },
    {
        "id": "mo-sun-yat-sen-memorial-house",
        "name_zh": "澳门国父纪念馆（孙中山纪念馆）",
        "name_original": "澳門國父紀念館 / Casa Memorial de Sun Yat-Sen",
        "name_en": "Dr. Sun Yat-sen Memorial House",
        "region": "macau",
        "district": "望德堂区",
        "category": "纪念馆",
        "operator": "私人/驻澳台北经济文化办事处",
        "founded_year": 1958,
        "status": "开放中",
        "address": "澳门文第士街1号",
        "coordinates": {"lat": 22.1999, "lng": 113.5490},
        "opening_hours": "10:00-17:00，逢星期二休馆",
        "admission": "免费入场",
        "official_url": "https://www.teco-mo.org",
        "architect": None,
        "building_style": "1930年代建成的三层高伊斯兰摩尔风格拱廊洋房，红白相间尖拱与凉台",
        "summary": "澳门国父纪念馆于1958年正式对外开放，建筑建于1930年代，呈独特的伊斯兰摩尔式红白拱廊建筑风格，曾是孙中山先生之元配夫人卢慕贞晚年居所。馆内保留孙中山当年使用过的家具、书桌、字画、照片、革命文物以及广州起义相关史料，庭院中竖立着孙中山全身铜像。",
        "highlights": [
            "澳门罕见的伊斯兰摩尔式三层红白拱廊历史洋房",
            "孙中山先生原用家具、亲笔墨宝与历史照片",
            "卢慕贞夫人晚年起居陈设及庭院孙中山全身铜像"
        ],
        "wikimedia_query": "Sun Yat-sen Memorial House Macau",
        "sources": [
            "https://www.teco-mo.org",
            "https://www.museums.gov.mo",
            "https://en.wikipedia.org/wiki/Dr._Sun_Yat-sen_Memorial_House"
        ]
    },
    {
        "id": "mo-lin-zexu-memorial-museum",
        "name_zh": "澳门林则徐纪念馆",
        "name_original": "澳門林則徐紀念館 / Museu Memorial de Lin Zexu de Macau",
        "name_en": "Lin Zexu Memorial Museum of Macau",
        "region": "macau",
        "district": "花地玛堂区",
        "category": "纪念馆",
        "operator": "澳门莲峰庙慈善值理会",
        "founded_year": 1997,
        "status": "开放中",
        "address": "澳门罅些喇提督大马路（莲峰庙内）",
        "coordinates": {"lat": 22.2096, "lng": 113.5473},
        "opening_hours": "09:00-17:00，逢星期一及强制性假期休馆",
        "admission": "成人5澳门元；8岁以下儿童及65岁以上长者3澳门元",
        "official_url": "https://www.macaotourism.gov.mo",
        "architect": None,
        "building_style": "毗邻莲峰庙传统岭南庙宇的中式红墙灰瓦现代纪念展馆",
        "summary": "澳门林则徐纪念馆于1997年11月开幕，建于清代钦差大臣林则徐1839年巡阅澳门时曾驻节的莲峰庙内。馆内通过蜡像场景、虎门销烟与澳门鸦片贸易模型、历史图片及文献，再现林则徐巡阅澳门及领导中国近代禁烟运动的史实，馆前矗立花岗岩林则徐雕像。",
        "highlights": [
            "林则徐1839年巡阅澳门莲峰庙接见葡方官员复原蜡像场景",
            "虎门销烟池与早期澳门中葡帆船贸易船只模型",
            "禁烟历史档案、图文展板及馆前林则徐石雕像"
        ],
        "wikimedia_query": "Lin Zexu Memorial Museum Macau",
        "sources": [
            "https://www.macaotourism.gov.mo",
            "https://zh.wikipedia.org/wiki/澳門林則徐紀念館"
        ]
    },
    {
        "id": "mo-kiang-wu-historical-museum",
        "name_zh": "镜湖历史纪念馆",
        "name_original": "鏡湖歷史紀念館",
        "name_en": "Kiang Wu Hospital History Heritage Museum",
        "region": "macau",
        "district": "圣安多尼堂区",
        "category": "纪念馆",
        "operator": "镜湖医院慈善会",
        "founded_year": 1989,
        "status": "开放中",
        "address": "澳门连胜街镜湖医院大院内",
        "coordinates": {"lat": 22.1996, "lng": 113.5423},
        "opening_hours": "逢星期六 15:00-15:40（其余时间及公众假期闭馆，团体可提前预约）",
        "admission": "免费入场",
        "official_url": "https://www.macaumemory.mo",
        "architect": None,
        "building_style": "设于镜湖医院院内之历史纪念馆，门前矗立身披医生袍的孙中山铜像",
        "summary": "镜湖历史纪念馆由镜湖医院慈善会创建于1989年，2001年扩建，位于澳门历史最悠久的华人医疗慈善机构镜湖医院内。馆内典藏镜湖逾百年发展档案、孙中山在澳行医文献以及抗日战争时期支援前线救护的珍贵史料，已被列入国家级抗战纪念设施、遗址名录。",
        "highlights": [
            "国家级抗战纪念设施、遗址名录收录之历史馆舍",
            "镜湖医院支援抗战救护军民及培训医护人员的珍贵档案",
            "孙中山在镜湖行医借银契据史料及门前白袍医生铜像"
        ],
        "wikimedia_query": "Kiang Wu Hospital Macau",
        "sources": [
            "https://www.macaumemory.mo",
            "https://www.gov.mo",
            "https://www.prdculture.org.cn"
        ]
    },
    {
        "id": "mo-tung-sin-tong-archive-museum",
        "name_zh": "同善堂历史档案陈列馆",
        "name_original": "同善堂歷史檔案陳列館",
        "name_en": "Tung Sin Tong Historical Archive Exhibition Hall",
        "region": "macau",
        "district": "圣安多尼堂区",
        "category": "历史考古",
        "operator": "澳门同善堂",
        "founded_year": 2012,
        "status": "开放中",
        "address": "澳门庇山耶街55号（同善堂旧址大楼）",
        "coordinates": {"lat": 22.1951, "lng": 113.5384},
        "opening_hours": "09:30-17:30，逢星期二及法定假期休馆",
        "admission": "免费入场",
        "official_url": "https://www.tstexhibition.org.mo",
        "architect": None,
        "building_style": "始建于1924年的传统岭南与西式折衷主义三层骑楼商业慈善大楼",
        "summary": "同善堂历史档案陈列馆于2012年12月10日值澳门同善堂成立120周年之际揭幕，馆址为建于1924年的同善堂总部旧楼。馆内设常设展与历史文物展区，通过百年赈济账簿、赠医施药票据、药房木柜、牌匾与老照片，生动展现澳门华人传统慈善互助体系的百年坚守。",
        "highlights": [
            "1924年建成的同善堂历史大楼原貌木梯与旧式药堂",
            "同善堂百余年赠医施药、派米赈灾与免费教育珍贵档案",
            "历史中医药柜、旧牌匾及早年筹款义演实物"
        ],
        "wikimedia_query": "Tung Sin Tong Historical Archive Exhibition Hall",
        "sources": [
            "https://www.tstexhibition.org.mo",
            "https://www.culturalheritage.mo"
        ]
    },
    {
        "id": "mo-macao-souvenir-museum",
        "name_zh": "澳门手信博物馆",
        "name_original": "澳門手信博物館",
        "name_en": "Macau Museum of Souvenir",
        "region": "macau",
        "district": "风顺堂区",
        "category": "特色专题",
        "operator": "私人（钜记饼家慈善会）",
        "founded_year": 2011,
        "status": "开放中",
        "address": "澳门妈阁斜巷23号友成大厦第二座地下ABC铺",
        "coordinates": None,
        "opening_hours": "每日约09:00-19:00（随相连店铺营业时间略有微调）",
        "admission": "免费入场",
        "official_url": None,
        "architect": None,
        "building_style": "设于居民大厦地铺内与饼店连通的小型主题展示空间，内仿澳门怀旧街景外墙",
        "summary": "澳门手信博物馆由钜记饼家于2011年设立，据称是全球首间以“手信（伴手礼）”为题材的私人专题博物馆。馆区紧邻妈阁庙及港务局大楼并与店铺相连，陈列百余件澳门手信行业历史物件，包括早期木制饼模、老字号铁牌、旧式月饼包装纸与流动售卖车等。",
        "highlights": [
            "早期澳门传统木制杏仁饼模与月饼包装纸藏品",
            "旧时饼家招牌铁牌与手推木车复原",
            "互动展示及仿澳门老街牌楼主题拍照墙"
        ],
        "wikimedia_query": "Macau Museum of Souvenir",
        "sources": [
            "https://zh.wikipedia.org/wiki/澳門手信博物館"
        ]
    },
    {
        "id": "mo-orient-foundation-casa-garden",
        "name_zh": "东方基金会画廊（东方基金会会址）",
        "name_original": "東方基金會會址 / Fundação Oriente (Casa Garden)",
        "name_en": "Orient Foundation Gallery (Casa Garden)",
        "region": "macau",
        "district": "圣安多尼堂区",
        "category": "艺术美术",
        "operator": "东方基金会（Fundação Oriente）",
        "founded_year": 1989,
        "status": "开放中",
        "address": "澳门白鸽巢前地13号",
        "coordinates": {"lat": 22.20005, "lng": 113.53984},
        "opening_hours": "10:00-19:00，逢星期一休馆",
        "admission": "免费入场",
        "official_url": "https://www.wh.mo",
        "architect": None,
        "building_style": "建于1770年的粉白相间两层新古典主义葡式贵族别墅（原贾梅士博物馆）",
        "summary": "东方基金会会址（Casa Garden）建于1770年，原为葡国贵族花园别墅，历史上曾用作英国东印度公司及贾梅士博物馆馆址，属世界遗产“澳门历史城区”组成部分。现为东方基金会驻澳机构，常设艺廊空间定期免费举办葡萄牙及亚洲艺术家的绘画、雕塑、摄影及陶瓷展。",
        "highlights": [
            "1770年落成的新古典主义葡式历史别墅与前庭花园",
            "曾作贾梅士博物馆与东印度公司所在地的深厚历史底蕴",
            "常年免费开放的当代艺术与葡亚文化交流特展厅"
        ],
        "wikimedia_query": "Casa Garden Macau",
        "sources": [
            "https://www.wh.mo",
            "https://www.macaotourism.gov.mo",
            "https://www.wikidata.org/wiki/Q5047829"
        ]
    },
    {
        "id": "mo-10-fantasia",
        "name_zh": "疯堂十号创意园",
        "name_original": "瘋堂十號創意園 / 10 Fantasia",
        "name_en": "10 Fantasia",
        "region": "macau",
        "district": "望德堂区",
        "category": "艺术美术",
        "operator": "望德堂区创意产业促进会（非牟利）",
        "founded_year": 2008,
        "status": "开放中",
        "address": "澳门望德堂区疯堂斜巷10号",
        "coordinates": {"lat": 22.19770, "lng": 113.54436},
        "opening_hours": "11:00-18:00，逢星期一休馆",
        "admission": "免费入场",
        "official_url": "https://www.10fantasia.com",
        "architect": None,
        "building_style": "建于1919年的三层高粉红白边新古典主义葡式大宅",
        "summary": "疯堂十号创意园坐落于望德堂区建于1919年的新古典主义三层历史洋房内，于2008年正式启用。作为独立非牟利文化创意展示与孵化基地，园内设多个专题展室、艺术家工作室、版画与摄影作坊及露天庭院，致力于支持与展示澳门本土艺术、设计、音乐与文创作品。",
        "highlights": [
            "1919年粉红色新古典主义三层葡式历史别墅",
            "十余个独立艺术展室与本地艺术家驻场工作室",
            "版画、摄影与文创工作坊及周末文化交流活动"
        ],
        "wikimedia_query": "10 Fantasia Macau",
        "sources": [
            "https://www.10fantasia.com",
            "https://www.macaotourism.gov.mo"
        ]
    },
    {
        "id": "mo-albergue-scm",
        "name_zh": "仁慈堂婆仔屋（婆仔屋文创空间）",
        "name_original": "仁慈堂婆仔屋 / Albergue SCM",
        "name_en": "Albergue SCM (Old Ladies' House)",
        "region": "macau",
        "district": "望德堂区",
        "category": "艺术美术",
        "operator": "仁慈堂婆仔屋文化创意空间",
        "founded_year": None,
        "status": "开放中",
        "address": "澳门望德堂区疯堂斜巷8号",
        "coordinates": {"lat": 22.19762, "lng": 113.54450},
        "opening_hours": "园区及展厅一般约为 11:00/12:00-19:30/20:00（各空间略有不同）",
        "admission": "免费入场",
        "official_url": "https://www.scmm.mo",
        "architect": None,
        "building_style": "两幢逾百年历史的明黄色葡式拱廊老宅与双棵百年古樟庭院",
        "summary": "仁慈堂婆仔屋位于望德堂区疯堂斜巷，由两幢逾百年历史的明黄色葡萄牙式建筑围合而成，因二战时收容难民和贫苦老人而得名。活化后成为极具人气的文创艺术园区，内设D1/D2艺术画廊空间、手作坊及展演场地，常年举办跨界展览、电影放映、音乐会与市集。",
        "highlights": [
            "明黄色百年葡式双幢建筑与庭院内两棵百年古樟树",
            "常设艺廊画展、国际设计海报与建筑艺术交流展",
            "望德堂历史文创街区核心地标与手作文化市集"
        ],
        "wikimedia_query": "Albergue SCM Macau",
        "sources": [
            "https://www.macaotourism.gov.mo",
            "https://www.scmm.mo"
        ]
    },
    {
        "id": "mo-ox-warehouse",
        "name_zh": "牛房仓库（市政牧场旧址）",
        "name_original": "牛房倉庫 / Ox Warehouse (Antigo Matadouro Municipal)",
        "name_en": "Ox Warehouse",
        "region": "macau",
        "district": "花地玛堂区",
        "category": "艺术美术",
        "operator": "澳门特别行政区政府文化局（及合作民间艺术团体）",
        "founded_year": 2002,
        "status": "开放中",
        "address": "澳门美副将大马路与罅些喇提督大马路交界",
        "coordinates": {"lat": 22.20716, "lng": 113.54627},
        "opening_hours": "一般为10:00-19:00（按具体展览档期开放）",
        "admission": "免费入场",
        "official_url": "https://www.icm.gov.mo",
        "architect": None,
        "building_style": "前澳葡时代市政牲畜检疫牛房旧址，红瓦黄墙葡式折衷主义平房工业建筑",
        "summary": "牛房仓库前身为澳葡时期的市政牧场（检疫牛房）旧址，属极具历史特色的红瓦黄墙平房建筑群。自2000年代初由民间艺团活化后长期成为澳门先锋当代艺术、装置艺术与实验影像（如EXiM）的摇篮；2016年后职能收归文化局管理，2024-2026年持续作为当代艺术及科技影像展览空间运作。",
        "highlights": [
            "红瓦黄墙市政牧场百年历史工业空间",
            "澳门本土独立先锋艺术与装置艺术标志性据点",
            "常态化举办实验影像展、科技影像展与驻场创作展"
        ],
        "wikimedia_query": "Ox Warehouse Macau",
        "sources": [
            "https://www.icm.gov.mo",
            "https://oxwarehouse.blogspot.com/"
        ]
    },
    {
        "id": "mo-macao-design-centre",
        "name_zh": "澳门设计中心",
        "name_original": "澳門設計中心 / Centro de Design de Macau",
        "name_en": "Macau Design Centre",
        "region": "macau",
        "district": "花地玛堂区",
        "category": "艺术美术",
        "operator": "澳门设计师协会",
        "founded_year": 2014,
        "status": "开放中",
        "address": "澳门黑沙环制造厂巷5号",
        "coordinates": {"lat": 22.2084, "lng": 113.5493},
        "opening_hours": "星期二至日 11:00-19:00，逢星期一休馆",
        "admission": "免费入场",
        "official_url": "https://zh.wikipedia.org/wiki/澳門設計中心",
        "architect": None,
        "building_style": "由旧工业厂房活化改造而成的五层高现代设计创意综合大楼",
        "summary": "澳门设计中心由澳门设计师协会将黑沙环一幢旧厂房活化改造，于2014年11月15日正式启用，是澳门首个汇聚视觉传达、工业设计及环境设计的综合枢纽。大楼楼高五层，涵盖专业展览厅、设计师工作室、共用工作空间、咖啡馆及本土设计产品选物店，长期对外开放展示设计成果。",
        "highlights": [
            "旧工业厂房活化的五层现代创意设计空间",
            "常年策划本土与国际平面、建筑、工业设计展",
            "本地设计师品牌展销店及创意工作坊空间"
        ],
        "wikimedia_query": "Macau Design Centre",
        "sources": [
            "https://zh.wikipedia.org/wiki/澳門設計中心",
            "https://en.wikipedia.org/wiki/Macau_Design_Centre"
        ]
    },
    {
        "id": "mo-poly-mgm-museum",
        "name_zh": "保利美高梅博物馆",
        "name_original": "保利美高梅博物館 / Museu POLY MGM",
        "name_en": "POLY MGM Museum",
        "region": "macau",
        "district": "大堂区",
        "category": "历史考古",
        "operator": "私人（保利文化与美高梅联合打造）",
        "founded_year": 2024,
        "status": "开放中",
        "address": "澳门外港新填海区孙逸仙大马路澳门美高梅二楼",
        "coordinates": {"lat": 22.18583, "lng": 113.54722},
        "opening_hours": "星期一至五 11:00-19:00；星期六及日 10:00-19:00；公众假期 10:00-20:00（闭馆前30分钟停止入场）",
        "admission": "免费入场（建议提前于官方平台预约）",
        "official_url": "https://www.mgm.mo",
        "architect": None,
        "building_style": "面积近2000平方米的室内国家一级文物展陈空间，融合景泰蓝掐丝珐琅、中式斗拱藻井轨道顶与可移动LED屏",
        "summary": "保利美高梅博物馆于2024年11月2日正式开馆，由保利文化与美高梅联合打造，是首座建于酒店内部且严格按国家一级文物展陈标准建造的国际级专业博物馆。空间面积近2000平方米，融合传统藻井景泰蓝工艺与数字科技；开馆首展《蓝色飘带》聚焦海上丝绸之路，曾震撼展出四尊圆明园兽首铜像原件。",
        "highlights": [
            "按国家一级文物展陈标准建设的2000平方米顶级展馆",
            "开馆首展《蓝色飘带——探索神秘海域邂逅丝路遗珍》",
            "开馆初期重磅展出圆明园牛首、虎首、猴首、猪首铜像原件",
            "中式藻井斗拱结构融合景泰蓝掐丝珐琅及OLED互动展柜"
        ],
        "wikimedia_query": "MGM Macau",
        "sources": [
            "https://www.mgm.mo",
            "https://www.macaotourism.gov.mo"
        ]
    },
    {
        "id": "mo-grand-lisboa-palace-art-gallery",
        "name_zh": "上葡京艺术文化展馆",
        "name_original": "上葡京藝術文化展館 / Galeria de Arte do Grand Lisboa Palace",
        "name_en": "Grand Lisboa Palace Art Gallery",
        "region": "macau",
        "district": "路氹",
        "category": "艺术美术",
        "operator": "私人（澳娱综合度假股份有限公司）",
        "founded_year": 2024,
        "status": "开放中",
        "address": "澳门路氹澳门上葡京综合度假村二楼213号（西门入口）",
        "coordinates": {"lat": 22.1441, "lng": 113.5742},
        "opening_hours": "每日 11:00-19:00（18:00停止入场）",
        "admission": "免费入场（部分特展建议提前于官网预约）",
        "official_url": "https://art.sjmresorts.com",
        "architect": None,
        "building_style": "设于新古典主义融合中西装饰之上葡京度假村二楼的现代沉浸式多媒体展馆",
        "summary": "上葡京艺术文化展馆位于澳门上葡京综合度假村二楼，是澳娱综合倾力打造的常设艺术文化空间。核心常设展《葡京：澳门故事》以180度环幕影像、八大互动展区与数字化考证呈现澳门五百多年中西交融历史；同场设有“藏京阁”，定期展示清朝宫廷艺术珍品与中华传统文化瑰宝。",
        "highlights": [
            "常设展《葡京：澳门故事》（180度环幕与八大澳门地标互动展区）",
            "“藏京阁”专题展区（如清朝宫廷艺术等珍贵中华工艺品）",
            "度假村西翼大堂委约艺术作品《乐园—上葡京》（霍凯盛作）"
        ],
        "wikimedia_query": "Grand Lisboa Palace Macau",
        "sources": [
            "https://www.sjmresorts.com",
            "https://www.macaotourism.gov.mo"
        ]
    },
    {
        "id": "mo-galaxy-art",
        "name_zh": "银河艺萃",
        "name_original": "銀河藝萃 / GalaxyArt",
        "name_en": "GalaxyArt",
        "region": "macau",
        "district": "路氹",
        "category": "艺术美术",
        "operator": "私人（银河娱乐集团）",
        "founded_year": None,
        "status": "开放中",
        "address": "澳门路氹“澳门银河”综合度假城时尚汇1楼",
        "coordinates": {"lat": 22.1481, "lng": 113.5554},
        "opening_hours": "每日 10:00-22:00（具体特展期间或略有微调）",
        "admission": "免费入场",
        "official_url": "https://www.galaxymacau.com",
        "architect": None,
        "building_style": "位于高端综合度假城购物空间内的现代极简白立方非牟利艺术展厅",
        "summary": "银河艺萃（GalaxyArt）是设于“澳门银河”时尚汇一楼的常设非牟利当代艺术空间。场馆致力于促进多元文化与艺术普及交流，常年免费推出国内外知名及新锐艺术家的跨界主题展览，涵盖当代绘画、非遗竹艺扎作、潮流装置、琉璃与数字艺术等丰富题材。",
        "highlights": [
            "常设非牟利免费当代艺术展厅",
            "多元跨界展览（如《竹艺飞跃》、铂晶及油画当代艺术特展）",
            "连接澳门银河时尚汇公共艺术装置群"
        ],
        "wikimedia_query": "Galaxy Macau",
        "sources": [
            "https://www.galaxymacau.com",
            "https://www.macaotourism.gov.mo"
        ]
    },
    {
        "id": "mo-art-on-23-morpheus",
        "name_zh": "新濠天地“艺赏二十三”（摩珀斯）",
        "name_original": "新濠天地「藝賞二十三」 / Art on 23",
        "name_en": "Art on 23 (Morpheus, City of Dreams)",
        "region": "macau",
        "district": "路氹",
        "category": "艺术美术",
        "operator": "私人（新濠博亚娱乐）",
        "founded_year": None,
        "status": "开放中",
        "address": "澳门路氹连贯公路新濠天地摩珀斯酒店23楼",
        "coordinates": {"lat": 22.1499, "lng": 113.5665},
        "opening_hours": "随酒店高层公共艺术导赏及展期开放（建议以官网公告为准）",
        "admission": "免费参观",
        "official_url": "https://www.cityofdreamsmacau.com",
        "architect": "Zaha Hadid Architects（扎哈·哈蒂建筑事务所设计摩珀斯大楼）",
        "building_style": "全球首座自由形态外骨骼钢结构超高层建筑内的高空当代艺术美术廊",
        "summary": "“艺赏二十三”（Art on 23）坐落于已故建筑大师扎哈·哈蒂设计的传奇建筑——新濠天地摩珀斯酒店23楼，是新濠“艺赏天地”永久当代艺术典藏的重要核心。空间展出多位国际顶级当代与潮流艺术大师作品，营造空中博物馆式的沉浸赏艺体验。",
        "highlights": [
            "扎哈·哈蒂设计摩珀斯自由形态外骨骼钢构高空空间",
            "美国艺术家 KAWS 标志性大型父子雕塑《Good Intentions（好意）》",
            "英国艺术家 Mr. Doodle 雕塑作品及国际当代艺术大师藏品"
        ],
        "wikimedia_query": "Morpheus Hotel Macau",
        "sources": [
            "https://www.cityofdreamsmacau.com"
        ]
    },
    {
        "id": "mo-um-museum-of-art",
        "name_zh": "澳门大学艺术博物馆",
        "name_original": "澳門大學藝術博物館 / Museu de Arte da Universidade de Macau",
        "name_en": "University of Macau Museum of Art",
        "region": "macau",
        "district": "氹仔",
        "category": "艺术美术",
        "operator": "澳门大学",
        "founded_year": 2023,
        "status": "开放中",
        "address": "澳门大学大马路澳门大学伍宜孙图书馆（E2）1楼及2楼（横琴校区）",
        "coordinates": {"lat": 22.13008, "lng": 113.54494},
        "opening_hours": "每日 10:00-19:00（具体以校方公告为准）",
        "admission": "免费入场",
        "official_url": "https://library.um.edu.mo/museum/zh/",
        "architect": None,
        "building_style": "设于现代主义大学核心图书馆大楼内的多展厅专业美术馆，总面积约2000平方米",
        "summary": "澳门大学艺术博物馆于2023年5月正式对外开放，坐落于澳大横琴校区伍宜孫图书馆（E2座）内，总面积约2000平方米，设多个专业展厅。该馆集收藏、展览、教学与学术交流功能于一体，常态化举办馆藏精品、师生创作及“艺文薈澳”高等院校国际艺术大展。",
        "highlights": [
            "总面积约2000平方米的两层现代化高校专业美术馆",
            "中外艺术藏品与澳大师生、教职员艺术作品常设展示",
            "“艺文薈澳”高等院校艺术展重要主场馆"
        ],
        "wikimedia_query": "University of Macau Wu Yee Sun Library",
        "sources": [
            "https://library.um.edu.mo/museum/zh/",
            "https://www.macaotourism.gov.mo",
            "https://www.gov.mo"
        ]
    },
    {
        "id": "mo-um-currency-museum",
        "name_zh": "澳门大学货币博物馆",
        "name_original": "澳門大學貨幣博物館",
        "name_en": "Currency Museum of University of Macau",
        "region": "macau",
        "district": "氹仔",
        "category": "特色专题",
        "operator": "澳门大学工商管理学院",
        "founded_year": 2017,
        "status": "开放中",
        "address": "澳门大学大马路澳门大学E22教学楼（工商管理学院内，横琴校区）",
        "coordinates": None,
        "opening_hours": "星期一至五 10:00-17:00，星期六、日及公众假期通常休馆",
        "admission": "免费入场",
        "official_url": "https://www.um.edu.mo",
        "architect": None,
        "building_style": "设于大学商学院大楼内的现代化教学型专业货币展馆",
        "summary": "澳门大学货币博物馆筹建于2017年，同年3月27日开幕（4月9日对外开放），是亚太地区极少见设于大学商学院内的展览教学型货币博物馆。馆内收藏丰富的古今中外货币、中国古代钱币、民国纸币及澳门发行限量纪念钞，系统讲述中港澳货币演变与澳门银行业发展史。",
        "highlights": [
            "中国古代货币与民国时期珍贵纸币实物",
            "澳门发行的历代流通货币及限量纪念钞",
            "东西方货币演进与澳门银行业发展历史专题"
        ],
        "wikimedia_query": "University of Macau",
        "sources": [
            "https://www.um.edu.mo",
            "https://www.bankofchina.com"
        ]
    },
    {
        "id": "mo-must-art-museum",
        "name_zh": "澳门科技大学美术馆",
        "name_original": "澳門科技大學美術館 / Museu de Arte da Universidade de Ciência e Tecnologia de Macau",
        "name_en": "MUST Art Gallery",
        "region": "macau",
        "district": "氹仔",
        "category": "艺术美术",
        "operator": "澳门科技大学人文艺术学院",
        "founded_year": 2020,
        "status": "开放中",
        "address": "澳门氹仔伟龙马路澳门科技大学R座综合教学大楼6楼",
        "coordinates": {"lat": 22.1525, "lng": 113.5683},
        "opening_hours": "配合大学学期及具体展览档期开放（前往前建议查询官网）",
        "admission": "免费入场",
        "official_url": "https://fa.must.edu.mo/",
        "architect": None,
        "building_style": "设于高校综合教学大楼六楼、面积约300平方米的现代学术美术馆",
        "summary": "澳门科技大学美术馆成立于2020年9月，位于澳科大R座综合教学大楼六楼，展厅面积约300平方米，集展览、收藏、研究与国际交流于一体。建馆以来承办多项国家艺术基金项目、陶艺与石窟文化特展、书画名家邀请展及青年学生创作展。",
        "highlights": [
            "多项国家艺术基金项目成果展示与海内外艺术交流展",
            "陶艺、石窟文化及书画名家主题特展",
            "澳门及大湾区青年艺术家年度创作平台"
        ],
        "wikimedia_query": "Macau University of Science and Technology",
        "sources": [
            "https://fa.must.edu.mo/",
            "https://www.must.edu.mo"
        ]
    },
    {
        "id": "mo-macao-wine-museum",
        "name_zh": "澳门葡萄酒博物馆",
        "name_original": "澳門葡萄酒博物館 / Museu do Vinho de Macau",
        "name_en": "Macau Wine Museum",
        "region": "macau",
        "district": "大堂区",
        "category": "特色专题",
        "operator": "澳门特别行政区政府旅游局（原营运方）",
        "founded_year": 1995,
        "status": "永久闭馆",
        "address": "澳门高美士街旅游活动中心地库（原址已改建为新澳门大赛车博物馆）",
        "coordinates": {"lat": 22.1947, "lng": 113.5527},
        "opening_hours": "已于2017年7月1日起永久关闭",
        "admission": "已永久闭馆",
        "official_url": None,
        "architect": None,
        "building_style": "原设于旅游活动中心地库、模仿葡国地窖酒庄氛围营造之1400平方米室内展馆（已拆除改建）",
        "summary": "澳门葡萄酒博物馆于1995年12月25日开幕，曾是亚洲首家葡萄酒博物馆，位于高美士街旅游活动中心地库，紧邻旧澳门大赛车博物馆，收藏上千种葡萄牙及各国年份葡萄酒与酿酒器具。因特区政府整体扩建澳门大赛车博物馆，该馆于2017年7月1日正式永久闭馆，原址改建为2021年重开的新大赛车博物馆，并未另设实体馆。",
        "highlights": [
            "曾为亚洲首座以葡萄酒文化为主题的专业博物馆（1995-2017）",
            "原馆藏包括上千款葡萄牙及世界各地年份葡萄酒、榨汁机与民族服饰",
            "历史文献与试酒区旧影现存于“澳门记忆”数码文史平台"
        ],
        "wikimedia_query": "Macau Wine Museum",
        "sources": [
            "https://zh.wikipedia.org/wiki/葡萄酒博物館",
            "https://www.macaumemory.mo",
            "https://www.dst.gov.mo"
        ]
    },
    {
        "id": "mo-jin-yong-library",
        "name_zh": "澳门金庸图书馆",
        "name_original": "澳門金庸圖書館",
        "name_en": "Macao Jin Yong Library",
        "region": "macau",
        "district": "大堂区",
        "category": "特色专题",
        "operator": "私人（原文化会馆运营）",
        "founded_year": 2003,
        "status": "永久闭馆",
        "address": "澳门新马路文化会馆二楼（德成按旁，原址）",
        "coordinates": {"lat": 22.190, "lng": 113.540},
        "opening_hours": "已于2014年1月15日起永久休业关闭",
        "admission": "已永久闭馆",
        "official_url": None,
        "architect": None,
        "building_style": "原设于新马路传统历史铺屋文化会馆二楼的专题图书馆展室",
        "summary": "澳门金庸图书馆于2003年3月开幕，是全球首家以武侠小说泰斗金庸为主题的专题图书馆，由金庸亲自授权并出任名誉顾问，馆藏逾800册多达15种文字版本的金庸著作及珍贵手稿。因新马路商铺租金持续飙升且租约未能达成一致，该馆于2014年1月15日正式休业关闭，至今未重开。",
        "highlights": [
            "全球首家获金庸亲自授权并揭幕的金庸主题图书馆（2003-2014）",
            "曾收藏涵盖15种语言版本逾800册金庸小说、绝版东南亚版序及手稿"
        ],
        "wikimedia_query": "Macau Jin Yong Library",
        "sources": [
            "https://www.macaumemory.mo",
            "https://www.mna.net.cn"
        ]
    }
]

required_fields = [
    "id", "name_zh", "name_original", "name_en", "region", "district",
    "category", "operator", "founded_year", "status", "address",
    "coordinates", "opening_hours", "admission", "official_url",
    "architect", "building_style", "summary", "highlights",
    "wikimedia_query", "sources"
]

# Verify integrity
ids = [m["id"] for m in museums]
assert len(ids) == len(set(ids)), "Duplicate IDs found!"

for m in museums:
    for f in required_fields:
        assert f in m, f"Missing field {f} in {m['id']}"
    assert m["region"] == "macau"
    c = m["coordinates"]
    if c is not None:
        assert 22.10 <= c["lat"] <= 22.23, f"Invalid lat {c['lat']} for {m['id']}"
        assert 113.52 <= c["lng"] <= 113.60, f"Invalid lng {c['lng']} for {m['id']}"

out_path = "/Users/mekzenx2/Documents/ChatGPT/博物馆网站/research/macau_museums.json"
with open(out_path, "w", encoding="utf-8") as f:
    json.dump(museums, f, ensure_ascii=False, indent=2)

# Re-read and verify valid JSON
with open(out_path, "r", encoding="utf-8") as f:
    loaded = json.load(f)

print(f"OK! Total museums written and validated: {len(loaded)}")
print("By status:", dict(Counter(m["status"] for m in loaded)))
print("By category:", dict(Counter(m["category"] for m in loaded)))
print("By district:", dict(Counter(m["district"] for m in loaded)))
print("With coordinates:", sum(1 for m in loaded if m["coordinates"] is not None))
print("Without coordinates (null):", [m["name_zh"] for m in loaded if m["coordinates"] is None])
