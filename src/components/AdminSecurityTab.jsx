// 연구실 구성원 접근 권한 관리, API 보안 상태 점검, 그리고 비어 있는 샘플 컬렉션 일괄 초기화를 담당하는 화면입니다.

import {
  CheckCircle2,
  Database,
  KeyRound,
  Loader2,
  Lock,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { ADMIN_EMAIL } from '../firebase'
import {
  getStoredApiKey,
  subscribeApiKeyChange,
} from '../services/geminiService'

export default function AdminSecurityTab({
  isAdmin,
  members,
  counts,
  aiServerStatus,
  onSaveMember,
  onToggleMemberActive,
  onDeleteMember,
  onSeedMissingSamples,
  onRefreshAiStatus,
}) {
  const [email, setEmail] = useState('')
  const [name, setName] = useState('')
  const [roleLabel, setRoleLabel] = useState('')
  const [hasBrowserKey, setHasBrowserKey] = useState(() =>
    Boolean(getStoredApiKey()),
  )
  useEffect(
    () =>
      subscribeApiKeyChange(() => setHasBrowserKey(Boolean(getStoredApiKey()))),
    [],
  )
  const [specialty, setSpecialty] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isSeeding, setIsSeeding] = useState(false)

  const hasMissingCollections =
    counts.topics === 0 ||
    counts.tasks === 0 ||
    counts.meetings === 0 ||
    counts.research === 0 ||
    counts.ideas === 0

  const handleAddMember = async (event) => {
    event.preventDefault()
    if (!email.trim() || isSubmitting) return
    setIsSubmitting(true)
    try {
      await onSaveMember({
        email: email.trim(),
        name: name.trim(),
        roleLabel: roleLabel.trim(),
        specialty: specialty.trim(),
        active: true,
      })
      setEmail('')
      setName('')
      setSpecialty('')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleSeedClick = async () => {
    if (isSeeding) return
    setIsSeeding(true)
    try {
      await onSeedMissingSamples()
    } finally {
      setIsSeeding(false)
    }
  }

  return (
    <section className="space-y-6">
      {/* 1. API 보안 및 접근 권한 상태 요약 */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <KeyRound className="h-4 w-4 text-violet-600" />
              <span>AI API 키 보안 관리</span>
            </h2>
            <button
              type="button"
              onClick={onRefreshAiStatus}
              className="text-xs font-medium text-indigo-600 hover:text-indigo-800"
            >
              상태 다시 확인
            </button>
          </div>

          <div className="mt-3 space-y-2 text-xs leading-relaxed text-slate-600">
            <p>
              • <strong>대시보드 AI 분석 (서버 키):</strong> Vercel 서버
              환경변수(
              <code className="rounded bg-slate-100 px-1 py-0.5 font-mono">
                GEMINI_API_KEY
              </code>
              )에 보관된 키를 사용합니다. 키는 브라우저로 내려가지 않으며,
              Firebase 로그인 토큰을 서버에서 검증해{' '}
              <strong>관리자와 활성 연구원</strong>만 실행할 수 있습니다.
            </p>
            <p>
              • <strong>AI 초고 생성·미팅 메모 자동 등록 (브라우저 키):</strong>{' '}
              관리자가 오른쪽 위 “AI 설정”에서 입력한 키를 이 브라우저의
              localStorage에만 저장해 사용합니다. 관리자 전용이며 서버·GitHub·
              Firestore에는 저장되지 않습니다.
            </p>
          </div>

          <div className="mt-4 space-y-2 rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs">
            {aiServerStatus?.configured ? (
              <p className="flex items-center gap-1.5 font-semibold text-emerald-700">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                서버 키 연결됨: 대시보드 AI 분석 사용 가능 ({aiServerStatus.model})
              </p>
            ) : (
              <p className="font-medium text-amber-800">
                ⚠️ 서버 키 미설정: 대시보드 AI 분석을 쓰려면 Vercel → Settings →
                Environment Variables에 GEMINI_API_KEY를 등록한 뒤 재배포(Redeploy)해
                주세요.
              </p>
            )}
            {isAdmin &&
              (hasBrowserKey ? (
                <p className="flex items-center gap-1.5 font-semibold text-emerald-700">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  브라우저 키 저장됨: AI 초고 생성·미팅 메모 자동 등록 사용 가능
                </p>
              ) : (
                <p className="font-medium text-amber-800">
                  ⚠️ 브라우저 키 미설정: 오른쪽 위 “AI 설정(API 키)”에서 키를
                  저장해 주세요.
                </p>
              ))}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <Lock className="h-4 w-4 text-emerald-600" />
            <span>3단계 접근 권한 구조 (Firestore Rules)</span>
          </h2>
          <ul className="mt-3 space-y-2 text-xs leading-relaxed text-slate-600">
            <li>
              • <strong className="text-slate-900">관리자 (PI):</strong>{' '}
              <code className="rounded bg-slate-100 px-1 py-0.5 font-mono">
                {ADMIN_EMAIL}
              </code>{' '}
              — 모든 공개/비공개 자료 관리, 연구원 등록/해제, AI 분석
            </li>
            <li>
              • <strong className="text-slate-900">등록된 연구원:</strong>{' '}
              <code className="rounded bg-slate-100 px-1 py-0.5 font-mono">
                lab_members
              </code>
              에 활성 등록된 Google 계정 — 비공개 연구자료 열람, 주제·업무·미팅·논문 작성 및 AI 분석
            </li>
            <li>
              • <strong className="text-slate-900">외부 방문자:</strong> 비로그인
              또는 미등록 계정 —{' '}
              <code className="rounded bg-slate-100 px-1 py-0.5 font-mono">
                isPublic == true
              </code>{' '}
              항목만 읽기 전용 열람
            </li>
          </ul>
        </div>
      </div>

      {/* 2. 연구원(멤버) 등록 및 권한 관리 */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <Users className="h-4 w-4 text-slate-700" />
              <span>연구실 구성원 접근 권한 관리</span>
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              등록된 Google 이메일 계정은 로그인 시 비공개 자료 열람, 업무/미팅
              작성, AI 분석 기능을 사용할 수 있습니다.
            </p>
          </div>
          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
            등록 연구원 {members.length}명
          </span>
        </div>

        {!isAdmin ? (
          <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600">
            연구원 추가·비활성화·삭제는 관리자(PI) 계정(
            <strong>{ADMIN_EMAIL}</strong>)에서만 변경할 수 있습니다.
          </div>
        ) : (
          <>
            <form
              onSubmit={handleAddMember}
              className="mt-4 grid grid-cols-1 gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3.5 sm:grid-cols-2 lg:grid-cols-5"
            >
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="연구원 Google 이메일 *"
                className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-slate-500 focus:outline-none lg:col-span-2"
              />
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="이름 (예: 이석사)"
                className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-slate-500 focus:outline-none"
              />
              <input
                type="text"
                value={roleLabel}
                onChange={(e) => setRoleLabel(e.target.value)}
                placeholder="직책 (예: 석사과정, 박사과정)"
                className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-slate-500 focus:outline-none"
              />
              <div className="flex gap-2">
                <input
                  type="text"
                  value={specialty}
                  onChange={(e) => setSpecialty(e.target.value)}
                  placeholder="담당 분야 (선택)"
                  className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-slate-500 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  <span>{isSubmitting ? '등록 중' : '등록'}</span>
                </button>
              </div>
            </form>

            {members.length === 0 ? (
              <p className="mt-4 text-xs text-slate-500">
                아직 추가로 등록된 연구원이 없습니다. 위 입력창에 연구원의
                Google 이메일을 입력해 초대해 보세요.
              </p>
            ) : (
              <div className="mt-4 divide-y divide-slate-100 rounded-xl border border-slate-200">
                {members.map((member) => (
                  <div
                    key={member.email}
                    className="flex flex-col gap-2 p-3.5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-slate-900">
                          {member.name}
                        </span>
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                          {member.roleLabel || '연구원'}
                        </span>
                        {member.specialty && (
                          <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-700">
                            {member.specialty}
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {member.email}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onToggleMemberActive(member)}
                        className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold transition ${
                          member.active
                            ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200 hover:bg-emerald-100'
                            : 'bg-slate-100 text-slate-500 ring-1 ring-slate-200 hover:bg-slate-200'
                        }`}
                      >
                        <ShieldCheck className="h-3.5 w-3.5" />
                        <span>{member.active ? '활성 권한' : '비활성(차단)'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteMember(member)}
                        aria-label="연구원 삭제"
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1 text-xs font-medium text-rose-700 hover:bg-rose-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>제거</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>

      {/* 3. 미입력 컬렉션 샘플 데이터 채우기 */}
      {isAdmin && (
        <div className="flex flex-col gap-3 rounded-2xl border border-indigo-200 bg-indigo-50/70 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white">
              <Database className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-indigo-950">
                연구실 통합 샘플 데이터 점검
              </h2>
              <p className="mt-0.5 text-xs text-indigo-800">
                현재 저장 현황: 연구 주제 {counts.topics}건 · 업무{' '}
                {counts.tasks}건 · 미팅 {counts.meetings}건 · 연구자료{' '}
                {counts.research}건 · 논문/초고 {counts.ideas}건 (기존
                데이터는 유지하고 비어 있는 항목만 채웁니다)
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={!hasMissingCollections || isSeeding}
            onClick={handleSeedClick}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSeeding && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            <span>
              {hasMissingCollections
                ? isSeeding
                  ? '채우는 중...'
                  : '비어 있는 샘플 데이터 채우기'
                : '모든 컬렉션에 데이터가 있습니다'}
            </span>
          </button>
        </div>
      )}
    </section>
  )
}
