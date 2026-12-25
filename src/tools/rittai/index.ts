import type { ToolDefinition, ToolLocalizedCopy } from '../../types/tool';
import { RittaiApp } from './RittaiApp';

function getRittaiCopy(
  language: 'ja' | 'en' | 'zh',
  jaScriptMode: 'hiragana' | 'kanji',
): ToolLocalizedCopy {
  if (language === 'en') {
    return {
      title: '3D Solids',
      description:
        'Rotate rectangular boxes, cylinders, prisms, cones, and spheres in 3D, paint their faces, edges, and vertices, and resize every edge freely.',
      category: 'Geometry · 3D Viewer',
      metaSummary: 'Box / Cube · Cylinder · Prism · Cone · Sphere',
      openLabel: 'Open 3D Solids',
    };
  }
  if (language === 'zh') {
    return {
      title: '立体图形',
      description:
        '在 3D 中旋转长方体、圆柱、三棱柱、圆锥和球，为面、棱和顶点涂色，并自由调整尺寸。',
      category: '图形 · 3D 视图',
      metaSummary: '长方体 / 正方体 · 圆柱 · 三棱柱 · 圆锥 · 球',
      openLabel: '打开立体图形',
    };
  }
  if (jaScriptMode === 'hiragana') {
    return {
      title: 'りったい',
      description:
        'ちょくほうたいや えんちゅう・えんすいなどを くるくる まわして、めん・へん・ちょうてんに いろを ぬったり おおきさを かえたり できます。',
      category: 'ずけい · 3D ビューア',
      metaSummary: 'ちょくほうたい / りっぽうたい · えんちゅう · さんかくちゅう · えんすい · きゅう',
      openLabel: 'りったいを ひらく',
    };
  }
  return {
    title: '立体',
    description:
      '直方体や円柱・円錐などをくるくる回して、面・辺・頂点に色を塗ったり、大きさを自由に変えたりできます。',
    category: '図形 · 3D ビューア',
    metaSummary: '直方体 / 立方体 · 円柱 · 三角柱 · 円錐 · 球',
    openLabel: '立体を開く',
  };
}

export const rittaiTool: ToolDefinition = {
  id: 'rittai',
  title: '立体',
  description:
    '直方体や円柱・円錐などをくるくる回して、面・辺・頂点に色を塗ったり、大きさを自由に変えたりできます。',
  category: '図形 · 3D ビューア',
  metaSummary: '直方体 / 立方体 · 円柱 · 三角柱 · 円錐 · 球',
  accentHex: '#3b6fd4',
  getCopy: getRittaiCopy,
  Component: RittaiApp,
};
