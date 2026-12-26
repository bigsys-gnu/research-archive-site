// 연구 주제별 담당자·진행률과 연구원별 실행 업무를 필터링하고 상태를 즉시 업데이트하는 화면입니다.

import {
  CalendarClock,
  Globe,
  Lock,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
  User,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { TASK_PRIORITIES, TASK_STATUSES } from '../data/sampleData'

const TOPIC_BADGE_STYLES = {
  계획: 'bg-slate-100 text-slate-700 ring-1 ring-slate-200',
  '진행 중': 'bg-sky-50 text-sky-800 ring-1 ring-sky-200',
  '논문 작성': 'bg-indigo-50 text-indigo-800 ring-1 ring-indigo-200',
  완료: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200',
}

const PRIORITY_STYLES = {
  높음: 'bg-rose-50 text-rose-700 ring-1 ring-rose-200',
  보통: 'bg-amber-50 text-amber-800 ring-1 ring-amber-200',
  낮음: 'bg-slate-100 text-slate-600 ring-1 ring-slate-200',
}

export default function TopicsTasksTab({
  topics,
  tasks,
  meetings,
  canEditLab,
  isAdmin,
  currentUserEmail,
  onAddTopic,
  onEditTopic,
  onDeleteTopic,
  onToggleTopicPublic,
  onAddTask,
  onEditTask,
  onDeleteTask,
  onToggleTaskPublic,
  onChangeTaskStatus,
}) {
  const [assigneeFilter, setAssigneeFilter] = useState('전체')
  const [statusFilter, setStatusFilter] = useState('전체')
  const [priorityFilter, setPriorityFilter] = useState('전체')
  const [topicFilter, setTopicFilter] = useState('전체')

  const topicMap = useMemo(() => {
    const map = new Map()
    topics.forEach((t) => map.set(t.id, t))
    return map
  }, [topics])

  const meetingMap = useMemo(() => {
    const map = new Map()
    meetings.forEach((m) => map.set(m.id, m))
    return map
  }, [meetings])

  const assignees = useMemo(() => {
    const set = new Set()
    tasks.forEach((t) => {
      if (t.assigneeName) set.add(t.assigneeName)
    })
    return ['전체', ...Array.from(set).sort((a, b) => a.localeCompare(b, 'ko'))]
  }, [tasks])

  const filteredTasks = useMemo(() => {
    return tasks.filter((task) => {
      if (assigneeFilter !== '전체' && task.assigneeName !== assigneeFilter)
        return false
      if (statusFilter !== '전체' && task.status !== statusFilter) return false
      if (priorityFilter !== '전체' && task.priority !== priorityFilter)
        return false
      if (topicFilter !== '전체' && task.topicId !== topicFilter) return false
      return true
    })
  }, [tasks, assigneeFilter, statusFilter, priorityFilter, topicFilter])

  return (
    <section className="space-y-8">
      {/* 1. 연구 주제 섹션 */}
      <div className="space-y-4">
        <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div>
            <h2 className="text-base font-bold text-slate-900 sm:text-lg">
              연구 주제별 담당자 &amp; 진행상황
            </h2>
            <p className="mt-0.5 text-sm text-slate-500">
              연구실 주요 과제별 책임 연구원과 현재 진행률(%)을 관리합니다.
            </p>
          </div>
          {canEditLab && (
            <button
              type="button"
              onClick={onAddTopic}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800"
            >
              <Plus className="h-4 w-4" />
              <span>새 연구 주제 추가</span>
            </button>
          )}
        </div>

        {topics.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-10 text-center text-sm text-slate-500">
            표시할 연구 주제가 없습니다.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {topics.map((topic) => {
              const relatedTasksCount = tasks.filter(
                (t) => t.topicId === topic.id,
              ).length
              const canDelete =
                isAdmin ||
                (canEditLab && topic.createdBy === currentUserEmail)
              const progressValue = Math.min(
                100,
                Math.max(0, Number(topic.progress || 0)),
              )

              return (
                <article
                  key={topic.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-slate-300 hover:shadow-sm"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          TOPIC_BADGE_STYLES[topic.status] ||
                          'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {topic.status}
                      </span>

                      {canEditLab ? (
                        <button
                          type="button"
                          onClick={() => onToggleTopicPublic(topic)}
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                            topic.isPublic
                              ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                              : 'bg-slate-100 text-slate-600 ring-1 ring-slate-200'
                          }`}
                        >
                          {topic.isPublic ? (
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
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700 ring-1 ring-emerald-200">
                          <Globe className="h-3 w-3" />
                          공개
                        </span>
                      )}
                    </div>

                    <h3 className="mt-3 text-base font-bold text-slate-900">
                      {topic.title}
                    </h3>
                    <p className="mt-2 text-xs leading-relaxed text-slate-600">
                      {topic.description}
                    </p>

                    <div className="mt-4">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-slate-500">
                          진행률
                        </span>
                        <span className="font-bold text-slate-900">
                          {progressValue}%
                        </span>
                      </div>
                      <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-indigo-600 transition-all"
                          style={{ width: `${progressValue}%` }}
                        />
                      </div>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 font-medium text-slate-700">
                        <User className="h-3 w-3" />
                        담당: {topic.leadName || '미지정'}
                      </span>
                      <span className="text-[11px]">
                        연결 업무 {relatedTasksCount}건
                      </span>
                    </div>
                  </div>

                  {canEditLab && (
                    <div className="mt-4 flex items-center justify-end gap-1.5 border-t border-slate-100 pt-3">
                      <button
                        type="button"
                        onClick={() => onEditTopic(topic)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        <Pencil className="h-3 w-3" />
                        수정
                      </button>
                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => onDeleteTopic(topic)}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1 text-xs font-medium text-rose-700 hover:bg-rose-50"
                        >
                          <Trash2 className="h-3 w-3" />
                          삭제
                        </button>
                      )}
                    </div>
                  )}
                </article>
              )
            })}
          </div>
        )}
      </div>

      {/* 2. 연구원별 업무 섹션 */}
      <div className="space-y-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900 sm:text-lg">
                연구원별 실행 업무 보드
              </h2>
              <p className="mt-0.5 text-sm text-slate-500">
                담당자, 상태, 우선순위별로 연구실 세부 업무와 AI가 도출한 후속
                과제를 관리합니다.
              </p>
            </div>
            {canEditLab && (
              <button
                type="button"
                onClick={onAddTask}
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
              >
                <Plus className="h-4 w-4" />
                <span>새 연구 업무 추가</span>
              </button>
            )}
          </div>

          <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            <select
              value={assigneeFilter}
              onChange={(e) => setAssigneeFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-800 focus:outline-none"
            >
              {assignees.map((name) => (
                <option key={name} value={name}>
                  담당 연구원: {name}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-800 focus:outline-none"
            >
              <option value="전체">진행 상태: 전체</option>
              {TASK_STATUSES.map((s) => (
                <option key={s} value={s}>
                  상태: {s}
                </option>
              ))}
            </select>

            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-800 focus:outline-none"
            >
              <option value="전체">우선순위: 전체</option>
              {TASK_PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  우선순위: {p}
                </option>
              ))}
            </select>

            <select
              value={topicFilter}
              onChange={(e) => setTopicFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-800 focus:outline-none"
            >
              <option value="전체">연구 주제: 전체</option>
              {topics.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title}
                </option>
              ))}
            </select>
          </div>
        </div>

        {filteredTasks.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-10 text-center text-sm text-slate-500">
            조건에 해당하는 업무가 없습니다.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
            {filteredTasks.map((task) => {
              const linkedTopic = task.topicId
                ? topicMap.get(task.topicId)
                : null
              const linkedMeeting = task.meetingId
                ? meetingMap.get(task.meetingId)
                : null
              const canDelete =
                isAdmin || (canEditLab && task.createdBy === currentUserEmail)

              return (
                <article
                  key={task.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            PRIORITY_STYLES[task.priority] ||
                            'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {task.priority}
                        </span>
                        {task.source === 'ai' && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-violet-50 px-2 py-0.5 text-[11px] font-semibold text-violet-700">
                            <Sparkles className="h-3 w-3" />
                            AI 도출
                          </span>
                        )}
                        {task.source === 'ai-meeting' && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-violet-50 px-2 py-0.5 text-[11px] font-semibold text-violet-700">
                            <Sparkles className="h-3 w-3" />
                            미팅 메모 AI
                          </span>
                        )}
                      </div>

                      {canEditLab ? (
                        <button
                          type="button"
                          onClick={() => onToggleTaskPublic(task)}
                          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ${
                            task.isPublic
                              ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                              : 'bg-slate-100 text-slate-600 ring-1 ring-slate-200'
                          }`}
                        >
                          {task.isPublic ? (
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
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                          <Globe className="h-3 w-3" />
                          공개
                        </span>
                      )}
                    </div>

                    <h3
                      className={`mt-2.5 text-sm font-bold ${
                        task.status === '완료'
                          ? 'text-slate-400 line-through'
                          : 'text-slate-900'
                      }`}
                    >
                      {task.title}
                    </h3>
                    {task.description && (
                      <p className="mt-1.5 whitespace-pre-line text-xs leading-relaxed text-slate-600">
                        {task.description}
                      </p>
                    )}

                    <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                      <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 font-semibold text-slate-700">
                        <User className="h-3 w-3" />
                        {task.assigneeName || '미지정'}
                      </span>
                      {task.dueDate && (
                        <span className="inline-flex items-center gap-1">
                          <CalendarClock className="h-3 w-3" />
                          기한 {task.dueDate}
                        </span>
                      )}
                      {linkedTopic && (
                        <span className="rounded-md bg-indigo-50 px-2 py-0.5 font-medium text-indigo-700">
                          {linkedTopic.title}
                        </span>
                      )}
                      {linkedMeeting && (
                        <span className="rounded-md bg-emerald-50 px-2 py-0.5 font-medium text-emerald-700">
                          미팅: {linkedMeeting.meetingDate}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                    {canEditLab ? (
                      <select
                        value={task.status}
                        onChange={(e) =>
                          onChangeTaskStatus(task, e.target.value)
                        }
                        aria-label="업무 상태 변경"
                        className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-800 focus:outline-none"
                      >
                        {TASK_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
                        {task.status}
                      </span>
                    )}

                    {canEditLab && (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onEditTask(task)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          <Pencil className="h-3 w-3" />
                          수정
                        </button>
                        {canDelete && (
                          <button
                            type="button"
                            onClick={() => onDeleteTask(task)}
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2 py-1 text-xs font-medium text-rose-700 hover:bg-rose-50"
                          >
                            <Trash2 className="h-3 w-3" />
                            삭제
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </div>
    </section>
  )
}
