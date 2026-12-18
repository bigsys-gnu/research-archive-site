// 콘텐츠 초고와 아이디어를 상태별·태그별로 조회하고 관리자 권한에 따라 편집하며 4교시 Gemini 연동 자리를 안내하는 화면입니다.

import {
  BookMarked,
  Eye,
  Globe,
  Lock,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Tag,
  Trash2,
  X,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { formatDate, IDEA_STATUSES } from '../data/sampleData'

const STATUS_BADGE_STYLES = {
  아이디어: 'bg-amber-50 text-amber-800 ring-1 ring-amber-200',
  '초고 작성 중': 'bg-sky-50 text-sky-800 ring-1 ring-sky-200',
  '발행 준비': 'bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200',
}

/**
 * 간단한 마크다운(제목, 글머리 기호)을 안전한 React 요소로 미리보기 렌더링합니다.
 */
function MarkdownPreview({ text }) {
  const lines = (text || '').split('\n')

  return (
    <div className="space-y-1.5 text-sm leading-relaxed text-slate-700">
      {lines.map((line, index) => {
        const trimmed = line.trim()
        if (!trimmed) {
          return <div key={index} className="h-2" />
        }
        if (trimmed.startsWith('### ')) {
          return (
            <h4 key={index} className="pt-1 text-sm font-bold text-slate-900">
              {trimmed.slice(4)}
            </h4>
          )
        }
        if (trimmed.startsWith('## ') || trimmed.startsWith('# ')) {
          const content = trimmed.replace(/^#+\s*/, '')
          return (
            <h4 key={index} className="pt-1 text-sm font-bold text-slate-900">
              {content}
            </h4>
          )
        }
        if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
          return (
            <div key={index} className="flex items-start gap-2 pl-1">
              <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-400" />
              <span>{trimmed.slice(2)}</span>
            </div>
          )
        }
        return <p key={index}>{line}</p>
      })}
    </div>
  )
}

export default function IdeasTab({
  items,
  researchItems,
  isAdmin,
  onAdd,
  onEdit,
  onDelete,
  onTogglePublic,
}) {
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedStatus, setSelectedStatus] = useState('전체')
  const [selectedTag, setSelectedTag] = useState('전체')
  const [previewMode, setPreviewMode] = useState(true)

  const researchMap = useMemo(() => {
    const map = new Map()
    researchItems.forEach((res) => map.set(res.id, res))
    return map
  }, [researchItems])

  const allTags = useMemo(() => {
    const tagSet = new Set()
    items.forEach((item) => {
      ;(item.tags || []).forEach((tag) => tagSet.add(tag))
    })
    return ['전체', ...Array.from(tagSet).sort((a, b) => a.localeCompare(b, 'ko'))]
  }, [items])

  const filteredItems = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()
    return items.filter((item) => {
      const matchesStatus =
        selectedStatus === '전체' || item.status === selectedStatus
      if (!matchesStatus) return false
      const matchesTag =
        selectedTag === '전체' || (item.tags || []).includes(selectedTag)
      if (!matchesTag) return false
      if (!query) return true
      const inTitle = item.title.toLowerCase().includes(query)
      const inContent = item.content.toLowerCase().includes(query)
      const inTags = (item.tags || []).some((tag) =>
        tag.toLowerCase().includes(query),
      )
      return inTitle || inContent || inTags
    })
  }, [items, searchQuery, selectedStatus, selectedTag])

  return (
    <section className="space-y-6">
      {/* 상단 액션, Gemini 예정 배지, 검색 및 상태·태그 필터 */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900 sm:text-lg">
              콘텐츠 초고 &amp; 아이디어 보드
            </h2>
            <p className="mt-0.5 text-sm text-slate-500">
              {isAdmin
                ? '연구 자료를 바탕으로 글감과 초안을 작성하고 진행 상태를 관리합니다.'
                : '공개 상태로 전환된 콘텐츠 아이디어와 초안을 열람할 수 있습니다.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled
              title="4교시에 Gemini API를 연결해 참고 자료 기반 초고 자동 생성을 활성화할 예정입니다."
              className="inline-flex cursor-not-allowed items-center gap-1.5 rounded-xl border border-dashed border-violet-300 bg-violet-50/70 px-3.5 py-2.5 text-xs font-semibold text-violet-700 opacity-85"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>AI 초고 생성 · 4교시에 Gemini 연결 예정</span>
            </button>

            {isAdmin && (
              <button
                type="button"
                onClick={onAdd}
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800"
              >
                <Plus className="h-4 w-4" />
                <span>새 아이디어/초고 추가</span>
              </button>
            )}
          </div>
        </div>

        <div className="mt-4 flex flex-col gap-3">
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="주제, 본문 내용, 태그로 검색하세요..."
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

            <button
              type="button"
              onClick={() => setPreviewMode((prev) => !prev)}
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
            >
              <Eye className="h-3.5 w-3.5" />
              <span>
                {previewMode ? '구조화 미리보기 켜짐' : '원문 줄바꿈 보기'}
              </span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-slate-500">상태:</span>
            {['전체', ...IDEA_STATUSES].map((status) => {
              const active = selectedStatus === status
              return (
                <button
                  key={status}
                  type="button"
                  onClick={() => setSelectedStatus(status)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                    active
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {status}
                </button>
              )
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
              <Tag className="h-3.5 w-3.5" />
              태그 필터:
            </span>
            {allTags.map((tag) => {
              const active = selectedTag === tag
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setSelectedTag(tag)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                    active
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {tag === '전체' ? '전체' : `#${tag}`}
                </button>
              )
            })}
          </div>
        </div>
      </div>

      {/* 결과 개수 표시 */}
      <div className="flex items-center justify-between text-xs font-medium text-slate-500">
        <span>
          전체 {items.length}건 중{' '}
          <strong className="text-slate-800">{filteredItems.length}건</strong>{' '}
          표시
        </span>
        {(searchQuery || selectedStatus !== '전체' || selectedTag !== '전체') && (
          <button
            type="button"
            onClick={() => {
              setSearchQuery('')
              setSelectedStatus('전체')
              setSelectedTag('전체')
            }}
            className="text-slate-700 underline underline-offset-2 hover:text-slate-900"
          >
            검색·필터 초기화
          </button>
        )}
      </div>

      {/* 아이디어/초고 카드 목록 */}
      {filteredItems.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
          <p className="text-sm font-medium text-slate-700">
            표시할 초고나 아이디어가 없습니다.
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {isAdmin
              ? '필터를 초기화하거나 새로운 글감을 추가해 보세요.'
              : '공개된 콘텐츠 아이디어가 아직 없거나 검색 조건과 일치하는 항목이 없습니다.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {filteredItems.map((item) => {
            const linkedRefs = (item.sourceRefIds || [])
              .map((refId) => researchMap.get(refId))
              .filter(Boolean)

            return (
              <article
                key={item.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-slate-300 hover:shadow-md"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        STATUS_BADGE_STYLES[item.status] ||
                        'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {item.status}
                    </span>

                    {isAdmin ? (
                      <button
                        type="button"
                        onClick={() => onTogglePublic(item)}
                        title="클릭하여 공개/비공개 상태를 전환합니다"
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium transition ${
                          item.isPublic
                            ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200 hover:bg-emerald-100'
                            : 'bg-slate-100 text-slate-600 ring-1 ring-slate-200 hover:bg-slate-200'
                        }`}
                      >
                        {item.isPublic ? (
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
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                          item.isPublic
                            ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                            : 'bg-slate-100 text-slate-600 ring-1 ring-slate-200'
                        }`}
                      >
                        {item.isPublic ? (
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
                      </span>
                    )}
                  </div>

                  <h3 className="mt-3 text-base font-bold leading-snug text-slate-900">
                    {item.title}
                  </h3>

                  <div className="mt-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
                    {previewMode ? (
                      <MarkdownPreview text={item.content} />
                    ) : (
                      <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700">
                        {item.content}
                      </p>
                    )}
                  </div>

                  {linkedRefs.length > 0 && (
                    <div className="mt-3 flex flex-wrap items-center gap-1.5">
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
                        <BookMarked className="h-3.5 w-3.5 text-indigo-500" />
                        참고 자료:
                      </span>
                      {linkedRefs.map((refItem) => (
                        <span
                          key={refItem.id}
                          className="rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-700"
                        >
                          {refItem.title}
                        </span>
                      ))}
                    </div>
                  )}

                  {item.tags && item.tags.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {item.tags.map((tag) => (
                        <button
                          key={tag}
                          type="button"
                          onClick={() => setSelectedTag(tag)}
                          className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700 transition hover:bg-slate-200"
                        >
                          #{tag}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="mt-5 flex items-center justify-between gap-3 border-t border-slate-100 pt-3.5">
                  <span className="text-xs text-slate-400">
                    {item.updatedAt ? `수정 ${formatDate(item.updatedAt)}` : ''}
                  </span>

                  {isAdmin && (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onEdit(item)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        <span>수정</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(item)}
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1.5 text-xs font-medium text-rose-700 transition hover:bg-rose-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>삭제</span>
                      </button>
                    </div>
                  )}
                </div>
              </article>
            )
          })}
        </div>
      )}
    </section>
  )
}
