// 연구 주제, 연구원 업무, 미팅 기록을 새로 작성하거나 수정할 때 사용하는 통합 입력 모달입니다.

import { Globe, Lock, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import {
  TASK_PRIORITIES,
  TASK_STATUSES,
  TOPIC_STATUSES,
} from '../data/sampleData'

const MODAL_TITLES = {
  topic: { create: '새 연구 주제 추가', edit: '연구 주제 수정' },
  task: { create: '새 연구 업무 추가', edit: '연구 업무 수정' },
  meeting: { create: '새 미팅 기록 추가', edit: '미팅 기록 수정' },
}

export default function LabModal({
  mode,
  initialItem,
  topics,
  meetings,
  isSaving,
  onClose,
  onSave,
}) {
  const isEditing = Boolean(initialItem)
  const titleLabel =
    MODAL_TITLES[mode]?.[isEditing ? 'edit' : 'create'] || '항목 편집'

  // 공통 및 주제 필드
  const [title, setTitle] = useState(() => initialItem?.title || '')
  const [description, setDescription] = useState(
    () => initialItem?.description || initialItem?.summary || '',
  )
  const [isPublic, setIsPublic] = useState(() =>
    initialItem ? Boolean(initialItem.isPublic) : false,
  )

  // 연구 주제 필드
  const [leadName, setLeadName] = useState(() => initialItem?.leadName || '')
  const [leadEmail, setLeadEmail] = useState(() => initialItem?.leadEmail || '')
  const [topicStatus, setTopicStatus] = useState(
    () => initialItem?.status || TOPIC_STATUSES[1],
  )
  const [progress, setProgress] = useState(() =>
    initialItem?.progress !== undefined ? Number(initialItem.progress) : 20,
  )
  const [tagsText, setTagsText] = useState(() =>
    (initialItem?.tags || []).join(', '),
  )

  // 업무 필드
  const [assigneeName, setAssigneeName] = useState(
    () => initialItem?.assigneeName || '',
  )
  const [taskStatus, setTaskStatus] = useState(
    () => initialItem?.status || TASK_STATUSES[0],
  )
  const [priority, setPriority] = useState(
    () => initialItem?.priority || TASK_PRIORITIES[1],
  )
  const [dueDate, setDueDate] = useState(() => initialItem?.dueDate || '')
  const [topicId, setTopicId] = useState(() => initialItem?.topicId || '')
  const [meetingId, setMeetingId] = useState(() => initialItem?.meetingId || '')

  // 미팅 필드
  const [meetingDate, setMeetingDate] = useState(
    () => initialItem?.meetingDate || new Date().toISOString().slice(0, 10),
  )
  const [participantsText, setParticipantsText] = useState(() =>
    (initialItem?.participants || []).join(', '),
  )
  const [decisions, setDecisions] = useState(
    () => initialItem?.decisions || '',
  )
  const [actionItemsText, setActionItemsText] = useState(
    () => initialItem?.actionItemsText || '',
  )

  const [errorMessage, setErrorMessage] = useState('')

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  const handleSubmit = (event) => {
    event.preventDefault()
    if (!title.trim()) {
      setErrorMessage('제목을 입력해 주세요.')
      return
    }

    if (mode === 'topic') {
      const parsedTags = Array.from(
        new Set(
          tagsText
            .split(',')
            .map((t) => t.trim().replace(/^#/, ''))
            .filter(Boolean),
        ),
      )
      onSave({
        title: title.trim(),
        description: description.trim(),
        leadName: leadName.trim(),
        leadEmail: leadEmail.trim(),
        status: topicStatus,
        progress: Math.min(100, Math.max(0, Number(progress) || 0)),
        tags: parsedTags,
        isPublic,
      })
      return
    }

    if (mode === 'task') {
      onSave({
        title: title.trim(),
        description: description.trim(),
        assigneeName: assigneeName.trim() || '미지정',
        assigneeEmail: initialItem?.assigneeEmail || '',
        topicId,
        meetingId,
        status: taskStatus,
        priority,
        dueDate: dueDate.trim(),
        source: initialItem?.source || 'manual',
        isPublic,
      })
      return
    }

    if (mode === 'meeting') {
      if (!description.trim()) {
        setErrorMessage('논의 요약을 입력해 주세요.')
        return
      }
      const parsedParticipants = Array.from(
        new Set(
          participantsText
            .split(',')
            .map((p) => p.trim())
            .filter(Boolean),
        ),
      )
      onSave({
        title: title.trim(),
        meetingDate: meetingDate.trim(),
        topicId,
        participants: parsedParticipants,
        summary: description.trim(),
        decisions: decisions.trim(),
        actionItemsText: actionItemsText.trim(),
        isPublic,
      })
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h2 className="text-base font-bold text-slate-900">{titleLabel}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          {errorMessage && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
              {errorMessage}
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              제목 *
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                mode === 'topic'
                  ? '예: 강의자료 기반 RAG AI 튜터 고도화'
                  : mode === 'task'
                    ? '예: 평가 데이터셋 50문항 라벨링'
                    : '예: 12월 3주차 정기 랩미팅'
              }
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-slate-500 focus:outline-none"
            />
          </div>

          {mode === 'topic' && (
            <>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    담당 연구원 이름
                  </label>
                  <input
                    type="text"
                    value={leadName}
                    onChange={(e) => setLeadName(e.target.value)}
                    placeholder="예: 이석사"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:border-slate-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    담당자 이메일 (선택)
                  </label>
                  <input
                    type="email"
                    value={leadEmail}
                    onChange={(e) => setLeadEmail(e.target.value)}
                    placeholder="researcher@example.com"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:border-slate-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    진행 단계
                  </label>
                  <select
                    value={topicStatus}
                    onChange={(e) => setTopicStatus(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:outline-none"
                  >
                    {TOPIC_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    진행률 ({progress}%)
                  </label>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    step="5"
                    value={progress}
                    onChange={(e) => setProgress(Number(e.target.value))}
                    className="mt-2 w-full accent-indigo-600"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  주제 설명
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:border-slate-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  태그 (쉼표 구분)
                </label>
                <input
                  type="text"
                  value={tagsText}
                  onChange={(e) => setTagsText(e.target.value)}
                  placeholder="RAG, AI교육"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:border-slate-500 focus:outline-none"
                />
              </div>
            </>
          )}

          {mode === 'task' && (
            <>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    담당 연구원
                  </label>
                  <input
                    type="text"
                    value={assigneeName}
                    onChange={(e) => setAssigneeName(e.target.value)}
                    placeholder="예: 김연구"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:border-slate-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    마감 예정일
                  </label>
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:border-slate-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    업무 상태
                  </label>
                  <select
                    value={taskStatus}
                    onChange={(e) => setTaskStatus(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:outline-none"
                  >
                    {TASK_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    우선순위
                  </label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:outline-none"
                  >
                    {TASK_PRIORITIES.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    연관 연구 주제
                  </label>
                  <select
                    value={topicId}
                    onChange={(e) => setTopicId(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:outline-none"
                  >
                    <option value="">선택 안 함</option>
                    {topics.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    관련 미팅 (선택)
                  </label>
                  <select
                    value={meetingId}
                    onChange={(e) => setMeetingId(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:outline-none"
                  >
                    <option value="">선택 안 함</option>
                    {meetings.map((m) => (
                      <option key={m.id} value={m.id}>
                        [{m.meetingDate}] {m.title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  세부 실행 내용
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:border-slate-500 focus:outline-none"
                />
              </div>
            </>
          )}

          {mode === 'meeting' && (
            <>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    미팅 날짜
                  </label>
                  <input
                    type="date"
                    value={meetingDate}
                    onChange={(e) => setMeetingDate(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:border-slate-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    연관 연구 주제
                  </label>
                  <select
                    value={topicId}
                    onChange={(e) => setTopicId(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:outline-none"
                  >
                    <option value="">전체 / 선택 안 함</option>
                    {topics.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  참석자 (쉼표로 구분)
                </label>
                <input
                  type="text"
                  value={participantsText}
                  onChange={(e) => setParticipantsText(e.target.value)}
                  placeholder="지도교수, 김연구, 이석사"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:border-slate-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  논의 요약 *
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="미팅에서 논의한 핵심 내용을 적어 주세요."
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:border-slate-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  결정 사항
                </label>
                <textarea
                  rows={2}
                  value={decisions}
                  onChange={(e) => setDecisions(e.target.value)}
                  placeholder="확정된 방향이나 의사결정 내용을 적어 주세요."
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:border-slate-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  후속 조치 메모
                </label>
                <textarea
                  rows={2}
                  value={actionItemsText}
                  onChange={(e) => setActionItemsText(e.target.value)}
                  placeholder="예: - 이석사: 다음 주까지 실험셋 50개 구축"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:border-slate-500 focus:outline-none"
                />
              </div>
            </>
          )}

          <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
            <div>
              <p className="text-xs font-semibold text-slate-800">공개 상태</p>
              <p className="text-xs text-slate-500">
                비공개로 두면 관리자 및 등록된 연구원만 볼 수 있습니다.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsPublic((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                isPublic
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-300 text-slate-800'
              }`}
            >
              {isPublic ? (
                <>
                  <Globe className="h-3.5 w-3.5" />
                  <span>공개</span>
                </>
              ) : (
                <>
                  <Lock className="h-3.5 w-3.5" />
                  <span>비공개</span>
                </>
              )}
            </button>
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-50"
            >
              취소
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="rounded-xl bg-slate-900 px-5 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
            >
              {isSaving ? '저장 중...' : isEditing ? '수정 저장' : '추가하기'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
