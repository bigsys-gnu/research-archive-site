// 상단 헤더에서 사이트 제목, 로컬 데모 안내 배지, 그리고 연구 자료/콘텐츠 초고 탭 전환을 담당합니다.

import { BookOpen, FileText, HardDrive, Lightbulb } from 'lucide-react'

export default function Header({
  activeTab,
  onChangeTab,
  researchCount,
  ideasCount,
}) {
  const tabs = [
    {
      id: 'research',
      label: '연구 자료',
      count: researchCount,
      icon: FileText,
    },
    {
      id: 'ideas',
      label: '콘텐츠 초고 & 아이디어',
      count: ideasCount,
      icon: Lightbulb,
    },
  ]

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-white shadow-sm">
              <BookOpen className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-slate-900 sm:text-xl">
                나만의 연구 아카이브 &amp; 아이디어 노트
              </h1>
              <p className="text-xs text-slate-500">
                연구 자료 정리부터 콘텐츠 초고 구상까지 한곳에서 관리하세요
              </p>
            </div>
          </div>

          <div className="inline-flex w-fit items-center gap-2 rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-800">
            <HardDrive className="h-3.5 w-3.5 shrink-0 text-amber-600" />
            <span>로컬 데모 모드 · 3교시에 로그인 연결 예정</span>
          </div>
        </div>

        <nav className="-mb-px flex gap-2 overflow-x-auto" aria-label="주요 메뉴">
          {tabs.map((tab) => {
            const Icon = tab.icon
            const isActive = activeTab === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onChangeTab(tab.id)}
                className={`inline-flex shrink-0 items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold transition-colors ${
                  isActive
                    ? 'border-slate-900 text-slate-900'
                    : 'border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-700'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{tab.label}</span>
                <span
                  className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                    isActive
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            )
          })}
        </nav>
      </div>
    </header>
  )
}
