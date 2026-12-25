import {
  EdgeThickness,
  JaScriptMode,
  Language,
  PaintTarget,
  SolidType,
  VertexSize,
  ViewMode,
} from '../types/solid';

export interface AppStrings {
  title: string;
  metricsButton: string;
  volume: string;
  surfaceArea: string;
  viewModeAria: string;
  viewModes: Record<ViewMode, string>;
  orientButton: string;
  orientHint: string;
  backButton: string;
  frontButton: string;
  zoomOut: string;
  zoomIn: string;
  resetView: string;
  rotatePadAria: string;
  rotateLeft: string;
  rotateRight: string;
  rotateUp: string;
  rotateDown: string;
  settingsButton: string;
  controlsRegion: string;
  showControls: string;
  hideControls: string;
  solidNames: Record<SolidType, string>;
  dimLabels: {
    width: string;
    base: string;
    height: string;
    depth: string;
    diameter: string;
  };
  dimDecrease: (label: string) => string;
  dimIncrease: (label: string) => string;
  paintTargetAria: string;
  paintTargets: Record<PaintTarget, string>;
  paintColorAria: string;
  customColorTitle: string;
  customColorConfirm: string;
  paintAll: string;
  clear: string;
  webglError: string;
  webglLost: string;
  defaultColorLabels: Record<string, string>;
  exit: {
    button: string;
    title: string;
    body: string;
    save: string;
    close: string;
    cancel: string;
  };
  solidData: {
    button: string;
    save: string;
    load: string;
    cancel: string;
    close: string;
    confirmSaveTitle: string;
    confirmSaveBody: string;
    confirmSaveFileLabel: string;
    confirmSaveSizeLabel: string;
    confirmSaveColorsLabel: string;
    confirmSaveAction: string;
    confirmLoadTitle: string;
    confirmLoadBody: string;
    confirmLoadAction: string;
    errorTitle: string;
    errorInvalidFormat: string;
    errorInvalidJson: string;
    errorFileTooLarge: string;
    savedNotice: string;
    loadedNotice: string;
    paintedCount: (count: number) => string;
  };
  settings: {
    title: string;
    close: string;
    easyTitle: string;
    darkMode: string;
    language: string;
    jaScriptLabel: string;
    jaScriptHiragana: string;
    jaScriptKanji: string;
    showDimensions: string;
    showFloor: string;
    showShadow: string;
    advancedEntry: string;
    advancedNotice: string;
    backToEasy: string;
    advancedTitle: string;
    paletteTitle: string;
    paletteHint: string;
    moveLeft: string;
    moveRight: string;
    resetPalette: string;
    restrictionsTitle: string;
    allowMetrics: string;
    allowResize: string;
    allowCustomColor: string;
    visibilityTitle: string;
    edgeThicknessLabel: string;
    edgeThicknessOptions: Record<EdgeThickness, string>;
    vertexSizeLabel: string;
    vertexSizeOptions: Record<VertexSize, string>;
    dataTitle: string;
    clearAllSolids: string;
    resetAllSettings: string;
    confirmResetAll: string;
    cancel: string;
    on: string;
    off: string;
    editColorLabel: (index: number) => string;
    allSolidsCleared: string;
    paletteResetDone: string;
  };
}

export const LANGUAGE_OPTIONS: { id: Language; label: string }[] = [
  { id: 'ja', label: 'にほんご' },
  { id: 'en', label: 'English' },
  { id: 'zh', label: '中文' },
];

export const JA_SCRIPT_OPTIONS: { id: JaScriptMode; label: string }[] = [
  { id: 'hiragana', label: 'ひらがな' },
  { id: 'kanji', label: '漢字' },
];

