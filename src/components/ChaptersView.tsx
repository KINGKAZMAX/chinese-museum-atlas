import React, { useEffect, useRef } from 'react';
import { ArrowRight } from 'lucide-react';
import { AtlasDataset, AtlasFocusMode, MuseumRecord } from '../types/museum';
import { drawCopperplatePlate } from '../utils/etchingTexture';

interface ChaptersViewProps {
  dataset: AtlasDataset | null;
  onJumpAtlas: (focus: AtlasFocusMode) => void;
  onSelectMuseum: (museum: MuseumRecord) => void;
}

const ChapterPlate: React.FC<{ seed: number; tint: 'hk' | 'mo' | 'tw' | 'warm'; label: string }> = ({
  seed,
  tint,
  label,
}) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const draw = () => {
      if (!ref.current) return;
      const rect = ref.current.parentElement?.getBoundingClientRect();
      drawCopperplatePlate(ref.current, rect?.width || 360, rect?.height || 420, seed, tint);
    };
    draw();
    window.addEventListener('resize', draw);
    return () => window.removeEventListener('resize', draw);
  }, [seed, tint]);

  return (
    <div className="chapter-plate">
      <canvas ref={ref} />
      <div className="chapter-plate-label">{label}</div>
    </div>
  );
};

export const ChaptersView: React.FC<ChaptersViewProps> = ({
  dataset,
  onJumpAtlas,
  onSelectMuseum,
}) => {
  const museums = dataset?.museums ?? [];

  const pickByMacros = (macros: string[]) =>
    museums.filter((m) => macros.includes(m.macro_region)).slice(0, 6);

  const northTop = pickByMacros(['华北', '东北']);
  const eastCentralTop = pickByMacros(['华东', '华中']);
  const westTop = pickByMacros(['西南', '西北']);
  const hkmotwTop = pickByMacros(['港澳台', '华南']);

  const decadeBuckets = [
    { label: '1950前', count: 0 },
    { label: '1950s–70s', count: 0 },
    { label: '1980s', count: 0 },
    { label: '1990s', count: 0 },
    { label: '2000s', count: 0 },
    { label: '2010s', count: 0 },
    { label: '2020s', count: 0 },
  ];
  museums.forEach((m) => {
    const match = String(m.founded_year || '').match(/\d{4}/);
    if (!match) return;
    const y = parseInt(match[0], 10);
    if (y < 1950) decadeBuckets[0].count++;
    else if (y < 1980) decadeBuckets[1].count++;
    else if (y < 1990) decadeBuckets[2].count++;
    else if (y < 2000) decadeBuckets[3].count++;
    else if (y < 2010) decadeBuckets[4].count++;
    else if (y < 2020) decadeBuckets[5].count++;
    else decadeBuckets[6].count++;
  });
  const maxDecade = Math.max(1, ...decadeBuckets.map((b) => b.count));

  return (
    <div className="chapters-page">
      <header className="chapters-hero">
        <div className="tracked-label">MONOGRAPH · TERROIR CULTUREL DE CHINE</div>
        <h2 className="chapters-main-title">华夏文脉卷册</h2>
        <p className="chapters-lead">
          效法十五世纪风土舆图「以山川地质述说人文」的叙事方法，本志将全中国三十四个省级行政区的数百座真实博物馆编织为四大矿物色彩卷册——自宫墙朱与松烟青，行至天青釉、敦煌沙与维港石青。
        </p>
      </header>

      {/* Chapter 1 */}
      <article className="chapter-band">
        <ChapterPlate seed={1420} tint="mo" label="卷一 · 宫墙朱与松烟青" />
        <div className="chapter-copy">
          <div className="tracked-label">CHAPITRE I · 华北 · 东北</div>
          <h3>北地宫阙与黑土工业：中轴礼制到边疆铁脉</h3>
          <p>
            以北京故宫博物院与中国国家博物馆为中枢，北连天津国家海洋博物馆、山西青铜与云冈石窟、内蒙古草原青铜文明，东贯沈阳故宫、辽宁省博、伪满皇宫与哈尔滨工业遗址——铺展出一条雄浑厚重的北方建筑与国史长卷。
          </p>
          <div className="chapter-stat-line">
            <span>华北：{(dataset?.stats.by_macro?.['华北'] ?? 0)} 座</span>
            <span>东北：{(dataset?.stats.by_macro?.['东北'] ?? 0)} 座</span>
          </div>
          <div className="chapter-chips">
            {northTop.map((m) => (
              <button key={m.id} className="chapter-chip" onClick={() => onSelectMuseum(m)}>
                {m.name_zh}
              </button>
            ))}
          </div>
          <button className="cinnabar-link" onClick={() => onJumpAtlas('华北')}>
            潜入华北三维舆图 <ArrowRight size={13} style={{ verticalAlign: 'middle' }} />
          </button>
        </div>
      </article>

      {/* Chapter 2 */}
      <article className="chapter-band reverse">
        <ChapterPlate seed={1936} tint="hk" label="卷二 · 天青釉与中原赭" />
        <div className="chapter-copy">
          <div className="tracked-label">CHAPITRE II · 华东 · 华中</div>
          <h3>江南秘色与中原礼器：从商周殷墟到瓷都窑拱</h3>
          <p>
            中原河南博物院与安阳殷墟新馆守望华夏文明原点，长江中游湖南马王堆与湖北编钟交相辉映；顺流而下至南京博物院、苏州博物馆粉墙黛瓦、上海博物馆天圆地方及东馆、浙江良渚与景德镇双曲红砖御窑——构筑中国博物馆密度最高的江河文化走廊。
          </p>
          <div className="chapter-stat-line">
            <span>华东：{(dataset?.stats.by_macro?.['华东'] ?? 0)} 座</span>
            <span>华中：{(dataset?.stats.by_macro?.['华中'] ?? 0)} 座</span>
          </div>
          <div className="chapter-chips">
            {eastCentralTop.map((m) => (
              <button key={m.id} className="chapter-chip" onClick={() => onSelectMuseum(m)}>
                {m.name_zh}
              </button>
            ))}
          </div>
          <button className="cinnabar-link" onClick={() => onJumpAtlas('华东')}>
            潜入华东三维舆图 <ArrowRight size={13} style={{ verticalAlign: 'middle' }} />
          </button>
        </div>
      </article>

      {/* Chapter 3 */}
      <article className="chapter-band">
        <ChapterPlate seed={1974} tint="warm" label="卷三 · 青铜翠与敦煌沙" />
        <div className="chapter-copy">
          <div className="tracked-label">CHAPITRE III · 西南 · 西北</div>
          <h3>巴蜀青铜与丝路大漠：从雪域高原到秦汉敦煌</h3>
          <p>
            三星堆新馆的青铜之眼与金沙太阳神鸟唤醒古蜀奇想，重庆三峡与西藏博物馆新馆绵延西南山河；向西北穿过秦岭，陕西历史博物馆秦汉馆、兵马俑、甘肃简牍、敦煌莫高窟数字展示中心、西夏陵与新疆博物馆串联起绵延万里的丝绸之路。
          </p>
          <div className="chapter-stat-line">
            <span>西南：{(dataset?.stats.by_macro?.['西南'] ?? 0)} 座</span>
            <span>西北：{(dataset?.stats.by_macro?.['西北'] ?? 0)} 座</span>
          </div>
          <div className="chapter-chips">
            {westTop.map((m) => (
              <button key={m.id} className="chapter-chip" onClick={() => onSelectMuseum(m)}>
                {m.name_zh}
              </button>
            ))}
          </div>
          <button className="cinnabar-link" onClick={() => onJumpAtlas('西南')}>
            潜入西南三维舆图 <ArrowRight size={13} style={{ verticalAlign: 'middle' }} />
          </button>
        </div>
      </article>

      {/* Chapter 4 */}
      <article className="chapter-band reverse">
        <ChapterPlate seed={2022} tint="tw" label="卷四 · 维港青与蓬莱黛" />
        <div className="chapter-copy">
          <div className="tracked-label">CHAPITRE IV · 华南 · 港澳台</div>
          <h3>岭南海洋与海峡群岛：珠江口世遗至蓬莱双院</h3>
          <p>
            自广州白鹅潭与「月光宝盒」广东省博物馆出发，跨海抵达南海博物馆、香港西九文化区（M+、香港故宫）与澳门大炮台及保利美高梅博物馆，再随黑潮北上台湾全岛二十二县市与澎湖金门马祖——呈现中华文化面向太平洋与世界的最活跃窗口。
          </p>
          <div className="chapter-stat-line">
            <span>华南：{(dataset?.stats.by_macro?.['华南'] ?? 0)} 座</span>
            <span>港澳台：{(dataset?.stats.by_macro?.['港澳台'] ?? 0)} 座</span>
          </div>
          <div className="chapter-chips">
            {hkmotwTop.map((m) => (
              <button key={m.id} className="chapter-chip" onClick={() => onSelectMuseum(m)}>
                {m.name_zh}
              </button>
            ))}
          </div>
          <button className="cinnabar-link" onClick={() => onJumpAtlas('hong_kong')}>
            潜入港澳台精细海图 <ArrowRight size={13} style={{ verticalAlign: 'middle' }} />
          </button>
        </div>
      </article>

      {/* Histogram */}
      <article className="chapter-histogram">
        <div className="tracked-label">CHRONOLOGIE · 1905 — 2026</div>
        <h3>全中国收录博物馆建馆年代分布</h3>
        <div className="hist-bars">
          {decadeBuckets.map((b) => (
            <div key={b.label} className="hist-col">
              <div className="hist-count">{b.count}</div>
              <div className="hist-bar-track">
                <div
                  className="hist-bar-fill"
                  style={{ height: `${Math.max(4, (b.count / maxDecade) * 100)}%` }}
                />
              </div>
              <div className="hist-label">{b.label}</div>
            </div>
          ))}
        </div>
      </article>
    </div>
  );
};
