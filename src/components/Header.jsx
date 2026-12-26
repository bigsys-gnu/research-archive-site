// 상단 헤더에서 사이트 제목, 3단계 권한(관리자·연구원·방문자) 로그인 상태, 그리고 통합 연구실 탭 전환을 담당합니다.

import {
  BookOpen,
  CalendarDays,
  Eye,
  KeyRound,
  FileText,
  FolderKanban,
  LayoutDashboard,
  LogIn,
  LogOut,
  ScrollText,
  Shield,
  ShieldCheck,
  UserCheck,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import {
  getStoredApiKey,
  subscribeApiKeyChange,
} from '../services/geminiService'
import GeminiKeyModal from './GeminiKeyModal'

export default function Header({
  activeTab,
  onChangeTab,
  counts,
  user,
  userRole,
  authLoading,
  onLogin,
  onLogout,
}) {
  const isAdmin = userRole === 'admin'
  const isMember = userRole === 'member'
  const canAccessLab = isAdmin || isMember
  const [showKeyModal, setShowKeyModal] = useState(false)
  const [hasGeminiKey, setHasGeminiKey] = useState(() =>
    Boolean(getStoredApiKey()),
  )
  useEffect(
    () =>
      subscribeApiKeyChange(() => setHasGeminiKey(Boolean(getStoredApiKey()))),
    [],
  )

  const tabs = [
    {
      id: 'dashboard',
      label: '대시보드 · AI',
      count: null,
      icon: LayoutDashboard,
    },
    {
      id: 'topics',
      label: '연구 주제 · 업무',
      count: counts.topics + counts.tasks,
      icon: FolderKanban,
    },
    {
      id: 'meetings',
      label: '미팅 기록',
      count: counts.meetings,
      icon: CalendarDays,
    },
    {
      id: 'research',
      label: '연구 자료',
      count: counts.research,
      icon: FileText,
    },
    {
      id: 'ideas',
      label: '논문 · 초고 현황',
      count: counts.ideas,
      icon: ScrollText,
    },
    ...(canAccessLab
      ? [
          {
            id: 'admin',
            label: '권한 · 보안 관리',
            count: null,
            icon: Shield,
          },
        ]
      : []),
  ]

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-col gap-3 py-4 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-white shadow-sm">
              <BookOpen className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-slate-900 sm:text-xl">
                나만의 연구 아카이브 &amp; 연구실 워크스페이스
              </h1>
              <p className="text-xs text-slate-500">
                주제·업무·미팅·연구자료·논문 현황 통합 관리 및 AI 분석 플랫폼
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {authLoading ? (
              <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-500">
                로그인 상태 확인 중...
              </span>
            ) : user ? (
              <>
                {isAdmin ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800">
                    <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                    <span>관리자(PI) 모드</span>
                  </span>
                ) : isMember ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-800">
                    <UserCheck className="h-3.5 w-3.5 text-indigo-600" />
                    <span>연구원 멤버 모드</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800">
                    <Eye className="h-3.5 w-3.5 text-amber-600" />
                    <span>방문자 모드입니다(읽기 전용)</span>
                  </span>
                )}

                <span className="max-w-[200px] truncate rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-medium text-slate-700">
                  {user.email}
                </span>

                {/* 관리자에게만 렌더링되는 AI 설정 버튼 (방문자·연구원 화면에는 없음) */}
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => setShowKeyModal(true)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-violet-200 bg-violet-50 px-3 py-1.5 text-xs font-semibold text-violet-700 transition hover:bg-violet-100"
                  >
                    <KeyRound className="h-3.5 w-3.5" />
                    <span>AI 설정(API 키)</span>
                    <span
                      className={`h-2 w-2 rounded-full ${
                        hasGeminiKey ? 'bg-emerald-500' : 'bg-slate-300'
                      }`}
                      aria-label={hasGeminiKey ? '키 저장됨' : '미설정'}
                    />
                  </button>
                )}

                <button
                  type="button"
                  onClick={onLogout}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>로그아웃</span>
                </button>
              </>
            ) : (
              <>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-600">
                  <Eye className="h-3.5 w-3.5 text-slate-500" />
                  <span>공개 자료 열람 모드</span>
                </span>
                <button
                  type="button"
                  onClick={onLogin}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-slate-800"
                >
                  <LogIn className="h-3.5 w-3.5" />
                  <span>연구실 로그인 (관리자·연구원)</span>
                </button>
              </>
            )}
          </div>
        </div>

        <nav className="-mb-px flex gap-1.5 overflow-x-auto" aria-label="주요 메뉴">
          {tabs.map((tab) => {
            const Icon = tab.icon
            const isActive = activeTab === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onChangeTab(tab.id)}
                className={`inline-flex shrink-0 items-center gap-2 border-b-2 px-3.5 py-3 text-sm font-semibold transition-colors ${
                  isActive
                    ? 'border-slate-900 text-slate-900'
                    : 'border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-700'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{tab.label}</span>
                {tab.count !== null && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                      isActive
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            )
          })}
        </nav>
      </div>
      {isAdmin && showKeyModal && (
        <GeminiKeyModal onClose={() => setShowKeyModal(false)} />
      )}
    </header>
  )
}
