// 연구 자료 목록을 검색·태그 필터링하고 연구실 권한(관리자·연구원)에 따라 조회·추가·수정·삭제·공개 전환하는 화면입니다.

import {
  AlertTriangle,
  ExternalLink,
  Globe,
  Lock,
  Pencil,
  Plus,
  Search,
  Tag,
  Trash2,
  X,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { formatDate, isSafeExternalUrl } from '../data/sampleData'

export default function ResearchTab({
  items,
  canEditLab,
  isAdmin,
  currentUserEmail,
  onAdd,
  onEdit,
  onDelete,
  onTogglePublic,
  onNotify,
}) {
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedTag, setSelectedTag] = useState('전체')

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
      const matchesTag =
        selectedTag === '전체' || (item.tags || []).includes(selectedTag)
      if (!matchesTag) return false
      if (!query) return true
      const inTitle = item.title.toLowerCase().includes(query)
      const inSummary = item.summary.toLowerCase().includes(query)
      const inTags = (item.tags || []).some((tag) =>
        tag.toLowerCase().includes(query),
      )
      return inTitle || inSummary || inTags
    })
  }, [items, searchQuery, selectedTag])

  const handleUnsafeUrlClick = (url) => {
    onNotify(
      `안전하지 않거나 형식이 잘못된 링크입니다("${url}"). http:// 또는 https://로 시작하는 주소로 수정해 주세요.`,
      'warning',
    )
  }

  return (
    <section className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900 sm:text-lg">
              수집한 연구 자료 아카이브
            </h2>
            <p className="mt-0.5 text-sm text-slate-500">
              {canEditLab
                ? '논문, 아티클, Google Drive 문서 링크와 핵심 요약을 연구실 구성원과 공유·관리합니다.'
                : '공개된 연구 자료와 참고 링크를 열람할 수 있습니다.'}
            </p>
          </div>
          {canEditLab && (
            <button
              type="button"
              onClick={onAdd}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800"
            >
              <Plus className="h-4 w-4" />
              <span>새 연구 자료 추가</span>
            </button>
          )}
        </div>

        <div className="mt-4 flex flex-col gap-3">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="제목, 요약 내용, 태그로 검색하세요..."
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

      <div className="flex items-center justify-between text-xs font-medium text-slate-500">
        <span>
          전체 {items.length}건 중{' '}
          <strong className="text-slate-800">{filteredItems.length}건</strong>{' '}
          표시
        </span>
        {(searchQuery || selectedTag !== '전체') && (
          <button
            type="button"
            onClick={() => {
              setSearchQuery('')
              setSelectedTag('전체')
            }}
            className="text-slate-700 underline underline-offset-2 hover:text-slate-900"
          >
            검색·필터 초기화
          </button>
        )}
      </div>

      {filteredItems.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
          <p className="text-sm font-medium text-slate-700">
            표시할 연구 자료가 없습니다.
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {canEditLab
              ? '검색어나 태그 필터를 바꾸거나 새로운 연구 자료를 추가해 보세요.'
              : '공개된 연구 자료가 아직 없거나 검색 조건과 일치하는 항목이 없습니다.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filteredItems.map((item) => {
            const hasUrl = Boolean(item.externalUrl && item.externalUrl.trim())
            const safeUrl = isSafeExternalUrl(item.externalUrl)
            const canDelete =
              isAdmin ||
              (canEditLab && item.createdBy === currentUserEmail)

            return (
              <article
                key={item.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-slate-300 hover:shadow-md"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="text-base font-bold leading-snug text-slate-900">
                      {item.title}
                    </h3>

                    {canEditLab ? (
                      <button
                        type="button"
                        onClick={() => onTogglePublic(item)}
                        title="클릭하여 공개/비공개 상태를 전환합니다"
                        className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium transition ${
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
                        className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${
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

                  <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-600">
                    {item.summary}
                  </p>

                  {item.tags && item.tags.length > 0 && (
                    <div className="mt-4 flex flex-wrap gap-1.5">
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

                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3.5">
                  <div className="flex flex-wrap items-center gap-3">
                    {!hasUrl ? (
                      <span className="text-xs text-slate-400">
                        연결된 외부 링크 없음
                      </span>
                    ) : safeUrl ? (
                      <a
                        href={item.externalUrl.trim()}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-50 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        <span>원문·자료 열기</span>
                      </a>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleUnsafeUrlClick(item.externalUrl)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-amber-50 px-2.5 py-1.5 text-xs font-semibold text-amber-800 ring-1 ring-amber-200 transition hover:bg-amber-100"
                      >
                        <AlertTriangle className="h-3.5 w-3.5" />
                        <span>링크 형식 확인 필요</span>
                      </button>
                    )}

                    {item.updatedAt && (
                      <span className="text-xs text-slate-400">
                        수정 {formatDate(item.updatedAt)}
                      </span>
                    )}
                  </div>

                  {canEditLab && (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onEdit(item)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        <span>수정</span>
                      </button>
                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => onDelete(item)}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1.5 text-xs font-medium text-rose-700 transition hover:bg-rose-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>삭제</span>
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
    </section>
  )
}