export const TRANSLATIONS: Record<Language, AppStrings> = {
  ja: {
    title: 'りったい',
    metricsButton: 'たいせき・めんせき',
    volume: 'たいせき',
    surfaceArea: 'めんせき',
    viewModeAria: 'みえかた',
    viewModes: {
      solid: 'ぜんぶ',
      frame: 'へん・てん',
      faces: 'めんだけ',
    },
    orientButton: 'むきをかえる',
    orientHint: 'したに したい めんを おしてね',
    backButton: 'うら',
    frontButton: 'おもて',
    zoomOut: 'ちいさく',
    zoomIn: 'おおきく',
    resetView: 'もどす',
    rotatePadAria: 'カメラをうごかす',
    rotateLeft: 'ひだりへまわす',
    rotateRight: 'みぎへまわす',
    rotateUp: 'うえからみる',
    rotateDown: 'したからみる',
    settingsButton: 'せってい',
    controlsRegion: 'そうさパネル',
    showControls: 'そうさ',
    hideControls: 'かくす',
    solidNames: {
      box: 'ちょくほうたい / りっぽうたい',
      cylinder: 'えんちゅう',
      prism: 'さんかくちゅう',
      cone: 'えんすい',
      sphere: 'きゅう',
    },
    dimLabels: {
      width: 'はば',
      base: 'ていへん',
      height: 'たかさ',
      depth: 'おくゆき',
      diameter: 'ちょっけい',
    },
    dimDecrease: (label) => `${label}をへらす`,
    dimIncrease: (label) => `${label}をふやす`,
    paintTargetAria: 'いろをつけるところ',
    paintTargets: {
      face: 'めん',
      edge: 'へん',
      vertex: 'ちょうてん',
    },
    paintColorAria: 'ぬるいろ',
    customColorTitle: 'すきないろ',
    customColorConfirm: 'これにする',
    paintAll: 'ぜんぶぬる',
    clear: 'けす',
    webglError: '3Dひょうじが できませんでした。',
    webglLost: '3Dひょうじが いちじてきに とまりました。もどしています…',
    defaultColorLabels: {
      red: 'あか',
      orange: 'オレンジ',
      yellow: 'きいろ',
      green: 'みどり',
      blue: 'あお',
      purple: 'むらさき',
      pink: 'ピンク',
      white: 'しろ',
    },
    exit: {
      button: 'おわる',
      title: 'ほぞんしませんか？',
      body: 'ほぞんせずに ホームへ もどると、ぬった いろや おおきさが きえてしまうよ。',
      save: 'ほぞんする',
      close: 'ホームにもどる',
      cancel: 'やめる',
    },
    solidData: {
      button: 'りったいデータ',
      save: 'ほぞんする',
      load: 'よみこむ',
      cancel: 'やめる',
      close: 'とじる',
      confirmSaveTitle: 'ほぞんしますか？',
      confirmSaveBody: 'いまの りったいの いろと おおきさを ファイルに ほぞんするよ。',
      confirmSaveFileLabel: 'ファイルめい',
      confirmSaveSizeLabel: 'おおきさ',
      confirmSaveColorsLabel: 'ぬった ところ',
      confirmSaveAction: 'ほぞんする',
      confirmLoadTitle: 'よみこみますか？',
      confirmLoadBody: 'えらんだ ファイルの いろと おおきさに おきかえるよ。いまの いろは きえることが あるよ。',
      confirmLoadAction: 'ファイルを えらぶ',
      errorTitle: 'よみこみできません',
      errorInvalidFormat: 'きじゅつの しかたが ちがう JSONファイルだよ。この アプリで ほぞんした ファイルを えらんでね。',
      errorInvalidJson: 'JSONとして よめない ファイルだよ。べつの ファイルを えらんでね。',
      errorFileTooLarge: 'ファイルが おおきすぎるため、よみこみできません。',
      savedNotice: 'ほぞんしました！',
      loadedNotice: 'よみこみました！',
      paintedCount: (count) => `${count}かしょ`,
    },
    settings: {
      title: 'せってい',
      close: 'とじる',
      easyTitle: 'かんたんな せってい',
      darkMode: 'ダークモード',
      language: 'げんご',
      jaScriptLabel: 'ひょうじのもじ',
      jaScriptHiragana: 'ひらがな',
      jaScriptKanji: '漢字',
      showDimensions: 'ながさの せん',
      showFloor: 'ゆかの グリッド',
      showShadow: 'かげ',
      advancedEntry: 'むずかしい せってい',
      advancedNotice: 'ほごしゃのかたや、せんせいに せっていして もらってね！',
      // Kanji for parents & teachers inside Advanced Settings:
      backToEasy: 'もどる',
      advancedTitle: '高度な設定',
      paletteTitle: 'デフォルトカラーの入れ替え・編集',
      paletteHint: '色を押して変更、左右ボタンで順番を入れ替えます。',
      moveLeft: '左へ移動',
      moveRight: '右へ移動',
      resetPalette: '初期色に戻す',
      restrictionsTitle: '機能ロック（授業・問題用）',
      allowMetrics: '体積・表面積ボタンを表示',
      allowResize: '長さの変更を許可',
      allowCustomColor: '自由色（＋）を許可',
      visibilityTitle: '見やすさの調整',
      edgeThicknessLabel: '辺の太さ',
      edgeThicknessOptions: {
        thin: '細め',
        normal: '標準',
        thick: '太め',
      },
      vertexSizeLabel: '頂点（ポッチ）の大きさ',
      vertexSizeOptions: {
        small: '小さめ',
        normal: '標準',
        large: '大きめ',
      },
      dataTitle: 'データ管理',
      clearAllSolids: '全立体の色を消去',
      resetAllSettings: '全設定を初期化',
      confirmResetAll: '本当に初期化する',
      cancel: 'やめる',
      on: 'オン',
      off: 'オフ',
      editColorLabel: (index) => `色${index + 1}`,
      allSolidsCleared: 'すべての立体の色を消去しました',
      paletteResetDone: '色を初期状態に戻しました',
    },
  },
  en: {
    title: '3D Solids',
    metricsButton: 'Volume & Area',
    volume: 'Volume',
    surfaceArea: 'Surface Area',
    viewModeAria: 'View mode',
    viewModes: {
      solid: 'All',
      frame: 'Frame',
      faces: 'Faces',
    },
    orientButton: 'Set Bottom',
    orientHint: 'Click the face you want on the bottom',
    backButton: 'Back',
    frontButton: 'Front',
    zoomOut: 'Zoom out',
    zoomIn: 'Zoom in',
    resetView: 'Reset',
    rotatePadAria: 'Rotate camera',
    rotateLeft: 'Rotate left',
    rotateRight: 'Rotate right',
    rotateUp: 'View from above',
    rotateDown: 'View from below',
    settingsButton: 'Settings',
    controlsRegion: 'Controls',
    showControls: 'Controls',
    hideControls: 'Hide',
    solidNames: {
      box: 'Box / Cube',
      cylinder: 'Cylinder',
      prism: 'Prism',
      cone: 'Cone',
      sphere: 'Sphere',
    },
    dimLabels: {
      width: 'Width',
      base: 'Base',
      height: 'Height',
      depth: 'Depth',
      diameter: 'Diameter',
    },
    dimDecrease: (label) => `Decrease ${label}`,
    dimIncrease: (label) => `Increase ${label}`,
    paintTargetAria: 'Paint target',
    paintTargets: {
      face: 'Faces',
      edge: 'Edges',
      vertex: 'Vertices',
    },
    paintColorAria: 'Paint color',
    customColorTitle: 'Custom color',
    customColorConfirm: 'Use this color',
    paintAll: 'Fill all',
    clear: 'Clear',
    webglError: 'Could not start 3D view.',
    webglLost: '3D view paused. Restoring…',
    defaultColorLabels: {
      red: 'Red',
      orange: 'Orange',
      yellow: 'Yellow',
      green: 'Green',
      blue: 'Blue',
      purple: 'Purple',
      pink: 'Pink',
      white: 'White',
    },
    exit: {
      button: 'Exit',
      title: 'Save before going home?',
      body: 'Your colors and size will be lost if you return Home without saving.',
      save: 'Save',
      close: 'Back to Home',
      cancel: 'Cancel',
    },
    solidData: {
      button: 'Solid Data',
      save: 'Save',
      load: 'Load',
      cancel: 'Cancel',
      close: 'Close',
      confirmSaveTitle: 'Save this solid?',
      confirmSaveBody: 'Save the current colors and size as a JSON file.',
      confirmSaveFileLabel: 'File name',
      confirmSaveSizeLabel: 'Size',
      confirmSaveColorsLabel: 'Painted parts',
      confirmSaveAction: 'Save JSON',
      confirmLoadTitle: 'Load a solid file?',
      confirmLoadBody: 'Loading a JSON file will replace that solid’s colors and size.',
      confirmLoadAction: 'Choose file',
      errorTitle: 'Cannot load file',
      errorInvalidFormat: 'This JSON format does not match. Please choose a file saved by this app.',
      errorInvalidJson: 'This file is not valid JSON.',
      errorFileTooLarge: 'This file is too large to load.',
      savedNotice: 'Saved!',
      loadedNotice: 'Loaded!',
      paintedCount: (count) => `${count}`,
    },
    settings: {
      title: 'Settings',
      close: 'Close',
      easyTitle: 'Simple Settings',
      darkMode: 'Dark mode',
      language: 'Language',
      jaScriptLabel: 'Japanese script',
      jaScriptHiragana: 'Hiragana',
      jaScriptKanji: 'Kanji',
      showDimensions: 'Measure lines',
      showFloor: 'Floor grid',
      showShadow: 'Shadow',
      advancedEntry: 'Advanced Settings',
      advancedNotice: 'Please ask a parent or teacher to change these settings!',
      backToEasy: 'Back',
      advancedTitle: 'Advanced Settings',
      paletteTitle: 'Edit & Reorder Default Colors',
      paletteHint: 'Tap a color to edit it, or use arrows to swap order.',
      moveLeft: 'Move left',
      moveRight: 'Move right',
      resetPalette: 'Reset colors',
      restrictionsTitle: 'Classroom Locks',
      allowMetrics: 'Show Volume & Area button',
      allowResize: 'Allow changing lengths',
      allowCustomColor: 'Allow custom color (+)',
      visibilityTitle: 'Visibility Tuning',
      edgeThicknessLabel: 'Edge thickness',
      edgeThicknessOptions: {
        thin: 'Thin',
        normal: 'Normal',
        thick: 'Thick',
      },
      vertexSizeLabel: 'Vertex dot size',
      vertexSizeOptions: {
        small: 'Small',
        normal: 'Normal',
        large: 'Large',
      },
      dataTitle: 'Data Reset',
      clearAllSolids: 'Clear all solids colors',
      resetAllSettings: 'Reset all settings',
      confirmResetAll: 'Confirm reset',
      cancel: 'Cancel',
      on: 'On',
      off: 'Off',
      editColorLabel: (index) => `Color ${index + 1}`,
      allSolidsCleared: 'Cleared all solids colors',
      paletteResetDone: 'Restored default colors',
    },
  },
  zh: {
    title: '立体图形',
    metricsButton: '体积・表面积',
    volume: '体积',
    surfaceArea: '表面积',
    viewModeAria: '显示模式',
    viewModes: {
      solid: '全部',
      frame: '棱和顶点',
      faces: '仅面',
    },
    orientButton: '换底面',
    orientHint: '点击你想放到下面的面',
    backButton: '背面',
    frontButton: '正面',
    zoomOut: '缩小',
    zoomIn: '放大',
    resetView: '复原',
    rotatePadAria: '旋转视角',
    rotateLeft: '向左转',
    rotateRight: '向右转',
    rotateUp: '从上方看',
    rotateDown: '从下方看',
    settingsButton: '设置',
    controlsRegion: '操作面板',
    showControls: '操作',
    hideControls: '隐藏',
    solidNames: {
      box: '长方体 / 正方体',
      cylinder: '圆柱',
      prism: '三棱柱',
      cone: '圆锥',
      sphere: '球',
    },
    dimLabels: {
      width: '宽',
      base: '底边',
      height: '高',
      depth: '深',
      diameter: '直径',
    },
    dimDecrease: (label) => `减小${label}`,
    dimIncrease: (label) => `增大${label}`,
    paintTargetAria: '涂色部位',
    paintTargets: {
      face: '面',
      edge: '棱',
      vertex: '顶点',
    },
    paintColorAria: '颜色',
    customColorTitle: '自定义颜色',
    customColorConfirm: '使用此颜色',
    paintAll: '全部涂色',
    clear: '清除',
    webglError: '无法显示3D画面。',
    webglLost: '3D画面已暂停，正在恢复…',
    defaultColorLabels: {
      red: '红',
      orange: '橙',
      yellow: '黄',
      green: '绿',
      blue: '蓝',
      purple: '紫',
      pink: '粉',
      white: '白',
    },
    exit: {
      button: '结束',
      title: '要保存吗？',
      body: '不保存直接返回首页的话，涂好的颜色和大小会消失哦。',
      save: '保存',
      close: '返回首页',
      cancel: '取消',
    },
    solidData: {
      button: '立体数据',
      save: '保存',
      load: '读取',
      cancel: '取消',
      close: '关闭',
      confirmSaveTitle: '要保存吗？',
      confirmSaveBody: '将当前立体的颜色和大小保存为 JSON 文件。',
      confirmSaveFileLabel: '文件名',
      confirmSaveSizeLabel: '大小',
      confirmSaveColorsLabel: '已涂色部位',
      confirmSaveAction: '保存',
      confirmLoadTitle: '要读取吗？',
      confirmLoadBody: '读取 JSON 文件后，将替换该立体的颜色和大小。',
      confirmLoadAction: '选择文件',
      errorTitle: '无法读取',
      errorInvalidFormat: 'JSON 格式不正确，请选择本应用保存的文件。',
      errorInvalidJson: '无法解析为 JSON 文件。',
      errorFileTooLarge: '文件过大，无法读取。',
      savedNotice: '已保存！',
      loadedNotice: '已读取！',
      paintedCount: (count) => `${count} 处`,
    },
    settings: {
      title: '设置',
      close: '关闭',
      easyTitle: '基础设置',
      darkMode: '深色模式',
      language: '语言',
      jaScriptLabel: '日语文字',
      jaScriptHiragana: '平假名',
      jaScriptKanji: '汉字',
      showDimensions: '尺寸线',
      showFloor: '地面网格',
      showShadow: '阴影',
      advancedEntry: '高级设置',
      advancedNotice: '请家长或老师来帮忙调整这些设置！',
      backToEasy: '返回',
      advancedTitle: '高级设置',
      paletteTitle: '默认颜色排序与编辑',
      paletteHint: '点击颜色进行修改，使用左右按钮调整顺序。',
      moveLeft: '向左移动',
      moveRight: '向右移动',
      resetPalette: '恢复默认颜色',
      restrictionsTitle: '功能锁定（课堂用）',
      allowMetrics: '显示体积・表面积按钮',
      allowResize: '允许修改长度',
      allowCustomColor: '允许自定义颜色（＋）',
      visibilityTitle: '清晰度调节',
      edgeThicknessLabel: '棱的粗细',
      edgeThicknessOptions: {
        thin: '细',
        normal: '标准',
        thick: '粗',
      },
      vertexSizeLabel: '顶点圆点大小',
      vertexSizeOptions: {
        small: '小',
        normal: '标准',
        large: '大',
      },
      dataTitle: '数据管理',
      clearAllSolids: '清除所有立体颜色',
      resetAllSettings: '重置全部设置',
      confirmResetAll: '确认重置',
      cancel: '取消',
      on: '开',
      off: '关',
      editColorLabel: (index) => `颜色${index + 1}`,
      allSolidsCleared: '已清除所有立体颜色',
      paletteResetDone: '已恢复默认颜色',
    },
  },
};

