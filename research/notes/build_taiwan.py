# -*- coding: utf-8 -*-
"""Build and validate /Users/mekzenx2/Documents/ChatGPT/博物馆网站/research/taiwan_museums.json."""

import json
import re
from collections import Counter
from pathlib import Path

from part_north import NORTH_MUSEUMS
from part_central import CENTRAL_MUSEUMS
from part_south_east_islands import SOUTH_EAST_ISLANDS_MUSEUMS

OUTPUT_PATH = Path("/Users/mekzenx2/Documents/ChatGPT/博物馆网站/research/taiwan_museums.json")

REQUIRED_KEYS = [
    "id",
    "name_zh",
    "name_original",
    "name_en",
    "region",
    "district",
    "sub_region",
    "category",
    "operator",
    "founded_year",
    "status",
    "address",
    "coordinates",
    "opening_hours",
    "admission",
    "official_url",
    "architect",
    "building_style",
    "summary",
    "highlights",
    "wikimedia_query",
    "sources",
]

COUNTY_CITY_PREFIXES = [
    "台北市", "新北市", "基隆市", "桃园市", "新竹市", "新竹县", "宜兰县",
    "苗栗县", "台中市", "彰化县", "南投县", "云林县",
    "嘉义市", "嘉义县", "台南市", "高雄市", "屏东县",
    "花莲县", "台东县",
    "澎湖县", "金门县", "连江县",
]

def extract_county(district: str) -> str:
    for prefix in COUNTY_CITY_PREFIXES:
        if district.startswith(prefix):
            return prefix
    return district

