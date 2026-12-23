import React, { useMemo, useState } from 'react';
import { Layers, RotateCw, ArrowRight, Box, Sparkles } from 'lucide-react';
import { MuseumRecord, OpenAsset3DModel, RegionKey } from '../types/museum';
import { ModelViewer3D } from './ModelViewer3D';
import { ModelRenderStyle } from '../three/MuseumModels';
import { ARTIFACT_CATALOG, ArtifactPreset } from '../three/ArtifactModels';
import { resolveAssetUrl } from '../utils/assetUrl';
import { atlasAudio } from '../utils/audio';

interface PavilionsViewProps {
  museums: MuseumRecord[];
  openModels: OpenAsset3DModel[];
  onSelectMuseum: (museum: MuseumRecord) => void;
  onStyleToggle?: (style: ModelRenderStyle, targetName: string) => void;
}

interface LandmarkCard {
  preset: string;
  title: string;
  subtitle: string;
  region: RegionKey;
  architect: string;
  note: string;
  matchKeywords: string[];
}

const LANDMARK_ITEMS: LandmarkCard[] = [
  {
    preset: 'cn-forbidden-city',
    title: '故宫博物院（太和殿）',
    subtitle: 'The Palace Museum · Forbidden City',
    region: 'beijing',
    architect: '明永乐营建 / 1925 年建院',
    note: '三层汉白玉须弥座承托重檐庑殿顶金瓦朱墙，乃华夏木构建筑礼制与皇家院藏之巅。',
    matchKeywords: ['故宫博物院', '紫禁城'],
  },
  {
    preset: 'cn-national-museum',
    title: '中国国家博物馆',
    subtitle: 'National Museum of China',
    region: 'beijing',
    architect: '张开济等 / 2011 改扩建',
    note: '雄踞天安门广场东侧，宏大对称方柱廊柱与深挑檐口藏尽后母戊鼎与中华文明通史。',
    matchKeywords: ['国家博物馆'],
  },
  {
    preset: 'cn-shaanxi-history',
    title: '陕西历史博物馆',
    subtitle: 'Shaanxi History Museum',
    region: 'shaanxi',
    architect: '张锦秋（1991）',
    note: '「中央殿堂、四隅崇楼」唐风组群，灰瓦白墙与四座角楼凝结周秦汉唐气象。',
    matchKeywords: ['陕西历史博物馆'],
  },
  {
    preset: 'cn-henan-museum',
    title: '河南博物院',
    subtitle: 'Henan Museum',
    region: 'henan',
    architect: '齐康（1998）',
    note: '以黄土花岗岩覆斗金字塔加冠青铜方斗与「黄河之水」采光带，象征中原天地之中。',
    matchKeywords: ['河南博物院'],
  },
  {
    preset: 'cn-yinxu-new',
    title: '殷墟博物馆新馆',
    subtitle: 'Yinxu Museum (New Hall)',
    region: 'henan',
    architect: '崔愷团队（2024）',
    note: '取形青铜重器「鼎立大地」，下沉镜像水池与「大邑商」甲骨文铭文横额静穆磅礴。',
    matchKeywords: ['殷墟博物馆'],
  },
  {
    preset: 'cn-hubei-museum',
    title: '湖北省博物馆',
    subtitle: 'Hubei Provincial Museum',
    region: 'hubei',
    architect: '楚文化高台重檐 / 南主馆（2021）',
    note: '双级倾斜楚式高台托起深蓝灰琉璃瓦大挑檐，呼应曾侯乙编钟与越王勾践剑。',
    matchKeywords: ['湖北省博物馆'],
  },
  {
    preset: 'cn-hunan-museum',
    title: '湖南省博物馆（湖南博物院）',
    subtitle: 'Hunan Museum · Arata Isozaki',
    region: 'hunan',
    architect: '矶崎新（2017 新馆）',
    note: '取意「鼎盛洞庭」，暗铜百叶基座上悬挑通透纯白巨大鼎盖，典藏马王堆汉墓辛追奇珍。',
    matchKeywords: ['湖南博物院', '湖南省博物馆'],
  },
  {
    preset: 'cn-chengdu-jinsha',
    title: '成都金沙遗址博物馆',
    subtitle: 'Jinsha Site Museum',
    region: 'sichuan',
    architect: '张兴国 / 2007 开馆',
    note: '下沉圆形水环环抱原木与玻璃太阳神鸟陈列馆，弧形祭祀遗迹罩棚呼应古蜀太阳崇拜。',
    matchKeywords: ['金沙遗址'],
  },
  {
    preset: 'cn-tianjin-maritime',
    title: '国家海洋博物馆',
    subtitle: 'National Maritime Museum of China',
    region: 'tianjin',
    architect: '澳洲 Cox Architecture + 天津院（2019）',
    note: '渤海湾畔四座如折纸巨鲸与海浪般错落悬挑的银白飞翼体量，被誉为“海上故宫”。',
    matchKeywords: ['国家海洋博物馆'],
  },
  {
    preset: 'cn-zhejiang-zhijiang',
    title: '浙江省博物馆（之江馆区）',
    subtitle: 'Zhejiang Provincial Museum · Zhijiang',
    region: 'zhejiang',
    architect: '程泰宁 / 之江文化中心（2023）',
    note: '宋韵极简对称高台庭院与浅灰石材柱廊，中庭静水映照富春山居与越地青瓷。',
    matchKeywords: ['浙江省博物馆之江', '之江馆区'],
  },
  {
    preset: 'cn-liangzhu-museum',
    title: '良渚博物院',
    subtitle: 'Liangzhu Museum',
    region: 'zhejiang',
    architect: '戴卫·奇普菲尔德（2008）',
    note: '四条伊朗黄洞石长条浮于湿地水景，将五千年良渚玉器安放于静谧自然光影之中。',
    matchKeywords: ['良渚博物院'],
  },
  {
    preset: 'cn-mogao-9floor',
    title: '敦煌莫高窟九层楼',
    subtitle: 'Mogao Caves Nine-Story Pavilion',
    region: 'gansu',
    architect: '唐代开凿 / 近代木构重修',
    note: '依酒泉系砂砾岩断崖而建的九层红柱飞檐木阁，护佑内殿三十五米弥勒大佛。',
    matchKeywords: ['敦煌研究院', '莫高窟'],
  },
  {
    preset: 'cn-shanghai-museum',
    title: '上海博物馆（人民广场馆）',
    subtitle: 'Shanghai Museum',
    region: 'shanghai',
    architect: '邢同和（1996）',
    note: '取法「天圆地方」古代青铜方鼎意象，方基之上耸起双拱鼎耳圆穹。',
    matchKeywords: ['上海博物馆人民广场', '上海博物馆'],
  },
  {
    preset: 'cn-suzhou-museum',
    title: '苏州博物馆（本馆）',
    subtitle: 'Suzhou Museum · I. M. Pei',
    region: 'jiangsu',
    architect: '贝聿铭（2006）',
    note: '以粉墙黛瓦几何解构江南园林山水，八角玻璃中庭与水池片石假山融为一体。',
    matchKeywords: ['苏州博物馆本馆', '苏州博物馆'],
  },
  {
    preset: 'cn-nanjing-museum',
    title: '南京博物院（老大殿）',
    subtitle: 'Nanjing Museum',
    region: 'jiangsu',
    architect: '徐敬直 / 梁思成审定（1936）',
    note: '仿辽代蓟县独乐寺山门斗拱形制，深远出檐覆盖翠黄琉璃瓦屋脊。',
    matchKeywords: ['南京博物院'],
  },
  {
    preset: 'cn-jingdezhen-kiln',
    title: '景德镇御窑博物馆',
    subtitle: 'Jingdezhen Imperial Kiln Museum',
    region: 'jiangxi',
    architect: '朱锫（2020）',
    note: '以八座高低错落的双曲面红砖柴窑拱券呼应千年瓷都遗址，映照静水庭院。',
    matchKeywords: ['御窑博物馆'],
  },
  {
    preset: 'cn-guangdong-museum',
    title: '广东省博物馆',
    subtitle: 'Guangdong Museum',
    region: 'guangdong',
    architect: '严迅奇（2010）',
    note: '珠江新城「月光宝盒」漆盒悬挑造型，红灰立面切出深邃几何光井。',
    matchKeywords: ['广东省博物馆'],
  },
  {
    preset: 'cn-sanxingdui-new',
    title: '三星堆博物馆新馆',
    subtitle: 'Sanxingdui Museum (New Hall)',
    region: 'sichuan',
    architect: '中国建筑西南设计研究院（2023）',
    note: '「堆列三星」三座斜交青铜翼体拔地而起，巨型玻璃幕墙凝望古蜀祭祀旷野。',
    matchKeywords: ['三星堆'],
  },
  {
    preset: 'tw-npm-north',
    title: '台北故宫博物院 · 北部院区',
    subtitle: 'National Palace Museum (North)',
    region: 'taiwan',
    architect: '黄宝瑜（1965）',
    note: '北平紫禁城语汇转译为重檐歇山绿琉璃瓦宫殿式主楼，白石双翼阶梯仰望外双溪山峦。',
    matchKeywords: ['北部院区', '台北故宫'],
  },
  {
    preset: 'tw-npm-south',
    title: '台北故宫博物院 · 南部院区',
    subtitle: 'National Palace Museum (South)',
    region: 'taiwan',
    architect: '姚仁喜 · 大元建筑工场（2015）',
    note: '以浓墨、飞白与渲染三笔交织龙、象、马意象，双曲钢构丝带浮于嘉义水景湖面。',
    matchKeywords: ['南部院区'],
  },
  {
    preset: 'hk-palace-museum',
    title: '香港故宫文化博物馆',
    subtitle: 'Hong Kong Palace Museum',
    region: 'hong_kong',
    architect: '严迅奇（2022）',
    note: '借古方鼎「上宽下聚、顶虚底实」器形，米金铝合金百叶随维港天光流转。',
    matchKeywords: ['香港故宫'],
  },
  {
    preset: 'hk-m-plus',
    title: 'M+ 博物馆',
    subtitle: 'M+ West Kowloon',
    region: 'hong_kong',
    architect: 'Herzog & de Meuron（2021）',
    note: '标志性倒 T 形几何体量，宽阔基座承托滨海薄片高塔，陶瓷百叶与 LED 幕墙面向维多利亚港。',
    matchKeywords: ['M+', 'M+博物馆'],
  },
  {
    preset: 'hk-space-museum',
    title: '香港太空馆',
    subtitle: 'Hong Kong Space Museum',
    region: 'hong_kong',
    architect: '香港建筑署（1980）',
    note: '尖沙咀海畔标志性白色蛋形测地穹顶，承载四十余载东亚天文科普记忆。',
    matchKeywords: ['太空馆'],
  },
  {
    preset: 'hk-art-museum',
    title: '香港艺术馆',
    subtitle: 'Hong Kong Museum of Art',
    region: 'hong_kong',
    architect: '建筑署翻新设计（2019）',
    note: '错落悬挑的白色几何展盒以大尺度玻璃转角引入维港光线与天际线。',
    matchKeywords: ['香港艺术馆'],
  },
  {
    preset: 'hk-heritage-museum',
    title: '香港文化博物馆',
    subtitle: 'Hong Kong Heritage Museum',
    region: 'hong_kong',
    architect: '香港建筑署（2000）',
    note: '现代四合院对称布局，青瓦歇山屋顶围合中央玻璃中庭。',
    matchKeywords: ['文化博物馆'],
  },
  {
    preset: 'mo-science-center',
    title: '澳门科学馆',
    subtitle: 'Macao Science Center',
    region: 'macau',
    architect: '贝聿铭建筑师事务所（2009）',
    note: '倾斜银色铝板圆锥展览中心与菱形倾斜天文馆半球并立于新口岸填海之滨。',
    matchKeywords: ['澳门科学馆'],
  },
  {
    preset: 'mo-macao-museum',
    title: '澳门博物馆与大炮台',
    subtitle: 'Macao Museum & Mount Fortress',
    region: 'macau',
    architect: '17 世纪炮台 / 1998 嵌入改建',
    note: '在明末花岗岩军事炮台之下掏挖置入三层展馆，保留原有城堞与角楼轮廓。',
    matchKeywords: ['澳门博物馆'],
  },
  {
    preset: 'mo-grand-prix',
    title: '澳门大赛车博物馆',
    subtitle: 'Macao Grand Prix Museum',
    region: 'macau',
    architect: '2021 扩建重装',
    note: '多层竞速百叶与斜切玻璃翼面，致敬东望洋赛道半个多世纪的传奇历史。',
    matchKeywords: ['大赛车博物馆'],
  },
  {
    preset: 'tw-lanyang',
    title: '兰阳博物馆',
    subtitle: 'Lanyang Museum',
    region: 'taiwan',
    architect: '姚仁喜 · 大元建筑工场（2010）',
    note: '取法北关海岸单面山岩层地貌，20° 倾斜三角体直接自礁溪湿地乌石港水域破水而出。',
    matchKeywords: ['兰阳博物馆'],
  },
  {
    preset: 'tw-chimei',
    title: '奇美博物馆',
    subtitle: 'Chimei Museum',
    region: 'taiwan',
    architect: '蔡宜璋（2015）',
    note: '新古典主义对称白色穹顶宫殿与科林斯列柱门廊，倒映于阿波罗喷泉水桥之前。',
    matchKeywords: ['奇美博物馆'],
  },
  {
    preset: 'tw-tainan-art-2',
    title: '台南市美术馆 2 馆',
    subtitle: 'Tainan Art Museum Building 2',
    region: 'taiwan',
    architect: '坂茂 + 石昭永（2019）',
    note: '以台南市花凤凰花转译为纯白五角碎形遮阳屋盖，悬覆于层叠错位的白盒展厅之上。',
    matchKeywords: ['台南市美术馆2馆', '台南国家美术馆筹备处'],
  },
  {
    preset: 'tw-asia-modern',
    title: '亚洲大学现代美术馆',
    subtitle: 'Asia University Museum of Modern Art',
    region: 'taiwan',
    architect: '安藤忠雄（2013）',
    note: '三座正三角形清水混凝土量体彼此错动旋转，切出锐利的采光 V 形天井。',
    matchKeywords: ['亚洲大学现代美术馆'],
  },
];

