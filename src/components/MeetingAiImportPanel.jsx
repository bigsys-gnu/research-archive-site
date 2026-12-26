// 관리자 전용: 미팅 메모를 붙여넣으면 gemini-3.5-flash-lite가 미팅 기록과 후속 업무를 정리하고, 검토 후 한 번에 등록하는 패널입니다.

import {
  AlertTriangle,
  ClipboardPaste,
  KeyRound,
  ListChecks,
  Loader2,
  Save,
  Sparkles,
  Wand2,
  X,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { TASK_PRIORITIES } from '../data/sampleData'
import {
  ERROR_MESSAGES,
  extractMeetingTasks,
  GEMINI_MODEL,
  getStoredApiKey,
  subscribeApiKeyChange,
  todayString,
} from '../services/geminiService'
import GeminiKeyModal from './GeminiKeyModal'

const inputClass =
  'w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-sm focus:border-violet-400 focus:bg-white focus:outline-none'

export default function MeetingAiImportPanel({
  topics,
  members,
  existingTasks,
  onImport,
}) {
  const [hasKey, setHasKey] = useState(() => Boolean(getStoredApiKey()))
  useEffect(
    () => subscribeApiKeyChange(() => setHasKey(Boolean(getStoredApiKey()))),
    [],
  )
  const [keyModal, setKeyModal] = useState({ open: false, notice: '' })

  const [memo, setMemo] = useState('')
  const [meetingDate, setMeetingDate] = useState(() => todayString())
  const [isExtracting, setIsExtracting] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')

  // AI 결과(검토·수정용)
  const [meeting, setMeeting] = useState(null)
  const [saveMeeting, setSaveMeeting] = useState(true)
  const [topicId, setTopicId] = useState('')
  const [taskRows, setTaskRows] = useState([])

  // 담당자 자동완성 후보: 등록된 연구원 + 기존 업무의 담당자 이름
  const assigneeNames = useMemo(() => {
    const names = new Set()
    members.forEach((m) => m?.name && names.add(m.name))
    existingTasks.forEach(
      (t) =>
        t?.assigneeName &&
        t.assigneeName !== '미지정' &&
        names.add(t.assigneeName),
    )
    return [...names].sort((a, b) => a.localeCompare(b, 'ko'))
  }, [members, existingTasks])

  const emailByName = useMemo(() => {
    const map = new Map()
    existingTasks.forEach((t) => {
      if (t?.assigneeName && t?.assigneeEmail)
        map.set(t.assigneeName, t.assigneeEmail)
    })
    members.forEach((m) => m?.name && m?.email && map.set(m.name, m.email))
    return map
  }, [members, existingTasks])

  const selectedCount = taskRows.filter((row) => row.include).length

  const openKeyModal = (notice = '') => setKeyModal({ open: true, notice })

  const resetResult = () => {
    setMeeting(null)
    setTaskRows([])
    setTopicId('')
    setSaveMeeting(true)
  }

  const handleExtract = async (event) => {
    event.preventDefault()
    if (isExtracting) return
    setErrorMessage('')

    const apiKey = getStoredApiKey()
    if (!apiKey) {
      setHasKey(false)
      setErrorMessage(ERROR_MESSAGES.missingKey)
      openKeyModal(ERROR_MESSAGES.missingKey)
      return
    }
    if (!memo.trim()) {
      setErrorMessage('미팅 메모를 붙여넣어 주세요.')
      return
    }

    setIsExtracting(true)
    try {
      const result = await extractMeetingTasks({
        apiKey,
        memo,
        meetingDate,
        members: assigneeNames.map((name) => ({ name })),
        topics,
      })
      const matchedTopic = topics.find(
        (t) => t.title === result.relatedTopicTitle,
      )
      setMeeting({
        title: result.title,
        meetingDate: result.meetingDate,
        summary: result.summary,
        decisions: result.decisions,
        participantsText: result.participants.join(', '),
      })
      setTopicId(matchedTopic ? matchedTopic.id : '')
      setSaveMeeting(true)
      setTaskRows(
        result.tasks.map((task, index) => ({
          ...task,
          key: `${Date.now()}-${index}`,
          include: true,
        })),
      )
    } catch (error) {
      setErrorMessage(error?.message || ERROR_MESSAGES.empty)
    } finally {
      setIsExtracting(false)
    }
  }

  const updateRow = (key, field, value) => {
    setTaskRows((prev) =>
      prev.map((row) => (row.key === key ? { ...row, [field]: value } : row)),
    )
  }

  const handleSave = async () => {
    if (!meeting || isSaving) return
    setErrorMessage('')

    const chosen = taskRows.filter((row) => row.include)
    if (chosen.some((row) => !row.title.trim())) {
      setErrorMessage(
        '제목이 비어 있는 업무가 있습니다. 제목을 쓰거나 체크를 풀어 주세요.',
      )
      return
    }
    if (saveMeeting && !meeting.summary.trim()) {
      setErrorMessage('미팅 기록을 저장하려면 논의 요약을 입력해 주세요.')
      return
    }
    if (!saveMeeting && chosen.length === 0) {
      setErrorMessage(
        '등록할 업무를 1개 이상 선택하거나 미팅 기록 저장을 켜 주세요.',
      )
      return
    }

    const actionItemsText = chosen
      .map(
        (row) =>
          `- ${row.assigneeName.trim() || '미지정'}: ${row.title.trim()}`,
      )
      .join('\n')

    const meetingData = saveMeeting
      ? {
          title: meeting.title.trim() || `${meeting.meetingDate} 미팅`,
          meetingDate: meeting.meetingDate,
          topicId,
          participants: [
            ...new Set(
              meeting.participantsText
                .split(',')
                .map((p) => p.trim())
                .filter(Boolean),
            ),
          ],
          summary: meeting.summary.trim(),
          decisions: meeting.decisions.trim(),
          actionItemsText,
          isPublic: false,
        }
      : null

    const tasksData = chosen.map((row) => {
      const assigneeName = row.assigneeName.trim() || '미지정'
      return {
        title: row.title.trim(),
        description: row.description.trim(),
        assigneeName,
        assigneeEmail: emailByName.get(assigneeName) || '',
        topicId,
        meetingId: '',
        status: '할 일',
        priority: row.priority,
        dueDate: row.dueDate,
        source: 'ai-meeting',
        isPublic: false,
      }
    })

    setIsSaving(true)
    try {
      const ok = await onImport(meetingData, tasksData)
      if (ok) {
        resetResult()
        setMemo('')
      }
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div className="rounded-2xl border border-violet-200 bg-gradient-to-br from-violet-50 to-white p-4 shadow-sm sm:p-5">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h3 className="inline-flex items-center gap-1.5 text-sm font-bold text-violet-900 sm:text-base">
            <ClipboardPaste className="h-4 w-4" />
            미팅 메모로 업무 자동 등록
            <span className="rounded-md bg-violet-100 px-1.5 py-0.5 text-[10px] font-semibold text-violet-700">
              관리자 전용
            </span>
          </h3>
          <p className="mt-0.5 text-xs text-slate-600">
            회의록·메신저 대화·손메모를 그대로 붙여넣으면 {GEMINI_MODEL}이 미팅
            기록과 할 일을 정리합니다. 확인 후 한 번에 등록하세요.
          </p>
        </div>
        <button
          type="button"
          onClick={() => openKeyModal()}
          className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-lg border border-violet-200 bg-white px-3 py-1.5 text-xs font-semibold text-violet-700 transition hover:bg-violet-50"
        >
          <KeyRound className="h-3.5 w-3.5" />
          AI 설정(API 키)
          <span
            className={`h-2 w-2 rounded-full ${hasKey ? 'bg-emerald-500' : 'bg-slate-300'}`}
            aria-label={hasKey ? '키 저장됨' : '미설정'}
          />
        </button>
      </div>

      <form onSubmit={handleExtract} className="mt-4 space-y-3">
        <label className="block text-xs font-medium text-slate-700">
          미팅 메모
          <textarea
            rows={6}
            maxLength={15000}
            value={memo}
            onChange={(e) => setMemo(e.target.value)}
            placeholder={
              '예)\n12/18 랩미팅 (교수님, 이석사, 김연구)\n- 평가셋 50문항 다음 주 금요일까지 이석사가 마무리\n- 김연구: 루브릭 수정해서 월요일에 공유\n- 학회 투고는 1월 둘째 주로 결정'
            }
            className="mt-1 w-full resize-y rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm leading-relaxed focus:border-violet-400 focus:outline-none"
          />
        </label>

        <div className="flex flex-wrap items-end justify-between gap-3">
          <label className="block text-xs font-medium text-slate-700">
            미팅 날짜 (마감일 계산 기준)
            <input
              type="date"
              value={meetingDate}
              onChange={(e) => setMeetingDate(e.target.value)}
              className="mt-1 block rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm focus:border-violet-400 focus:outline-none"
            />
          </label>
          <div className="flex items-center gap-3">
            {isExtracting && (
              <span className="text-xs font-medium text-violet-700">
                AI가 미팅 메모를 정리하고 있습니다...
              </span>
            )}
            <button
              type="submit"
              disabled={isExtracting || isSaving}
              className="inline-flex items-center gap-1.5 rounded-xl bg-violet-700 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-violet-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isExtracting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Wand2 className="h-4 w-4" />
              )}
              AI로 업무 정리하기
            </button>
          </div>
        </div>
      </form>

      {errorMessage && (
        <div
          role="alert"
          className="mt-3 flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-2.5 text-xs font-medium text-rose-700"
        >
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {meeting && (
        <div className="mt-5 space-y-4 rounded-xl border border-violet-200 bg-white p-4">
          <div className="flex items-center justify-between">
            <h4 className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-900">
              <Sparkles className="h-4 w-4 text-violet-600" />
              AI 정리 결과 (등록 전에 자유롭게 고칠 수 있어요)
            </h4>
            <button
              type="button"
              onClick={resetResult}
              aria-label="정리 결과 닫기"
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <label className="block text-xs font-medium text-slate-700">
            연결할 연구 주제 (미팅과 업무에 함께 적용)
            <select
              value={topicId}
              onChange={(e) => setTopicId(e.target.value)}
              className={`mt-1 ${inputClass}`}
            >
              <option value="">연결 안 함</option>
              {topics.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title}
                </option>
              ))}
            </select>
          </label>

          <div className="space-y-2 rounded-lg border border-slate-200 p-3">
            <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-semibold text-slate-800">
              <input
                type="checkbox"
                checked={saveMeeting}
                onChange={(e) => setSaveMeeting(e.target.checked)}
                className="h-4 w-4 accent-violet-700"
              />
              미팅 기록도 함께 저장
            </label>
            {saveMeeting && (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <label className="block text-xs font-medium text-slate-700 sm:col-span-2">
                  미팅 제목
                  <input
                    type="text"
                    maxLength={200}
                    value={meeting.title}
                    onChange={(e) =>
                      setMeeting((p) => ({ ...p, title: e.target.value }))
                    }
                    className={`mt-1 ${inputClass}`}
                  />
                </label>
                <label className="block text-xs font-medium text-slate-700">
                  미팅 날짜
                  <input
                    type="date"
                    value={meeting.meetingDate}
                    onChange={(e) =>
                      setMeeting((p) => ({ ...p, meetingDate: e.target.value }))
                    }
                    className={`mt-1 ${inputClass}`}
                  />
                </label>
                <label className="block text-xs font-medium text-slate-700 sm:col-span-3">
                  참석자 (쉼표로 구분)
                  <input
                    type="text"
                    value={meeting.participantsText}
                    onChange={(e) =>
                      setMeeting((p) => ({
                        ...p,
                        participantsText: e.target.value,
                      }))
                    }
                    className={`mt-1 ${inputClass}`}
                  />
                </label>
                <label className="block text-xs font-medium text-slate-700 sm:col-span-3">
                  논의 요약
                  <textarea
                    rows={3}
                    value={meeting.summary}
                    onChange={(e) =>
                      setMeeting((p) => ({ ...p, summary: e.target.value }))
                    }
                    className={`mt-1 resize-y ${inputClass}`}
                  />
                </label>
                <label className="block text-xs font-medium text-slate-700 sm:col-span-3">
                  결정 사항
                  <textarea
                    rows={2}
                    value={meeting.decisions}
                    onChange={(e) =>
                      setMeeting((p) => ({ ...p, decisions: e.target.value }))
                    }
                    className={`mt-1 resize-y ${inputClass}`}
                  />
                </label>
              </div>
            )}
          </div>

          <div>
            <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-800">
              <ListChecks className="h-4 w-4 text-violet-600" />
              찾은 업무 {taskRows.length}개 · 등록할 업무 {selectedCount}개
            </p>
            {taskRows.length === 0 ? (
              <p className="mt-2 rounded-lg bg-slate-50 p-3 text-xs text-slate-600">
                메모에서 할 일을 찾지 못했습니다. 미팅 기록만 저장하거나, 메모에
                “누가 / 무엇을 / 언제까지”를 적어 다시 정리해 보세요.
              </p>
            ) : (
              <div className="mt-2 space-y-2">
                {taskRows.map((row) => (
                  <div
                    key={row.key}
                    className={`rounded-lg border p-3 transition ${
                      row.include
                        ? 'border-violet-200 bg-violet-50/40'
                        : 'border-slate-200 bg-slate-50 opacity-60'
                    }`}
                  >
                    <div className="flex items-start gap-2">
                      <input
                        type="checkbox"
                        checked={row.include}
                        onChange={(e) =>
                          updateRow(row.key, 'include', e.target.checked)
                        }
                        aria-label="이 업무 등록하기"
                        className="mt-2 h-4 w-4 shrink-0 accent-violet-700"
                      />
                      <div className="grid flex-1 grid-cols-1 gap-2 sm:grid-cols-4">
                        <input
                          type="text"
                          maxLength={200}
                          value={row.title}
                          onChange={(e) =>
                            updateRow(row.key, 'title', e.target.value)
                          }
                          aria-label="업무 제목"
                          className={`font-semibold sm:col-span-4 ${inputClass}`}
                        />
                        <label className="block text-xs font-medium text-slate-600 sm:col-span-2">
                          담당자
                          <input
                            type="text"
                            list="meeting-ai-assignees"
                            value={row.assigneeName}
                            onChange={(e) =>
                              updateRow(row.key, 'assigneeName', e.target.value)
                            }
                            className={`mt-0.5 ${inputClass}`}
                          />
                        </label>
                        <label className="block text-xs font-medium text-slate-600">
                          우선순위
                          <select
                            value={row.priority}
                            onChange={(e) =>
                              updateRow(row.key, 'priority', e.target.value)
                            }
                            className={`mt-0.5 ${inputClass}`}
                          >
                            {TASK_PRIORITIES.map((p) => (
                              <option key={p} value={p}>
                                {p}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label className="block text-xs font-medium text-slate-600">
                          마감일
                          <input
                            type="date"
                            value={row.dueDate}
                            onChange={(e) =>
                              updateRow(row.key, 'dueDate', e.target.value)
                            }
                            className={`mt-0.5 ${inputClass}`}
                          />
                        </label>
                        <textarea
                          rows={2}
                          value={row.description}
                          onChange={(e) =>
                            updateRow(row.key, 'description', e.target.value)
                          }
                          aria-label="업무 설명"
                          placeholder="업무 설명"
                          className={`resize-y text-xs sm:col-span-4 ${inputClass}`}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
            <datalist id="meeting-ai-assignees">
              {assigneeNames.map((name) => (
                <option key={name} value={name} />
              ))}
            </datalist>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
            <p className="text-xs text-slate-500">
              모두 비공개로 저장되며, 업무는 ‘할 일’ 상태로 업무 보드에
              추가됩니다.
            </p>
            <button
              type="button"
              onClick={handleSave}
              disabled={isSaving}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSaving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              {saveMeeting
                ? `미팅 기록 + 업무 ${selectedCount}개 등록`
                : `업무 ${selectedCount}개 등록`}
            </button>
          </div>
        </div>
      )}

      {keyModal.open && (
        <GeminiKeyModal
          notice={keyModal.notice}
          onClose={() => setKeyModal({ open: false, notice: '' })}
          onChange={(saved) => {
            setHasKey(saved)
            if (saved) setErrorMessage('')
          }}
        />
      )}
    </div>
  )
}
