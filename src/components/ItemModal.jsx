// 연구 자료 또는 논문·콘텐츠 초고를 새로 추가하거나 수정할 때 사용하는 입력 모달입니다.

import { Globe, Lock, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { IDEA_STATUSES, isSafeExternalUrl } from '../data/sampleData'

export default function ItemModal({
  mode,
  initialItem,
  researchItems,
  topics,
  isSaving,
  onClose,
  onSave,
}) {
  const isResearch = mode === 'research'
  const isEditing = Boolean(initialItem)

  const [title, setTitle] = useState(() => initialItem?.title || '')
  const [bodyText, setBodyText] = useState(() =>
    isResearch ? initialItem?.summary || '' : initialItem?.content || '',
  )
  const [tagsText, setTagsText] = useState(() =>
    (initialItem?.tags || []).join(', '),
  )
  const [externalUrl, setExternalUrl] = useState(
    () => initialItem?.externalUrl || '',
  )
  const [status, setStatus] = useState(
    () => initialItem?.status || IDEA_STATUSES[0],
  )
  const [leadName, setLeadName] = useState(() => initialItem?.leadName || '')
  const [targetVenue, setTargetVenue] = useState(
    () => initialItem?.targetVenue || '',
  )
  const [topicId, setTopicId] = useState(() => initialItem?.topicId || '')
  const [sourceRefIds, setSourceRefIds] = useState(
    () => initialItem?.sourceRefIds || [],
  )
  const [isPublic, setIsPublic] = useState(() =>
    initialItem ? Boolean(initialItem.isPublic) : true,
  )
  const [errorMessage, setErrorMessage] = useState('')

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  const toggleSourceRef = (refId) => {
    setSourceRefIds((prev) =>
      prev.includes(refId)
        ? prev.filter((id) => id !== refId)
        : [...prev, refId],
    )
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    const cleanTitle = title.trim()
    const cleanBody = bodyText.trim()

    if (!cleanTitle) {
      setErrorMessage('제목을 입력해 주세요.')
      return
    }
    if (!cleanBody) {
      setErrorMessage(
        isResearch ? '요약 내용을 입력해 주세요.' : '본문 내용을 입력해 주세요.',
      )
      return
    }

    const cleanUrl = externalUrl.trim()
    if (isResearch && cleanUrl && !isSafeExternalUrl(cleanUrl)) {
      setErrorMessage(
        '외부 링크는 반드시 http:// 또는 https://로 시작하는 올바른 주소여야 합니다.',
      )
      return
    }

    const parsedTags = Array.from(
      new Set(
        tagsText
          .split(',')
          .map((tag) => tag.trim().replace(/^#/, ''))
          .filter(Boolean),
      ),
    )

    if (isResearch) {
      onSave({
        title: cleanTitle,
        summary: cleanBody,
        tags: parsedTags,
        externalUrl: cleanUrl,
        isPublic,
      })
    } else {
      onSave({
        title: cleanTitle,
        content: cleanBody,
        status,
        leadName: leadName.trim(),
        targetVenue: targetVenue.trim(),
        topicId,
        tags: parsedTags,
        sourceRefIds,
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
          <h2 className="text-base font-bold text-slate-900">
            {isResearch
              ? isEditing
                ? '연구 자료 수정'
                : '새 연구 자료 추가'
              : isEditing
                ? '논문 · 초고 수정'
                : '새 논문 · 초고 추가'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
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
              {isResearch ? '자료 제목' : '논문 / 콘텐츠 제목'} *
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                isResearch
                  ? '예: Attention Is All You Need 논문 정리'
                  : '예: 학과 강의자료 기반 RAG AI 조교 설계 논문'
              }
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-500 focus:outline-none"
            />
          </div>

          {!isResearch && (
            <>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  작성 진행 단계
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {IDEA_STATUSES.map((option) => (
                    <button
                      key={option}
                      type="button"
                      onClick={() => setStatus(option)}
                      className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                        status === option
                          ? 'border-slate-900 bg-slate-900 text-white'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {option}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    주저자 / 담당 연구원
                  </label>
                  <input
                    type="text"
                    value={leadName}
                    onChange={(e) => setLeadName(e.target.value)}
                    placeholder="예: 이석사"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    목표 학회 / 저널 / 발행처
                  </label>
                  <input
                    type="text"
                    value={targetVenue}
                    onChange={(e) => setTargetVenue(e.target.value)}
                    placeholder="예: KCC 2027, 연구실 블로그"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-500 focus:outline-none"
                  />
                </div>
              </div>

              {topics && topics.length > 0 && (
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    연결된 연구 주제 (선택)
                  </label>
                  <select
                    value={topicId}
                    onChange={(e) => setTopicId(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-slate-500 focus:outline-none"
                  >
                    <option value="">연결 안 함</option>
                    {topics.map((topic) => (
                      <option key={topic.id} value={topic.id}>
                        {topic.title}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              {isResearch
                ? '핵심 요약 *'
                : '초고 및 메모 (줄바꿈 및 # 제목, - 목록 지원) *'}
            </label>
            <textarea
              rows={isResearch ? 4 : 5}
              value={bodyText}
              onChange={(e) => setBodyText(e.target.value)}
              placeholder={
                isResearch
                  ? '이 자료의 핵심 내용과 내 연구에 적용할 점을 간단히 적어 주세요.'
                  : '논문의 핵심 가설, 실험 계획, 초안 문단을 자유롭게 적어 주세요.'
              }
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-slate-500 focus:outline-none"
            />
          </div>

          {isResearch && (
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                외부 링크 (논문, Google Drive, 웹페이지 등)
              </label>
              <input
                type="text"
                value={externalUrl}
                onChange={(e) => setExternalUrl(e.target.value)}
                placeholder="https://arxiv.org/..."
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-500 focus:outline-none"
              />
              <p className="mt-1 text-xs text-slate-400">
                안전한 연결을 위해 http:// 또는 https://로 시작하는 주소만 열립니다.
              </p>
            </div>
          )}

          {!isResearch && researchItems.length > 0 && (
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                참고할 연구 자료 연결 (선택)
              </label>
              <div className="max-h-28 space-y-1.5 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50 p-2.5">
                {researchItems.map((resItem) => {
                  const checked = sourceRefIds.includes(resItem.id)
                  return (
                    <label
                      key={resItem.id}
                      className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1 text-xs text-slate-700 hover:bg-white"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleSourceRef(resItem.id)}
                        className="h-3.5 w-3.5 rounded border-slate-300 text-slate-900"
                      />
                      <span className="line-clamp-1">{resItem.title}</span>
                    </label>
                  )
                })}
              </div>
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              태그 (쉼표로 구분)
            </label>
            <input
              type="text"
              value={tagsText}
              onChange={(e) => setTagsText(e.target.value)}
              placeholder="예: AI교육, RAG, 학술논문"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-500 focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
            <div>
              <p className="text-xs font-semibold text-slate-800">공개 상태</p>
              <p className="text-xs text-slate-500">
                공개로 설정하면 로그인하지 않은 방문자도 열람할 수 있습니다.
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
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
            >
              취소
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="rounded-xl bg-slate-900 px-5 py-2 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-50"
            >
              {isSaving ? '저장 중...' : isEditing ? '수정 저장' : '추가하기'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
