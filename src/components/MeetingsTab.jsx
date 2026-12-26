// 연구실 미팅 기록을 날짜순으로 관리하고 특정 미팅 내용을 바탕으로 AI 후속 업무 도출로 바로 연결하는 화면입니다.

import {
  CalendarDays,
  FolderKanban,
  Globe,
  Lock,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Users,
  X,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import MeetingAiImportPanel from './MeetingAiImportPanel'

export default function MeetingsTab({
  meetings,
  topics,
  canEditLab,
  isAdmin,
  currentUserEmail,
  onAdd,
  onEdit,
  onDelete,
  onTogglePublic,
  onAnalyzeMeeting,
  labMembers = [],
  tasks = [],
  onImportFromMemo,
}) {
  const [searchQuery, setSearchQuery] = useState('')
  const [topicFilter, setTopicFilter] = useState('전체')

  const topicMap = useMemo(() => {
    const map = new Map()
    topics.forEach((t) => map.set(t.id, t))
    return map
  }, [topics])

  const filteredMeetings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return meetings.filter((m) => {
      if (topicFilter !== '전체' && m.topicId !== topicFilter) return false
      if (!q) return true
      const inTitle = (m.title || '').toLowerCase().includes(q)
      const inSummary = (m.summary || '').toLowerCase().includes(q)
      const inDecisions = (m.decisions || '').toLowerCase().includes(q)
      const inParticipants = (m.participants || []).some((p) =>
        p.toLowerCase().includes(q),
      )
      return inTitle || inSummary || inDecisions || inParticipants
    })
  }, [meetings, searchQuery, topicFilter])

  return (
    <section className="space-y-6">
      {/* 관리자에게만 렌더링: 방문자·연구원 화면에는 메모 자동 등록 패널이 존재하지 않습니다. */}
      {isAdmin && (
        <MeetingAiImportPanel
          topics={topics}
          members={labMembers}
          existingTasks={tasks}
          onImport={onImportFromMemo}
        />
      )}

      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900 sm:text-lg">
              연구실 미팅 기록 &amp; 결정 사항
            </h2>
            <p className="mt-0.5 text-sm text-slate-500">
              {canEditLab
                ? '정기 랩미팅 논의 내용과 결정 사항을 기록하고 AI로 후속 업무를 바로 도출할 수 있습니다.'
                : '공개된 연구실 미팅 요약과 주요 진행 기록을 열람할 수 있습니다.'}
            </p>
          </div>
          {canEditLab && (
            <button
              type="button"
              onClick={onAdd}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800"
            >
              <Plus className="h-4 w-4" />
              <span>새 미팅 기록 추가</span>
            </button>
          )}
        </div>

        <div className="mt-4 flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="미팅 제목, 논의 내용, 결정 사항, 참석자로 검색..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pr-9 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-400 focus:bg-white focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="검색어 지우기"
                className="absolute top-1/2 right-3 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <select
            value={topicFilter}
            onChange={(e) => setTopicFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-medium text-slate-800 focus:outline-none"
          >
            <option value="전체">연관 연구 주제: 전체</option>
            {topics.map((t) => (
              <option key={t.id} value={t.id}>
                {t.title}
              </option>
            ))}
          </select>
        </div>
      </div>

      {filteredMeetings.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center text-sm text-slate-500">
          표시할 미팅 기록이 없습니다.
        </div>
      ) : (
        <div className="space-y-4">
          {filteredMeetings.map((meeting) => {
            const linkedTopic = meeting.topicId
              ? topicMap.get(meeting.topicId)
              : null
            const canDelete =
              isAdmin ||
              (canEditLab && meeting.createdBy === currentUserEmail)

            return (
              <article
                key={meeting.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-800">
                        <CalendarDays className="h-3.5 w-3.5 text-slate-600" />
                        {meeting.meetingDate || '날짜 미정'}
                      </span>

                      {linkedTopic && (
                        <span className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-700">
                          <FolderKanban className="h-3.5 w-3.5" />
                          {linkedTopic.title}
                        </span>
                      )}
                    </div>

                    <h3 className="mt-2.5 text-base font-bold text-slate-900">
                      {meeting.title}
                    </h3>
                  </div>

                  {canEditLab ? (
                    <button
                      type="button"
                      onClick={() => onTogglePublic(meeting)}
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        meeting.isPublic
                          ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                          : 'bg-slate-100 text-slate-600 ring-1 ring-slate-200'
                      }`}
                    >
                      {meeting.isPublic ? (
                        <>
                          <Globe className="h-3 w-3" />
                          공개
                        </>
                      ) : (
                        <>
                          <Lock className="h-3 w-3" />
                          비공개
                        </>
                      )}
                    </button>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
                      <Globe className="h-3 w-3" />
                      공개
                    </span>
                  )}
                </div>

                {meeting.participants && meeting.participants.length > 0 && (
                  <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs text-slate-600">
                    <span className="inline-flex items-center gap-1 font-medium text-slate-500">
                      <Users className="h-3.5 w-3.5" />
                      참석자:
                    </span>
                    {meeting.participants.map((person, idx) => (
                      <span
                        key={idx}
                        className="rounded-md bg-slate-100 px-2 py-0.5 font-medium text-slate-700"
                      >
                        {person}
                      </span>
                    ))}
                  </div>
                )}

                <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
                  <div className="rounded-xl bg-slate-50 p-3.5">
                    <p className="text-xs font-bold text-slate-700">논의 요약</p>
                    <p className="mt-1.5 whitespace-pre-line text-xs leading-relaxed text-slate-600">
                      {meeting.summary}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3.5">
                    <p className="text-xs font-bold text-slate-700">결정 사항</p>
                    <p className="mt-1.5 whitespace-pre-line text-xs leading-relaxed text-slate-600">
                      {meeting.decisions || '기록된 결정 사항 없음'}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3.5">
                    <p className="text-xs font-bold text-slate-700">
                      미팅 메모상 후속 조치
                    </p>
                    <p className="mt-1.5 whitespace-pre-line text-xs leading-relaxed text-slate-600">
                      {meeting.actionItemsText || '기록된 후속 조치 없음'}
                    </p>
                  </div>
                </div>

                {canEditLab && (
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3.5">
                    <button
                      type="button"
                      onClick={() => onAnalyzeMeeting(meeting)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-violet-50 px-3 py-1.5 text-xs font-semibold text-violet-700 transition hover:bg-violet-100"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>이 미팅으로 AI 후속업무 도출</span>
                    </button>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onEdit(meeting)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        수정
                      </button>
                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => onDelete(meeting)}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          삭제
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </article>
            )
          })}
        </div>
      )}
    </section>
  )
}
