import React from 'react';
import { ArrowRight, Settings } from 'lucide-react';
import { ToolDefinition } from '../types/tool';
import { AuthMenu } from './AuthMenu';
import { BrandLogo } from './BrandLogo';
import { useAuth } from '../contexts/AuthContext';

interface HomePageProps {
  tools: ToolDefinition[];
  darkMode: boolean;
  language: 'ja' | 'en' | 'zh';
  jaScriptMode: 'hiragana' | 'kanji';
  onOpenSettings: () => void;
  onOpenTool: (toolId: string) => void;
}

const TOOL_BLOCK_STYLES = [
  {
    bg: 'bg-[#2b7fff]',
    shadow: 'shadow-[0_10px_0_#1a5fd0,0_18px_32px_-12px_rgba(26,95,208,0.45)]',
    hoverShadow:
      'hover:shadow-[0_12px_0_#1a5fd0,0_22px_36px_-12px_rgba(26,95,208,0.5)]',
    kicker: 'text-[#ffe680]',
    body: 'text-white/95',
    meta: 'text-[#d9ecff]',
    cta: 'text-[#ffe680]',
  },
  {
    bg: 'bg-[#ff5470]',
    shadow: 'shadow-[0_10px_0_#d12f4c,0_18px_32px_-12px_rgba(209,47,76,0.42)]',
    hoverShadow:
      'hover:shadow-[0_12px_0_#d12f4c,0_22px_36px_-12px_rgba(209,47,76,0.48)]',
    kicker: 'text-[#fff3a3]',
    body: 'text-white/95',
    meta: 'text-[#ffe0e6]',
    cta: 'text-[#fff3a3]',
  },
  {
    bg: 'bg-[#00b87c]',
    shadow: 'shadow-[0_10px_0_#00875b,0_18px_32px_-12px_rgba(0,135,91,0.4)]',
    hoverShadow:
      'hover:shadow-[0_12px_0_#00875b,0_22px_36px_-12px_rgba(0,135,91,0.46)]',
    kicker: 'text-[#fff3a3]',
    body: 'text-white/95',
    meta: 'text-[#d7ffef]',
    cta: 'text-[#fff3a3]',
  },
  {
    bg: 'bg-[#ff9f1c]',
    shadow: 'shadow-[0_10px_0_#d47a00,0_18px_32px_-12px_rgba(212,122,0,0.4)]',
    hoverShadow:
      'hover:shadow-[0_12px_0_#d47a00,0_22px_36px_-12px_rgba(212,122,0,0.46)]',
    kicker: 'text-[#3b2200]',
    body: 'text-[#3b2200]',
    meta: 'text-[#5c3600]',
    cta: 'text-[#3b2200]',
  },
  {
    bg: 'bg-[#8b5cf6]',
    shadow: 'shadow-[0_10px_0_#6938d6,0_18px_32px_-12px_rgba(105,56,214,0.42)]',
    hoverShadow:
      'hover:shadow-[0_12px_0_#6938d6,0_22px_36px_-12px_rgba(105,56,214,0.48)]',
    kicker: 'text-[#ffe680]',
    body: 'text-white/95',
    meta: 'text-[#ede5ff]',
    cta: 'text-[#ffe680]',
  },
];

const GUIDE_STEP_STYLES = [
  {
    light: 'bg-[#ffe5ea] text-[#4d1020] shadow-[0_7px_0_#f7bfd0]',
    dark: 'bg-[#451d2d] text-[#ffe4eb] shadow-[0_7px_0_#2b101b]',
    numLight: 'bg-[#ff4d6d] text-white',
    numDark: 'bg-[#ff5c7a] text-white',
  },
  {
    light: 'bg-[#fff2be] text-[#4a3200] shadow-[0_7px_0_#f2d572]',
    dark: 'bg-[#403212] text-[#fff1bd] shadow-[0_7px_0_#261d09]',
    numLight: 'bg-[#ffbe0b] text-[#3d2800]',
    numDark: 'bg-[#ffd166] text-[#3d2800]',
  },
  {
    light: 'bg-[#d5f8ea] text-[#053b2b] shadow-[0_7px_0_#9be6c9]',
    dark: 'bg-[#123c2e] text-[#d6fff0] shadow-[0_7px_0_#09241b]',
    numLight: 'bg-[#00b87c] text-white',
    numDark: 'bg-[#10d494] text-[#042b1e]',
  },
];