export const PavilionsView: React.FC<PavilionsViewProps> = ({
  museums,
  openModels,
  onSelectMuseum,
  onStyleToggle,
}) => {
  const [tab, setTab] = useState<'buildings' | 'artifacts' | 'opendata'>('buildings');
  const [style, setStyle] = useState<ModelRenderStyle>('engraving');
  const [autoRotate, setAutoRotate] = useState(true);
  const [activeLandmark, setActiveLandmark] = useState<LandmarkCard>(LANDMARK_ITEMS[0]);
  const [activeArtifact, setActiveArtifact] = useState<ArtifactPreset>('bronze-ding');
  const [activeOpenModelIdx, setActiveOpenModelIdx] = useState(0);

  const matchedMuseum = useMemo(() => {
    return museums.find((m) =>
      activeLandmark.matchKeywords.some((kw) => {
        if (activeLandmark.preset === 'cn-forbidden-city' && m.region !== 'beijing') return false;
        if (activeLandmark.preset === 'cn-shanghai-museum' && m.region !== 'shanghai') return false;
        return m.name_zh.includes(kw) || (m.name_en || '').toLowerCase().includes(kw.toLowerCase());
      })
    );
  }, [museums, activeLandmark]);

  const activeArtifactMeta =
    ARTIFACT_CATALOG.find((a) => a.id === activeArtifact) || ARTIFACT_CATALOG[0];

  const downloadableModels = openModels.filter((m) => m.local_path);
  const activeOpenModel = downloadableModels[activeOpenModelIdx] || openModels[0];

  return (
    <div className="pavilions-layout">
      <div className="pavilions-sidebar">
        <div className="pavilions-head">
          <div className="tracked-label">MODEL PAVILION · 3D</div>
          <h2 className="pavilions-title">三维建筑与典藏模型室</h2>
          <p className="pavilions-desc">
            支持十五世纪铜版蚀刻线稿与实景建筑材质即时切换。所有地标均依真实馆舍形制与开放数据考证重绘。
          </p>
          <div className="pavilions-tabs">
            <button
              className={`pav-tab ${tab === 'buildings' ? 'active' : ''}`}
              onClick={() => setTab('buildings')}
            >
              <Box size={12} strokeWidth={1.4} /> 建筑模型 ({LANDMARK_ITEMS.length})
            </button>
            <button
              className={`pav-tab ${tab === 'artifacts' ? 'active' : ''}`}
              onClick={() => setTab('artifacts')}
            >
              <Sparkles size={12} strokeWidth={1.4} /> 典藏器物 ({ARTIFACT_CATALOG.length})
            </button>
            {openModels.length > 0 && (
              <button
                className={`pav-tab ${tab === 'opendata' ? 'active' : ''}`}
                onClick={() => setTab('opendata')}
              >
                开放 3D 索引 ({openModels.length})
              </button>
            )}
          </div>
        </div>

        <div className="pavilions-list">
          {tab === 'buildings' &&
            LANDMARK_ITEMS.map((item) => (
              <button
                key={item.preset}
                className={`pav-list-item ${activeLandmark.preset === item.preset ? 'active' : ''}`}
                onClick={() => setActiveLandmark(item)}
              >
                <span className={`region-dot ${item.region}`} />
                <div className="pav-list-text">
                  <div className="pav-item-name">{item.title}</div>
                  <div className="pav-item-sub">{item.architect}</div>
                </div>
              </button>
            ))}

          {tab === 'artifacts' &&
            ARTIFACT_CATALOG.map((art) => (
              <button
                key={art.id}
                className={`pav-list-item ${activeArtifact === art.id ? 'active' : ''}`}
                onClick={() => setActiveArtifact(art.id)}
              >
                <span className="region-dot taiwan" style={{ background: 'var(--cinnabar)' }} />
                <div className="pav-list-text">
                  <div className="pav-item-name">{art.name}</div>
                  <div className="pav-item-sub">{art.era}</div>
                </div>
              </button>
            ))}

          {tab === 'opendata' &&
            openModels.map((om, idx) => (
              <button
                key={om.id}
                className={`pav-list-item ${activeOpenModelIdx === idx ? 'active' : ''}`}
                onClick={() => setActiveOpenModelIdx(idx)}
              >
                <span className={`region-dot ${om.region}`} />
                <div className="pav-list-text">
                  <div className="pav-item-name">{om.title}</div>
                  <div className="pav-item-sub">
                    {om.format} · {om.license}
                  </div>
                </div>
              </button>
            ))}
        </div>
      </div>

      <div className="pavilions-stage">
        <div className="pavilions-canvas-wrap">
          {tab === 'buildings' && (
            <ModelViewer3D
              mode="building"
              preset={activeLandmark.preset}
              region={activeLandmark.region}
              renderStyle={style}
              autoRotate={autoRotate}
              height="100%"
            />
          )}
          {tab === 'artifacts' && (
            <ModelViewer3D
              mode="artifact"
              artifactPreset={activeArtifact}
              renderStyle={style}
              autoRotate={autoRotate}
              height="100%"
            />
          )}
          {tab === 'opendata' && activeOpenModel && (
            activeOpenModel.embed_url ? (
              <iframe
                key={activeOpenModel.id}
                title={activeOpenModel.title}
                src={`${activeOpenModel.embed_url}?autospin=0.35&ui_theme=light&dnt=1`}
                allow="autoplay; fullscreen; xr-spatial-tracking"
                allowFullScreen
                style={{ width: '100%', height: '100%', border: 'none', background: '#f5ecd6' }}
              />
            ) : (
              <ModelViewer3D
                mode={activeOpenModel.local_path ? 'gltf' : 'artifact'}
                gltfUrl={activeOpenModel.local_path || undefined}
                artifactPreset="bronze-ding"
                region={activeOpenModel.region}
                renderStyle={style}
                autoRotate={autoRotate}
                height="100%"
              />
            )
          )}

          {!(tab === 'opendata' && activeOpenModel?.embed_url) && (
            <div className="stage-controls floating-br">
              <button
                className={`stage-btn ${style === 'engraving' ? 'active' : ''}`}
                onClick={() => {
                  setStyle('engraving');
                  atlasAudio.playBianzhong(261.63, 'sui', 0.08);
                  onStyleToggle?.('engraving', tab === 'buildings' ? activeLandmark.title : activeArtifactMeta.name);
                }}
              >
                <Layers size={12} strokeWidth={1.4} /> 铜版蚀刻线稿
              </button>
              <button
                className={`stage-btn ${style === 'material' ? 'active' : ''}`}
                onClick={() => {
                  setStyle('material');
                  atlasAudio.playBianzhong(261.63, 'gu', 0.08);
                  onStyleToggle?.('material', tab === 'buildings' ? activeLandmark.title : activeArtifactMeta.name);
                }}
              >
                实景材质
              </button>
              <button
                className={`stage-btn ${autoRotate ? 'active' : ''}`}
                onClick={() => setAutoRotate((v) => !v)}
              >
                <RotateCw size={12} strokeWidth={1.4} /> {autoRotate ? '旋转中' : '已暂停'}
              </button>
            </div>
          )}
        </div>

        <div className="pavilions-caption">
          {tab === 'buildings' && (
            <>
              {matchedMuseum?.image_url && (
                <div className="pav-ref-thumb" onClick={() => onSelectMuseum(matchedMuseum)} title="点击查看完整馆藏档案">
                  <img
                    src={resolveAssetUrl(matchedMuseum.image_url)}
                    alt={`${activeLandmark.title} 实景参考`}
                    referrerPolicy="no-referrer"
                  />
                  <span>实景对照</span>
                </div>
              )}
              <div className="pav-cap-main">
                <div className="tracked-label">
                  {activeLandmark.subtitle} · {activeLandmark.architect}
                </div>
                <h3>{activeLandmark.title}</h3>
                <p>{activeLandmark.note}</p>
              </div>
              {matchedMuseum && (
                <button
                  className="ink-button active"
                  style={{ whiteSpace: 'nowrap', flexShrink: 0 }}
                  onClick={() => onSelectMuseum(matchedMuseum)}
                >
                  查阅该馆完整档案 <ArrowRight size={13} strokeWidth={1.4} />
                </button>
              )}
            </>
          )}

          {tab === 'artifacts' && (
            <div className="pav-cap-main">
              <div className="tracked-label">
                {activeArtifactMeta.era} · {activeArtifactMeta.regionLabel}
              </div>
              <h3>{activeArtifactMeta.name}</h3>
              <p>
                {activeArtifactMeta.description}（典藏谱系：{activeArtifactMeta.museum}）
              </p>
            </div>
          )}

          {tab === 'opendata' && activeOpenModel && (
            <>
              <div className="pav-cap-main">
                <div className="tracked-label">
                  {activeOpenModel.museum_name} · {activeOpenModel.license}
                  {activeOpenModel.face_count ? ` · ${activeOpenModel.face_count.toLocaleString()} 面` : ''}
                </div>
                <h3>{activeOpenModel.title}</h3>
                <p>
                  {activeOpenModel.description}
                  {activeOpenModel.attribution ? `（署名：${activeOpenModel.attribution}）` : ''}
                </p>
              </div>
              <a
                className="ink-button"
                style={{ whiteSpace: 'nowrap', flexShrink: 0 }}
                href={activeOpenModel.source_url}
                target="_blank"
                rel="noopener noreferrer"
              >
                打开 Sketchfab / 来源页 <ArrowRight size={13} strokeWidth={1.4} />
              </a>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
