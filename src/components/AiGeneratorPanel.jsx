// 관리자 전용: gemini-3.5-flash-lite로 아이디어·초고를 생성하고, 편집한 결과를 아이디어함(idea_drafts)에 원클릭 저장하는 패널입니다.

import {
  AlertTriangle,
  BookMarked,
  KeyRound,
  Loader2,
  Save,
  Sparkles,
  Wand2,
  X,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import {
  ERROR_MESSAGES,
  GEMINI_MODEL,
  GENERATION_MODES,
  generateResearchDraft,
  getStoredApiKey,
  subscribeApiKeyChange,
} from '../services/geminiService'
import GeminiKeyModal from './GeminiKeyModal'

const MAX_REFERENCES = 3

export default function AiGeneratorPanel({ researchItems, onSaveDraft }) {
  const [hasKey, setHasKey] = useState(() => Boolean(getStoredApiKey()))
  useEffect(
    () => subscribeApiKeyChange(() => setHasKey(Boolean(getStoredApiKey()))),
    [],
  )
  const [keyModal, setKeyModal] = useState({ open: false, notice: '' })

  const [topic, setTopic] = useState('')
  const [mode, setMode] = useState(GENERATION_MODES[0].value)
  const [selectedRefIds, setSelectedRefIds] = useState([])
  const [isGenerating, setIsGenerating] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')

  const [draft, setDraft] = useState(null)
  const [draftRefIds, setDraftRefIds] = useState([])
  const [isSavingDraft, setIsSavingDraft] = useState(false)

  const toggleReference = (refId) => {
    setSelectedRefIds((prev) => {
      if (prev.includes(refId)) return prev.filter((id) => id !== refId)
      if (prev.length >= MAX_REFERENCES) return prev
      return [...prev, refId]
    })
  }

  const openKeyModal = (notice = '') => setKeyModal({ open: true, notice })

  const handleGenerate = async (event) => {
    event.preventDefault()
    if (isGenerating) return
    setErrorMessage('')

    const apiKey = getStoredApiKey()
    if (!apiKey) {
      setHasKey(false)
      setErrorMessage(ERROR_MESSAGES.missingKey)
      openKeyModal(ERROR_MESSAGES.missingKey)
      return
    }
    if (!topic.trim()) {
      setErrorMessage(ERROR_MESSAGES.missingTopic)
      return
    }

    const references = selectedRefIds
      .map((id) => researchItems.find((item) => item.id === id))
      .filter(Boolean)

    setIsGenerating(true)
    try {
      const result = await generateResearchDraft({
        apiKey,
        topic,
        mode,
        references: references.map((ref) => ({
          title: ref.title,
          summary: ref.summary,
        })),
      })
      setDraft({
        title: result.title,
        content: result.content,
        tagsText: result.tags.join(', '),
      })
      setDraftRefIds(references.map((ref) => ref.id))
    } catch (error) {
      setErrorMessage(error?.message || ERROR_MESSAGES.empty)
      if (error?.code === 'auth') setHasKey(Boolean(getStoredApiKey()))
    } finally {
      setIsGenerating(false)
    }
  }

  const handleSaveDraft = async () => {
    if (!draft || isSavingDraft) return
    const title = draft.title.trim()
    const content = draft.content.trim()
    if (!title || !content) {
      setErrorMessage('저장하려면 제목과 본문이 모두 있어야 합니다.')
      return
    }
    const tags = [
      ...new Set(
        draft.tagsText
          .split(',')
          .map((tag) => tag.replace(/^#/, '').trim())
          .filter(Boolean),
      ),
    ].slice(0, 10)

    setIsSavingDraft(true)
    setErrorMessage('')
    try {
      const saved = await onSaveDraft({
        title,
        content,
        status: '아이디어',
        leadName: '',
        targetVenue: '',
        topicId: '',
        tags,
        sourceRefIds: draftRefIds,
        isPublic: false,
      })
      if (saved) {
        setDraft(null)
        setDraftRefIds([])
      }
    } finally {
      setIsSavingDraft(false)
    }
  }

  return (
    <div className="rounded-2xl border border-violet-200 bg-gradient-to-br from-violet-50 to-white p-4 shadow-sm sm:p-5">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h3 className="inline-flex items-center gap-1.5 text-sm font-bold text-violet-900 sm:text-base">
            <Sparkles className="h-4 w-4" />
            AI로 아이디어·초고 만들기
            <span className="rounded-md bg-violet-100 px-1.5 py-0.5 text-[10px] font-semibold text-violet-700">
              관리자 전용
            </span>
          </h3>
          <p className="mt-0.5 text-xs text-slate-600">
            {GEMINI_MODEL} 모델이 초고를 만들고, 검토 후 아이디어함에 비공개로
            저장합니다.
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
            className={`h-2 w-2 rounded-full ${
              hasKey ? 'bg-emerald-500' : 'bg-slate-300'
            }`}
            aria-label={hasKey ? '키 저장됨' : '미설정'}
          />
        </button>
      </div>

      <form onSubmit={handleGenerate} className="mt-4 space-y-3">
        <label className="block text-xs font-medium text-slate-700">
          주제 또는 메모
          <textarea
            rows={2}
            maxLength={2000}
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="예: 대학원 연구 세미나 발표 주제 브레인스토밍"
            className="mt-1 w-full resize-y rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-violet-400 focus:outline-none"
          />
        </label>

        <div>
          <span className="text-xs font-medium text-slate-700">생성 유형</span>
          <div className="mt-1 flex flex-wrap gap-2">
            {GENERATION_MODES.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => setMode(option.value)}
                aria-pressed={mode === option.value}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  mode === option.value
                    ? 'bg-violet-700 text-white'
                    : 'bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50'
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        {researchItems.length > 0 && (
          <div>
            <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-700">
              <BookMarked className="h-3.5 w-3.5 text-indigo-500" />
              참고할 연구 자료 (선택, 최대 {MAX_REFERENCES}개 ·{' '}
              {selectedRefIds.length}개 선택됨)
            </span>
            <div className="mt-1 max-h-36 space-y-1 overflow-y-auto rounded-lg border border-slate-200 bg-white p-2">
              {researchItems.map((item) => {
                const checked = selectedRefIds.includes(item.id)
                const disabled =
                  !checked && selectedRefIds.length >= MAX_REFERENCES
                return (
                  <label
                    key={item.id}
                    className={`flex items-center gap-2 rounded px-1.5 py-1 text-xs ${
                      disabled
                        ? 'cursor-not-allowed text-slate-400'
                        : 'cursor-pointer text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={disabled}
                      onChange={() => toggleReference(item.id)}
                      className="h-3.5 w-3.5 accent-violet-700"
                    />
                    <span className="truncate">{item.title}</span>
                  </label>
                )
              })}
            </div>
          </div>
        )}

        {errorMessage && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-2.5 text-xs font-medium text-rose-700"
          >
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-end gap-3">
          {isGenerating && (
            <span className="text-xs font-medium text-violet-700">
              AI가 초고를 작성하고 있습니다...
            </span>
          )}
          <button
            type="submit"
            disabled={isGenerating}
            className="inline-flex items-center gap-1.5 rounded-xl bg-violet-700 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-violet-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isGenerating ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Wand2 className="h-4 w-4" />
            )}
            AI로 생성하기
          </button>
        </div>
      </form>

      {draft && (
        <div className="mt-5 space-y-3 rounded-xl border border-violet-200 bg-white p-4">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-bold text-slate-900">
              생성 결과 미리보기 (직접 수정할 수 있어요)
            </h4>
            <button
              type="button"
              onClick={() => setDraft(null)}
              aria-label="생성 결과 닫기"
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <label className="block text-xs font-medium text-slate-700">
            제목 제안
            <input
              type="text"
              maxLength={200}
              value={draft.title}
              onChange={(e) =>
                setDraft((prev) => ({ ...prev, title: e.target.value }))
              }
              className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold focus:border-violet-400 focus:bg-white focus:outline-none"
            />
          </label>
          <label className="block text-xs font-medium text-slate-700">
            본문
            <textarea
              rows={12}
              value={draft.content}
              onChange={(e) =>
                setDraft((prev) => ({ ...prev, content: e.target.value }))
              }
              className="mt-1 w-full resize-y rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm leading-relaxed focus:border-violet-400 focus:bg-white focus:outline-none"
            />
          </label>
          <label className="block text-xs font-medium text-slate-700">
            추천 태그 (쉼표로 구분)
            <input
              type="text"
              value={draft.tagsText}
              onChange={(e) =>
                setDraft((prev) => ({ ...prev, tagsText: e.target.value }))
              }
              className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-violet-400 focus:bg-white focus:outline-none"
            />
          </label>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-slate-500">
              비공개 초고로 저장되며
              {draftRefIds.length > 0
                ? ` 참고 자료 ${draftRefIds.length}개가 함께 연결됩니다.`
                : ' 연구원만 볼 수 있습니다.'}
            </p>
            <button
              type="button"
              onClick={handleSaveDraft}
              disabled={isSavingDraft}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSavingDraft ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              아이디어함에 저장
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