function getHomeStrings(language: 'ja' | 'en' | 'zh', jaScriptMode: 'hiragana' | 'kanji') {
  if (language === 'en') {
    return {
      brand: 'さんすうビジョン',
      navTools: 'Tools',
      navGuide: 'How to use',
      settings: 'Settings',
      heroTitle: 'See, touch, and understand math.',
      heroBodyGuest:
        'Start right away without signing in. Sign in with Google to automatically save your colors and settings.',
      heroBodySignedIn:
        'You are signed in. Your colors and settings are saved automatically.',
      toolsHeading: 'Tools',
      toolCount: (n: number) => `${n}`,
      moreNote: 'More math tools will be added here.',
      guideHeading: 'How to use',
      steps: [
        {
          num: '01',
          title: 'Choose a tool',
          body: 'Click a tool card above to open it right away.',
        },
        {
          num: '02',
          title: 'Sign in for auto-save',
          body: 'Sign in with Google to save your painted colors, custom palette, and settings automatically.',
        },
        {
          num: '03',
          title: 'Return Home anytime',
          body: 'Use the Exit button in the bottom-right corner to come back to this Home screen.',
        },
      ],
    };
  }
  if (language === 'zh') {
    return {
      brand: 'さんすうビジョン',
      navTools: '工具',
      navGuide: '使用方法',
      settings: '设置',
      heroTitle: '看得见、摸得到的数学。',
      heroBodyGuest:
        '无需登录即可直接使用。使用 Google 登录后，颜色和设置会自动保存。',
      heroBodySignedIn: '已登录。你的颜色和设置会自动保存。',
      toolsHeading: '可用工具',
      toolCount: (n: number) => `${n} 个`,
      moreNote: '今后还会陆续添加更多数学工具。',
      guideHeading: '使用方法',
      steps: [
        {
          num: '01',
          title: '选择工具',
          body: '点击上方的工具卡片即可直接开始使用。',
        },
        {
          num: '02',
          title: '登录自动保存',
          body: '使用 Google 登录后，会自动保存涂好的颜色、自定义配色和设置。',
        },
        {
          num: '03',
          title: '随时返回首页',
          body: '点击右下角的“结束”按钮，可随时回到本首页。',
        },
      ],
    };
  }
  if (jaScriptMode === 'hiragana') {
    return {
      brand: 'さんすうビジョン',
      navTools: 'ツール',
      navGuide: 'つかいかた',
      settings: 'せってい',
      heroTitle: 'みて、さわって、わかる さんすう。',
      heroBodyGuest:
        'ログインなしでも すぐに つかえます。ログインすると、いろや せっていが じどうで ほぞんされます。',
      heroBodySignedIn:
        'ログインしています。かえた いろや せっていは じどうで ほぞんされます。',
      toolsHeading: 'つかえる ツール',
      toolCount: (n: number) => `${n} こ`,
      moreNote: 'ほかにも あたらしい さんすうツールを これから ふやしていくよていです。',
      guideHeading: 'つかいかた',
      steps: [
        {
          num: '01',
          title: 'ツールを えらぶ',
          body: 'うえの カードを おすと、そのまま すぐに つかえます。',
        },
        {
          num: '02',
          title: 'ログインで じどうほぞん',
          body: 'Google で ログインすると、ぬった いろや カスタムカラー・せっていが じどうで ほぞんされます。',
        },
        {
          num: '03',
          title: 'おわるときは ホームへ',
          body: 'みぎしたの「おわる」ボタンで、いつでも この ホームがめんに もどれます。',
        },
      ],
    };
  }
  return {
    brand: 'さんすうビジョン',
    navTools: 'ツール',
    navGuide: '使い方',
    settings: '設定',
    heroTitle: '見て、さわって、わかる算数。',
    heroBodyGuest:
      'ログインなしでもすぐに使えます。ログインすると、色や設定が自動で保存されます。',
    heroBodySignedIn:
      'ログインしています。変えた色や設定は自動で保存されます。',
    toolsHeading: '使えるツール',
    toolCount: (n: number) => `${n} 件`,
    moreNote: 'ほかにも新しい算数ツールをこれから増やしていく予定です。',
    guideHeading: '使い方',
    steps: [
      {
        num: '01',
        title: 'ツールを選ぶ',
        body: '上のカードを押すと、そのまま開いてすぐに使えます。',
      },
      {
        num: '02',
        title: 'ログインで自動保存',
        body: 'Google でログインすると、塗った色やカスタムカラー・設定が自動で保存されます。',
      },
      {
        num: '03',
        title: '終わるときはホームへ',
        body: '右下の「終わる」ボタンで、いつでもこのホーム画面に戻れます。',
      },
    ],
  };
}

