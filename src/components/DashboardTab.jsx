// 연구실 전체 현황 요약, 연구원별 업무 부하, 그리고 Gemini AI 기반 미팅·연구자료 분석 및 후속 업무 도출을 제공하는 대시보드 화면입니다.

import {
  AlertTriangle,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  FolderKanban,
  ListChecks,
  Loader2,
  PlusCircle,
  Sparkles,
  Users,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { formatDate } from '../data/sampleData'

export default function DashboardTab({
  topics,
  tasks,
  meetings,
  researchItems,
  ideaDrafts,
  aiReports,
  canEditLab,
  aiServerStatus,
  aiScopePreset,
  onRunAiAnalysis,
  onAdoptSuggestedTask,
  onNavigateTab,
}) {
  const [scope, setScope] = useState(aiScopePreset?.scope || 'overall')
  const [selectedTargetId, setSelectedTargetId] = useState(
    aiScopePreset?.targetId || '',
  )
  const [focusPrompt, setFocusPrompt] = useState(
    aiScopePreset?.focusPrompt || '',
  )
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [adoptingKey, setAdoptingKey] = useState('')

  const stats = useMemo(() => {
    const avgProgress =
      topics.length > 0
        ? Math.round(
            topics.reduce((sum, t) => sum + Number(t.progress || 0), 0) /
              topics.length,
          )
        : 0
    const activeTasks = tasks.filter((t) => t.status !== '완료')
    const urgentTasks = activeTasks.filter((t) => t.priority === '높음')
    const paperReadyCount = ideaDrafts.filter((d) =>
      ['발행 준비', '투고 준비', '심사 중', '게재 완료'].includes(d.status),
    ).length

    return {
      avgProgress,
      activeTaskCount: activeTasks.length,
      urgentTaskCount: urgentTasks.length,
      completedTaskCount: tasks.length - activeTasks.length,
      paperReadyCount,
    }
  }, [topics, tasks, ideaDrafts])

  const researcherWorkloads = useMemo(() => {
    const map = new Map()
    tasks.forEach((task) => {
      const name = (task.assigneeName || '미지정').trim()
      if (!map.has(name)) {
        map.set(name, { name, total: 0, done: 0, high: 0 })
      }
      const entry = map.get(name)
      entry.total += 1
      if (task.status === '완료') entry.done += 1
      if (task.status !== '완료' && task.priority === '높음') entry.high += 1
    })
    return Array.from(map.values()).sort((a, b) => b.total - a.total)
  }, [tasks])

  const latestReport = aiReports[0] || null

  const handleAnalyzeClick = async () => {
    if (isAnalyzing) return
    setIsAnalyzing(true)
    try {
      await onRunAiAnalysis({
        scope,
        targetId: selectedTargetId,
        focusPrompt,
      })
    } finally {
      setIsAnalyzing(false)
    }
  }

  const handleAdoptTask = async (reportId, taskIndex, task) => {
    const key = `${reportId}-${taskIndex}`
    setAdoptingKey(key)
    try {
      await onAdoptSuggestedTask(reportId, taskIndex, task)
    } finally {
      setAdoptingKey('')
    }
  }

  return (
    <section className="space-y-6">
      {/* 상단 주요 현황 카드 */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <button
          type="button"
          onClick={() => onNavigateTab('topics')}
          className="rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-xs transition hover:border-slate-300 hover:shadow-sm"
        >
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>진행 연구 주제</span>
            <FolderKanban className="h-4 w-4 text-indigo-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {topics.length}건
          </p>
          <p className="mt-1 text-xs text-slate-500">
            평균 진행률 <strong className="text-slate-700">{stats.avgProgress}%</strong>
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('topics')}
          className="rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-xs transition hover:border-slate-300 hover:shadow-sm"
        >
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>연구원 진행 업무</span>
            <ListChecks className="h-4 w-4 text-sky-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {stats.activeTaskCount}건 진행 중
          </p>
          <p className="mt-1 text-xs text-slate-500">
            높은 우선순위{' '}
            <strong className="text-rose-600">{stats.urgentTaskCount}건</strong> ·
            완료 {stats.completedTaskCount}건
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('meetings')}
          className="rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-xs transition hover:border-slate-300 hover:shadow-sm"
        >
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>누적 미팅 기록</span>
            <CalendarDays className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {meetings.length}회
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {meetings[0]
              ? `최근 미팅 ${meetings[0].meetingDate || formatDate(meetings[0].createdAt)}`
              : '등록된 미팅 없음'}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('ideas')}
          className="rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-xs transition hover:border-slate-300 hover:shadow-sm"
        >
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>연구 자료 · 논문 현황</span>
            <BookOpen className="h-4 w-4 text-amber-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            자료 {researchItems.length} · 논문 {ideaDrafts.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            투고/발행 단계{' '}
            <strong className="text-emerald-700">
              {stats.paperReadyCount}건
            </strong>
          </p>
        </button>
      </div>

      {/* 연구원별 업무 현황 & 연구 주제 진행률 요약 */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Users className="h-4 w-4 text-slate-700" />
              <span>연구원별 업무 현황</span>
            </h2>
            <button
              type="button"
              onClick={() => onNavigateTab('topics')}
              className="text-xs font-medium text-indigo-600 hover:text-indigo-800"
            >
              업무 보드 보기 →
            </button>
          </div>

          {researcherWorkloads.length === 0 ? (
            <p className="mt-4 text-xs text-slate-500">
              등록된 연구원 업무가 없습니다.
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              {researcherWorkloads.map((person) => {
                const doneRatio =
                  person.total > 0
                    ? Math.round((person.done / person.total) * 100)
                    : 0
                return (
                  <div
                    key={person.name}
                    className="rounded-xl border border-slate-100 bg-slate-50/70 p-3"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-900">
                        {person.name}
                      </span>
                      <span className="text-slate-500">
                        완료 {person.done}/{person.total}건
                        {person.high > 0 && (
                          <span className="ml-2 font-semibold text-rose-600">
                            · 긴급 {person.high}건
                          </span>
                        )}
                      </span>
                    </div>
                    <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                      <div
                        className="h-full rounded-full bg-slate-900 transition-all"
                        style={{ width: `${doneRatio}%` }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <FolderKanban className="h-4 w-4 text-slate-700" />
              <span>연구 주제별 진행상황</span>
            </h2>
            <button
              type="button"
              onClick={() => onNavigateTab('topics')}
              className="text-xs font-medium text-indigo-600 hover:text-indigo-800"
            >
              주제 관리 →
            </button>
          </div>

          {topics.length === 0 ? (
            <p className="mt-4 text-xs text-slate-500">
              등록된 연구 주제가 없습니다.
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              {topics.slice(0, 4).map((topic) => (
                <div
                  key={topic.id}
                  className="rounded-xl border border-slate-100 bg-slate-50/70 p-3"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="line-clamp-1 font-bold text-slate-900">
                      {topic.title}
                    </span>
                    <span className="shrink-0 font-semibold text-indigo-700">
                      {topic.progress ?? 0}%
                    </span>
                  </div>
                  <div className="mt-1 flex items-center justify-between text-[11px] text-slate-500">
                    <span>담당: {topic.leadName || '미지정'}</span>
                    <span>{topic.status}</span>
                  </div>
                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                    <div
                      className="h-full rounded-full bg-indigo-600 transition-all"
                      style={{
                        width: `${Math.min(100, Math.max(0, Number(topic.progress || 0)))}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* AI 연구 분석 & 후속 업무 도출 패널 */}
      <div className="rounded-2xl border border-violet-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 sm:text-lg">
              <Sparkles className="h-5 w-5 text-violet-600" />
              <span>AI 연구 분석 &amp; 후속 업무 자동 도출</span>
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
              축적된 연구 자료, 미팅 기록, 진행 업무를 서버에 안전하게 보관된
              Gemini API로 분석해 다음 실행 과제를 제안합니다.
            </p>
          </div>

          {canEditLab && (
            <span
              className={`inline-flex w-fit items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                aiServerStatus?.configured
                  ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                  : 'bg-amber-50 text-amber-800 ring-1 ring-amber-200'
              }`}
            >
              {aiServerStatus?.configured
                ? `서버 API 연결 준비됨 (${aiServerStatus.model})`
                : '서버 GEMINI_API_KEY 설정 확인 필요'}
            </span>
          )}
        </div>

        {!canEditLab ? (
          <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600">
            AI 연구 분석과 후속 업무 도출 기능은{' '}
            <strong>관리자 또는 등록된 연구원 계정</strong>으로 로그인한 뒤
            사용할 수 있습니다.
          </div>
        ) : (
          <div className="mt-5 space-y-4">
            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  분석 범위
                </label>
                <select
                  value={scope}
                  onChange={(e) => {
                    setScope(e.target.value)
                    setSelectedTargetId('')
                  }}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-violet-400 focus:bg-white focus:outline-none"
                >
                  <option value="overall">전체 연구실 종합 분석</option>
                  <option value="topic">특정 연구 주제 집중 분석</option>
                  <option value="meeting">특정 미팅 기록 기반 도출</option>
                </select>
              </div>

              {scope === 'topic' && (
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    대상 연구 주제
                  </label>
                  <select
                    value={selectedTargetId}
                    onChange={(e) => setSelectedTargetId(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-violet-400 focus:bg-white focus:outline-none"
                  >
                    <option value="">전체 주제 포함</option>
                    {topics.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.title}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {scope === 'meeting' && (
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    대상 미팅 기록
                  </label>
                  <select
                    value={selectedTargetId}
                    onChange={(e) => setSelectedTargetId(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-violet-400 focus:bg-white focus:outline-none"
                  >
                    <option value="">최근 미팅 전체</option>
                    {meetings.map((m) => (
                      <option key={m.id} value={m.id}>
                        [{m.meetingDate}] {m.title}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className={scope === 'overall' ? 'md:col-span-2' : ''}>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  집중 분석 요청 (선택)
                </label>
                <input
                  type="text"
                  value={focusPrompt}
                  onChange={(e) => setFocusPrompt(e.target.value)}
                  placeholder="예: 이번 주 논문 투고를 위해 시급한 실험과 후속 업무를 도출해 주세요"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-violet-400 focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-slate-500">
                현재 DB 기준 주제 {topics.length}건 · 업무 {tasks.length}건 ·
                미팅 {meetings.length}건 · 자료 {researchItems.length}건 ·
                논문/초고 {ideaDrafts.length}건을 함께 분석합니다.
              </p>

              <button
                type="button"
                onClick={handleAnalyzeClick}
                disabled={isAnalyzing}
                className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-violet-700 disabled:opacity-60"
              >
                {isAnalyzing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>AI 분석 실행 중...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    <span>AI 분석 및 후속 업무 도출</span>
                  </>
                )}
              </button>
            </div>

            {latestReport && (
              <div className="mt-4 space-y-4 rounded-2xl border border-violet-100 bg-violet-50/40 p-4 sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-violet-100 pb-3">
                  <span className="text-xs font-bold text-violet-900">
                    최근 AI 연구 브리핑
                  </span>
                  <span className="text-xs text-slate-500">
                    생성 {formatDate(latestReport.createdAt)} · 요청자{' '}
                    {latestReport.createdBy}
                  </span>
                </div>

                <div>
                  <h3 className="text-xs font-bold text-slate-700">
                    전체 진행 상황 요약
                  </h3>
                  <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-slate-800">
                    {latestReport.overview}
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                  <div className="rounded-xl bg-white p-3.5 ring-1 ring-slate-200">
                    <h4 className="flex items-center gap-1.5 text-xs font-bold text-emerald-700">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      주요 진척 사항
                    </h4>
                    <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-slate-700">
                      {(latestReport.progressHighlights || []).map((item, i) => (
                        <li key={i}>• {item}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-xl bg-white p-3.5 ring-1 ring-slate-200">
                    <h4 className="flex items-center gap-1.5 text-xs font-bold text-amber-700">
                      <AlertTriangle className="h-3.5 w-3.5" />
                      병목 · 보완 필요 요소
                    </h4>
                    <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-slate-700">
                      {(latestReport.risksAndGaps || []).map((item, i) => (
                        <li key={i}>• {item}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-xl bg-white p-3.5 ring-1 ring-slate-200">
                    <h4 className="flex items-center gap-1.5 text-xs font-bold text-indigo-700">
                      <BookOpen className="h-3.5 w-3.5" />
                      논문 · 초고 작성 제안
                    </h4>
                    <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-slate-700">
                      {(latestReport.paperRecommendations || []).map(
                        (item, i) => (
                          <li key={i}>• {item}</li>
                        ),
                      )}
                    </ul>
                  </div>
                </div>

                {latestReport.suggestedTasks &&
                  latestReport.suggestedTasks.length > 0 && (
                    <div>
                      <h3 className="mb-2.5 text-xs font-bold text-slate-800">
                        AI가 도출한 후속 연구 업무 (클릭 한 번으로 업무 보드에
                        등록)
                      </h3>
                      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                        {latestReport.suggestedTasks.map((task, index) => {
                          const key = `${latestReport.id}-${index}`
                          const isBusy = adoptingKey === key
                          return (
                            <div
                              key={key}
                              className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs"
                            >
                              <div>
                                <div className="flex items-center justify-between gap-2">
                                  <span className="rounded-md bg-violet-50 px-2 py-0.5 text-[11px] font-semibold text-violet-700">
                                    우선순위: {task.priority}
                                  </span>
                                  <span className="text-[11px] text-slate-500">
                                    담당: {task.assigneeName || '미지정'}
                                    {task.dueDateSuggestion
                                      ? ` · 기한 ${task.dueDateSuggestion}`
                                      : ''}
                                  </span>
                                </div>
                                <p className="mt-2 text-sm font-bold text-slate-900">
                                  {task.title}
                                </p>
                                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                                  {task.description}
                                </p>
                              </div>

                              <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5">
                                <span className="text-[11px] text-slate-400">
                                  {task.relatedTopicTitle || '일반 후속 업무'}
                                </span>
                                {task.adopted ? (
                                  <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                                    <CheckCircle2 className="h-3.5 w-3.5" />
                                    업무 등록됨
                                  </span>
                                ) : (
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() =>
                                      handleAdoptTask(
                                        latestReport.id,
                                        index,
                                        task,
                                      )
                                    }
                                    className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:opacity-50"
                                  >
                                    <PlusCircle className="h-3.5 w-3.5" />
                                    <span>
                                      {isBusy ? '등록 중...' : '업무로 등록'}
                                    </span>
                                  </button>
                                )}
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  )}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  )
}