export const JA_KANJI_TRANSLATIONS: AppStrings = {
  title: '立体',
  metricsButton: '体積・表面積',
  volume: '体積',
  surfaceArea: '表面積',
  viewModeAria: '見え方',
  viewModes: {
    solid: '全部',
    frame: '辺・頂点',
    faces: '面だけ',
  },
  orientButton: '向きを変える',
  orientHint: '下にしたい面を押してください',
  backButton: '裏',
  frontButton: '表',
  zoomOut: '小さく',
  zoomIn: '大きく',
  resetView: '戻す',
  rotatePadAria: 'カメラを動かす',
  rotateLeft: '左へ回す',
  rotateRight: '右へ回す',
  rotateUp: '上から見る',
  rotateDown: '下から見る',
  settingsButton: '設定',
  controlsRegion: '操作パネル',
  showControls: '操作',
  hideControls: '隠す',
  solidNames: {
    box: '直方体 / 立方体',
    cylinder: '円柱',
    prism: '三角柱',
    cone: '円錐',
    sphere: '球',
  },
  dimLabels: {
    width: '幅',
    base: '底辺',
    height: '高さ',
    depth: '奥行き',
    diameter: '直径',
  },
  dimDecrease: (label) => `${label}を減らす`,
  dimIncrease: (label) => `${label}を増やす`,
  paintTargetAria: '色を付けるところ',
  paintTargets: {
    face: '面',
    edge: '辺',
    vertex: '頂点',
  },
  paintColorAria: '塗る色',
  customColorTitle: '好きな色',
  customColorConfirm: 'これにする',
  paintAll: '全部塗る',
  clear: '消す',
  webglError: '3D表示ができませんでした。',
  webglLost: '3D表示が一時的に止まりました。戻しています…',
  defaultColorLabels: {
    red: '赤',
    orange: 'オレンジ',
    yellow: '黄',
    green: '緑',
    blue: '青',
    purple: '紫',
    pink: 'ピンク',
    white: '白',
  },
  exit: {
    button: '終わる',
    title: '保存しませんか？',
    body: '保存せずにホームへ戻ると、塗った色や大きさが消えてしまいます。',
    save: '保存する',
    close: 'ホームに戻る',
    cancel: 'やめる',
  },
  solidData: {
    button: '立体データ',
    save: '保存する',
    load: '読み込む',
    cancel: 'やめる',
    close: '閉じる',
    confirmSaveTitle: '保存しますか？',
    confirmSaveBody: '現在の立体の色と大きさをファイルに保存します。',
    confirmSaveFileLabel: 'ファイル名',
    confirmSaveSizeLabel: '大きさ',
    confirmSaveColorsLabel: '塗った箇所',
    confirmSaveAction: '保存する',
    confirmLoadTitle: '読み込みますか？',
    confirmLoadBody: '選んだファイルの色と大きさに置き換えます。現在の色は消えることがあります。',
    confirmLoadAction: 'ファイルを選ぶ',
    errorTitle: '読み込みできません',
    errorInvalidFormat: '記述の仕方が違う JSONファイルです。このアプリで保存したファイルを選んでください。',
    errorInvalidJson: 'JSONとして読めないファイルです。別のファイルを選んでください。',
    errorFileTooLarge: 'ファイルが大きすぎるため、読み込みできません。',
    savedNotice: '保存しました！',
    loadedNotice: '読み込みました！',
    paintedCount: (count) => `${count}か所`,
  },
  settings: {
    ...TRANSLATIONS.ja.settings,
    title: '設定',
    close: '閉じる',
    easyTitle: 'かんたんな設定',
    darkMode: 'ダークモード',
    language: '言語',
    jaScriptLabel: '表示の文字',
    jaScriptHiragana: 'ひらがな',
    jaScriptKanji: '漢字',
    showDimensions: '長さの線',
    showFloor: '床のグリッド',
    showShadow: '影',
    advancedEntry: '難しい設定',
    advancedNotice: '保護者の方や、先生に設定してもらってね！',
    backToEasy: '戻る',
  },
};

export function getTranslations(
  language: Language,
  jaScriptMode: JaScriptMode,
): AppStrings {
  if (language === 'ja') {
    return jaScriptMode === 'kanji' ? JA_KANJI_TRANSLATIONS : TRANSLATIONS.ja;
  }
  return TRANSLATIONS[language];
}