def main():
    museums = []
    museums.extend(NORTH_MUSEUMS)
    museums.extend(CENTRAL_MUSEUMS)
    museums.extend(SOUTH_EAST_ISLANDS_MUSEUMS)

    # Check duplicate IDs
    ids = [m["id"] for m in museums]
    dup_ids = [k for k, v in Counter(ids).items() if v > 1]
    if dup_ids:
        raise ValueError(f"Duplicate IDs found: {dup_ids}")

    # Check required keys and normalize
    for m in museums:
        missing = [k for k in REQUIRED_KEYS if k not in m]
        if missing:
            raise ValueError(f"Museum {m.get('id')} missing keys: {missing}")
        assert m["region"] == "taiwan", f"Bad region for {m['id']}"
        assert m["sub_region"] in {"北部", "中部", "南部", "东部", "离岛"}, f"Bad sub_region: {m['id']}"
        if m["coordinates"] is not None:
            assert set(m["coordinates"].keys()) == {"lat", "lng"}, f"Bad coords keys for {m['id']}"
            assert isinstance(m["coordinates"]["lat"], (int, float))
            assert isinstance(m["coordinates"]["lng"], (int, float))
        assert isinstance(m["highlights"], list)
        assert isinstance(m["sources"], list)

    # Count stats
    by_sub_region = dict(Counter(m["sub_region"] for m in museums))
    by_category = dict(Counter(m["category"] for m in museums).most_common())
    by_status = dict(Counter(m["status"] for m in museums).most_common())
    by_county = dict(Counter(extract_county(m["district"]) for m in museums))
    ordered_counties = {k: by_county[k] for k in COUNTY_CITY_PREFIXES if k in by_county}
    for k, v in by_county.items():
        if k not in ordered_counties:
            ordered_counties[k] = v

    with_coords = sum(1 for m in museums if m["coordinates"] is not None)
    with_url = sum(1 for m in museums if m["official_url"])
    with_architect = sum(1 for m in museums if m["architect"])

    payload = {
        "region": "taiwan",
        "region_name_zh": "中国台湾",
        "generated_at": "2026-12-23",
        "official_statistics": {
            "source_agency": "台湾文化部《文化统计》、“博物之岛”平台及中华民国博物馆学会",
            "moc_museums_and_local_cultural_halls_2024": 343,
            "moc_museums_and_local_cultural_halls_2023": 348,
            "moc_accredited_museums_2024": 81,
            "moc_accredited_museums_2023": 79,
            "historical_trend_moc_total": {
                "2018": 328,
                "2019": 315,
                "2020": 324,
                "2021": 331,
                "2022": 348,
                "2023": 348,
                "2024": 343,
            },
            "broad_survey_note": "依台湾《博物馆法》专业认定并列入文化部常态统计之核心博物馆2024年为81家；含地方文化馆合计343家。若采最广义普查口径（含各类校园馆室、社区文物陈列室、民营小型展馆与观光工厂），历史累积讨论区间可达500–800余家。",
            "major_municipalities_cultural_venues_note": "依文化部“各县市文化及艺术场馆数量”统计（全国约460处，含国立及行政法人、中央与地方文化局处主管场馆）：",
            "major_municipalities_cultural_venues": {
                "台北市": "77–78 处（国立及行政法人12–13、中央主管8–9、地方主管53–57）",
                "台南市": "56–62 处（国立及行政法人3、中央主管1、地方主管49–52）",
                "高雄市": "39 处（国立及行政法人2、中央主管1–2、地方主管35–36）",
                "台中市": "31–33 处（国立及行政法人5、中央主管3–4、地方主管24）",
                "新北市": "25–27 处（国立及行政法人2、中央主管0、地方主管23–25）",
                "桃园市": "约 31 处（含公私立博物馆、地方文化馆及艺文场馆）",
            },
            "regional_concentration_note": "北部地区（台北、新北、基隆、桃园、新竹、宜兰）密度最高，占全台约35%–40%以上；中南部以台中、台南、高雄为枢纽；东部与离岛数量较少但原住民、史前考古、海岛与战地特色鲜明。",
            "sources": [
                "https://museums.moc.gov.tw/",
                "https://stat.moc.gov.tw/",
                "https://www.tmaroc.org.tw/",
                "https://zh.wikipedia.org/wiki/臺灣博物館列表",
            ],
        },
        "catalog_summary": {
            "total_count": len(museums),
            "counties_covered_count": len(ordered_counties),
            "by_sub_region": by_sub_region,
            "by_county_city": ordered_counties,
            "by_category": by_category,
            "by_status": by_status,
            "fields_coverage": {
                "with_verified_coordinates": with_coords,
                "with_official_url": with_url,
                "with_architect": with_architect,
            },
        },
        "museums": museums,
    }

    OUTPUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT_PATH.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    # Re-read and verify JSON validity
    loaded = json.loads(OUTPUT_PATH.read_text(encoding="utf-8"))
    print(f"JSON VALID: {OUTPUT_PATH}")
    print(f"Total museums: {loaded['catalog_summary']['total_count']}")
    print(f"Counties/cities covered: {loaded['catalog_summary']['counties_covered_count']}/22")
    print("By sub_region:", json.dumps(loaded["catalog_summary"]["by_sub_region"], ensure_ascii=False))
    print("By county/city:", json.dumps(loaded["catalog_summary"]["by_county_city"], ensure_ascii=False))
    print("By category:", json.dumps(loaded["catalog_summary"]["by_category"], ensure_ascii=False))
    print("By status:", json.dumps(loaded["catalog_summary"]["by_status"], ensure_ascii=False))
    print("Fields coverage:", json.dumps(loaded["catalog_summary"]["fields_coverage"], ensure_ascii=False))

    # Flag any minor typos (ASCII mixed into Chinese or weird chars)
    for m in loaded["museums"]:
        for field in ("summary", "building_style", "architect", "address"):
            val = m.get(field)
            if not val:
                continue
            if field == "building_style" and "park林荫" in val:
                print(f"TYPO WARN {m['id']}.{field}: {val}")
            if "豐田中場" in val or "丰田中场" in val or "税务必官邸" in val:
                print(f"TYPO WARN {m['id']}.{field}: {val}")

if __name__ == "__main__":
    main()