export function HomePage({
  tools,
  darkMode,
  language,
  jaScriptMode,
  onOpenSettings,
  onOpenTool,
}: HomePageProps) {
  const { user } = useAuth();
  const s = getHomeStrings(language, jaScriptMode);
  const isJa = language === 'ja';
  const isHiragana = isJa && jaScriptMode === 'hiragana';
  const isSingleTool = tools.length === 1;

  return (
    <div
      className={`w-full h-full overflow-y-auto transition-colors duration-200 ${
        darkMode ? 'bg-[#162133] text-slate-50' : 'bg-[#edf6ff] text-[#1e2d45]'
      }`}
    >
      {/* Top Bar — borderless with soft lift */}
      <header
        className={`sticky top-0 z-20 backdrop-blur-md transition-colors ${
          darkMode
            ? 'bg-[#162133]/88 shadow-[0_6px_20px_-10px_rgba(0,0,0,0.5)]'
            : 'bg-[#edf6ff]/88 shadow-[0_6px_20px_-12px_rgba(43,127,255,0.22)]'
        }`}
      >
        <div className="mx-auto max-w-6xl px-6 h-16 flex items-center justify-between gap-6">
          <BrandLogo darkMode={darkMode} />

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onOpenSettings}
              aria-label={s.settings}
              className={`pop-press inline-flex items-center gap-1.5 px-4 h-10 rounded-2xl ${
                isHiragana ? 'text-[13px]' : 'text-sm'
              } font-extrabold whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffbe0b] ${
                darkMode
                  ? 'bg-[#ffd166] text-[#3d2800] shadow-[0_4px_0_#d4a026] hover:bg-[#ffdc8a]'
                  : 'bg-[#ffbe0b] text-[#3d2800] shadow-[0_4px_0_#d99e00] hover:bg-[#ffca33]'
              }`}
            >
              <Settings className="w-4 h-4 stroke-[2.75]" aria-hidden="true" />
              <span>{s.settings}</span>
            </button>

            <AuthMenu
              darkMode={darkMode}
              language={language}
              jaScriptMode={jaScriptMode}
            />
          </div>
        </div>
      </header>

      <main
        id="top"
        className="mx-auto max-w-6xl px-6 pt-12 pb-20 sm:pt-16 sm:pb-24 space-y-14 sm:space-y-16"
      >
        {/* Hero (no button below concept text, playful borderless toy blocks alongside) */}
        <section className="flex items-center justify-between gap-10">
          <div className={`${isJa ? 'max-w-3xl' : 'max-w-2xl'} space-y-4`}>
            <h1
              className={`font-extrabold tracking-tight leading-[1.22] ${
                isHiragana
                  ? 'text-[clamp(1.35rem,2.6vw,2.15rem)]'
                  : isJa
                    ? 'text-[clamp(1.6rem,2.9vw,2.5rem)]'
                    : 'text-[clamp(2rem,4vw,3.1rem)]'
              }`}
              style={{ textWrap: 'balance' }}
            >
              {s.heroTitle}
            </h1>
            <p
              className={`font-bold leading-relaxed ${
                isHiragana
                  ? 'text-[13px] sm:text-[14.5px] max-w-[68ch]'
                  : isJa
                    ? 'text-sm sm:text-[15.5px] max-w-[66ch]'
                    : 'text-base sm:text-lg max-w-[58ch]'
              } ${darkMode ? 'text-slate-300' : 'text-[#425a7a]'}`}
            >
              {user ? s.heroBodySignedIn : s.heroBodyGuest}
            </p>
          </div>
        </section>

        {/* Tools section (driven by src/tools/registry.ts, borderless colorful toy blocks) */}
        <section id="tools" className="space-y-6">
          <div>
            <h2
              className={`${
                isHiragana ? 'text-lg sm:text-xl' : 'text-xl sm:text-2xl'
              } font-extrabold tracking-tight`}
            >
              {s.toolsHeading}
            </h2>
          </div>

          <div
            className={
              isSingleTool
                ? isJa
                  ? 'grid grid-cols-1 max-w-3xl'
                  : 'grid grid-cols-1 max-w-2xl'
                : 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6'
            }
          >
            {tools.map((tool, index) => {
              const block = TOOL_BLOCK_STYLES[index % TOOL_BLOCK_STYLES.length];
              const copy = tool.getCopy?.(language, jaScriptMode) ?? {
                title: tool.title,
                description: tool.description,
                category: tool.category,
                metaSummary: tool.metaSummary,
                openLabel: `${tool.title}を開く`,
              };
              return (
                <article
                  key={tool.id}
                  onClick={() => onOpenTool(tool.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onOpenTool(tool.id);
                    }
                  }}
                  tabIndex={0}
                  role="button"
                  aria-label={copy.openLabel}
                  className={`group rounded-[2rem] p-7 sm:p-9 flex flex-col justify-between gap-7 text-white transition-transform duration-150 cursor-pointer hover:-translate-y-1 active:translate-y-1 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#ffbe0b] ${block.bg} ${block.shadow} ${block.hoverShadow}`}
                >
                  <div className="space-y-3">
                    <div
                      className={`${
                        isHiragana ? 'text-[11px] sm:text-xs' : 'text-xs sm:text-sm'
                      } font-extrabold tracking-wide ${block.kicker}`}
                    >
                      {copy.category}
                    </div>
                    <h3
                      className={`${
                        isJa ? 'text-2xl sm:text-3xl' : 'text-3xl sm:text-4xl'
                      } font-extrabold tracking-tight`}
                    >
                      {copy.title}
                    </h3>
                    <p
                      className={`${
                        isHiragana
                          ? 'text-[13px] sm:text-[14.5px]'
                          : isJa
                            ? 'text-sm sm:text-[15px]'
                            : 'text-sm sm:text-base'
                      } font-bold leading-relaxed ${block.body}`}
                    >
                      {copy.description}
                    </p>
                    <p
                      className={`${
                        isHiragana ? 'text-[10.5px] sm:text-[11.5px]' : 'text-xs'
                      } font-extrabold pt-1 ${block.meta}`}
                    >
                      {copy.metaSummary}
                    </p>
                  </div>

                  <div>
                    <span
                      className={`inline-flex items-center gap-2 ${
                        isHiragana ? 'text-sm sm:text-[15px]' : 'text-base'
                      } font-extrabold group-hover:underline underline-offset-4 ${block.cta}`}
                    >
                      <span>{copy.openLabel}</span>
                      <ArrowRight
                        className="w-5 h-5 stroke-[3] transition-transform duration-150 group-hover:translate-x-1"
                        aria-hidden="true"
                      />
                    </span>
                  </div>
                </article>
              );
            })}
          </div>

          <p
            className={`${isJa ? 'text-xs sm:text-[13px]' : 'text-sm'} font-bold pt-1 ${
              darkMode ? 'text-slate-400' : 'text-[#556f91]'
            }`}
          >
            {s.moreNote}
          </p>
        </section>

        {/* Simple guide — 3 colorful borderless toy-block cards */}
        <section id="guide" className="space-y-6 pt-2">
          <h2
            className={`${
              isHiragana ? 'text-lg sm:text-xl' : 'text-xl sm:text-2xl'
            } font-extrabold tracking-tight`}
          >
            {s.guideHeading}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {s.steps.map((step, idx) => {
              const style = GUIDE_STEP_STYLES[idx % GUIDE_STEP_STYLES.length];
              return (
                <div
                  key={step.num}
                  className={`rounded-3xl p-6 space-y-3 ${
                    darkMode ? style.dark : style.light
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={`w-9 h-9 rounded-2xl inline-flex items-center justify-center text-sm font-extrabold tabular-nums shrink-0 ${
                        darkMode ? style.numDark : style.numLight
                      }`}
                    >
                      {step.num}
                    </span>
                    <h3
                      className={`${
                        isHiragana
                          ? 'text-[13px] sm:text-[14px] tracking-tight'
                          : isJa
                            ? 'text-sm sm:text-[15px] tracking-tight'
                            : 'text-base sm:text-lg'
                      } font-extrabold leading-snug`}
                    >
                      {step.title}
                    </h3>
                  </div>
                  <p
                    className={`${
                      isHiragana
                        ? 'text-xs sm:text-[13px]'
                        : isJa
                          ? 'text-xs sm:text-[13.5px]'
                          : 'text-sm'
                    } font-bold leading-relaxed opacity-90`}
                  >
                    {step.body}
                  </p>
                </div>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
}
