// 전체 화면의 탭 상태, 로컬 저장소 연동, 추가·수정·삭제 흐름을 총괄하는 메인 앱 컴포넌트입니다.

import { AlertCircle, CheckCircle2, RotateCcw, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import Header from './components/Header'
import IdeasTab from './components/IdeasTab'
import ItemModal from './components/ItemModal'
import ResearchTab from './components/ResearchTab'
import {
  IDEAS_STORAGE_KEY,
  INITIAL_IDEA_DRAFTS,
  INITIAL_RESEARCH_ITEMS,
  loadStoredList,
  RESEARCH_STORAGE_KEY,
  saveStoredList,
} from './data/sampleData'

export default function App() {
  const [activeTab, setActiveTab] = useState('research')
  const [researchItems, setResearchItems] = useState(() =>
    loadStoredList(RESEARCH_STORAGE_KEY, INITIAL_RESEARCH_ITEMS),
  )
  const [ideaDrafts, setIdeaDrafts] = useState(() =>
    loadStoredList(IDEAS_STORAGE_KEY, INITIAL_IDEA_DRAFTS),
  )

  const [modalState, setModalState] = useState({
    isOpen: false,
    mode: 'research',
    item: null,
  })
  const [notice, setNotice] = useState(null)

  useEffect(() => {
    saveStoredList(RESEARCH_STORAGE_KEY, researchItems)
  }, [researchItems])

  useEffect(() => {
    saveStoredList(IDEAS_STORAGE_KEY, ideaDrafts)
  }, [ideaDrafts])

  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => setNotice(null), 4000)
    return () => window.clearTimeout(timer)
  }, [notice])

  const showNotice = (message, type = 'success') => {
    setNotice({ message, type })
  }

  const openAddModal = (mode) => {
    setModalState({ isOpen: true, mode, item: null })
  }

  const openEditModal = (mode, item) => {
    setModalState({ isOpen: true, mode, item })
  }

  const closeModal = () => {
    setModalState((prev) => ({ ...prev, isOpen: false, item: null }))
  }

  const handleSaveItem = (formData) => {
    const now = new Date().toISOString()
    const isResearch = modalState.mode === 'research'
    const editingItem = modalState.item

    if (isResearch) {
      if (editingItem) {
        setResearchItems((prev) =>
          prev.map((item) =>
            item.id === editingItem.id
              ? { ...item, ...formData, updatedAt: now }
              : item,
          ),
        )
        showNotice('연구 자료를 수정했습니다.')
      } else {
        const newItem = {
          id: `res-${Date.now()}`,
          ...formData,
          createdAt: now,
          updatedAt: now,
        }
        setResearchItems((prev) => [newItem, ...prev])
        showNotice('새 연구 자료를 추가했습니다.')
      }
    } else if (editingItem) {
      setIdeaDrafts((prev) =>
        prev.map((item) =>
          item.id === editingItem.id
            ? { ...item, ...formData, updatedAt: now }
            : item,
        ),
      )
      showNotice('콘텐츠 아이디어/초고를 수정했습니다.')
    } else {
      const newDraft = {
        id: `idea-${Date.now()}`,
        ...formData,
        createdAt: now,
        updatedAt: now,
      }
      setIdeaDrafts((prev) => [newDraft, ...prev])
      showNotice('새 콘텐츠 아이디어/초고를 추가했습니다.')
    }

    closeModal()
  }

  const handleDeleteResearch = (targetItem) => {
    const confirmed = window.confirm(
      `"${targetItem.title}" 연구 자료를 삭제할까요?`,
    )
    if (!confirmed) return

    setResearchItems((prev) => prev.filter((item) => item.id !== targetItem.id))
    setIdeaDrafts((prev) =>
      prev.map((draft) => ({
        ...draft,
        sourceRefIds: (draft.sourceRefIds || []).filter(
          (id) => id !== targetItem.id,
        ),
      })),
    )
    showNotice('연구 자료를 삭제했습니다.')
  }

  const handleDeleteIdea = (targetItem) => {
    const confirmed = window.confirm(
      `"${targetItem.title}" 초고/아이디어를 삭제할까요?`,
    )
    if (!confirmed) return

    setIdeaDrafts((prev) => prev.filter((item) => item.id !== targetItem.id))
    showNotice('아이디어/초고를 삭제했습니다.')
  }

  const handleResetSampleData = () => {
    const confirmed = window.confirm(
      '현재 저장된 내용을 초기 샘플 데이터(연구 자료 4건, 아이디어 4건)로 되돌릴까요?',
    )
    if (!confirmed) return

    setResearchItems(INITIAL_RESEARCH_ITEMS)
    setIdeaDrafts(INITIAL_IDEA_DRAFTS)
    showNotice('초기 샘플 데이터로 복원했습니다.')
  }

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <Header
        activeTab={activeTab}
        onChangeTab={setActiveTab}
        researchCount={researchItems.length}
        ideasCount={ideaDrafts.length}
      />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
        {notice && (
          <div
            className={`mb-5 flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm font-medium shadow-xs ${
              notice.type === 'warning'
                ? 'border-amber-200 bg-amber-50 text-amber-900'
                : 'border-emerald-200 bg-emerald-50 text-emerald-900'
            }`}
          >
            <div className="flex items-center gap-2">
              {notice.type === 'warning' ? (
                <AlertCircle className="h-4 w-4 shrink-0 text-amber-600" />
              ) : (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
              )}
              <span>{notice.message}</span>
            </div>
            <button
              type="button"
              onClick={() => setNotice(null)}
              aria-label="알림 닫기"
              className="rounded p-0.5 opacity-70 hover:opacity-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {activeTab === 'research' ? (
          <ResearchTab
            items={researchItems}
            onAdd={() => openAddModal('research')}
            onEdit={(item) => openEditModal('research', item)}
            onDelete={handleDeleteResearch}
            onNotify={showNotice}
          />
        ) : (
          <IdeasTab
            items={ideaDrafts}
            researchItems={researchItems}
            onAdd={() => openAddModal('ideas')}
            onEdit={(item) => openEditModal('ideas', item)}
            onDelete={handleDeleteIdea}
          />
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-4 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>
            1~2교시 완성본 (브라우저 localStorage 저장) · 3교시 Firebase 연결 ·
            4교시 Gemini AI 초고 생성 예정
          </p>
          <button
            type="button"
            onClick={handleResetSampleData}
            className="inline-flex w-fit items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>샘플 데이터로 초기화</span>
          </button>
        </div>
      </footer>

      {modalState.isOpen && (
        <ItemModal
          key={`${modalState.mode}-${modalState.item?.id || 'new'}`}
          mode={modalState.mode}
          initialItem={modalState.item}
          researchItems={researchItems}
          onClose={closeModal}
          onSave={handleSaveItem}
        />
      )}
    </div>
  )
}
