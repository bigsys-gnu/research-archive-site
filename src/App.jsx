// 전체 화면의 Firebase 로그인 상태, Firestore 데이터 조회·수정, 그리고 권한별 UI 표시를 총괄하는 메인 앱 컴포넌트입니다.

import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth'
import {
  AlertCircle,
  CheckCircle2,
  Database,
  Loader2,
  X,
} from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import Header from './components/Header'
import IdeasTab from './components/IdeasTab'
import ItemModal from './components/ItemModal'
import ResearchTab from './components/ResearchTab'
import { auth, googleProvider, isAdminUser } from './firebase'
import {
  createCollectionItem,
  deleteCollectionItem,
  deleteResearchItemWithRefs,
  fetchIdeaDrafts,
  fetchResearchItems,
  getFirebaseErrorMessage,
  IDEAS_COLLECTION,
  importSampleDataToFirestore,
  RESEARCH_COLLECTION,
  updateCollectionItem,
} from './services/firestoreService'

export default function App() {
  const [activeTab, setActiveTab] = useState('research')
  const [user, setUser] = useState(null)
  const [authLoading, setAuthLoading] = useState(true)

  const [researchItems, setResearchItems] = useState([])
  const [ideaDrafts, setIdeaDrafts] = useState([])
  const [dataLoading, setDataLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [isImporting, setIsImporting] = useState(false)

  const [modalState, setModalState] = useState({
    isOpen: false,
    mode: 'research',
    item: null,
  })
  const [notice, setNotice] = useState(null)

  const isAdmin = isAdminUser(user)

  const showNotice = useCallback((message, type = 'success') => {
    setNotice({ message, type })
  }, [])

  const loadAllData = useCallback(
    async (adminMode) => {
      setDataLoading(true)
      try {
        const [researchList, ideasList] = await Promise.all([
          fetchResearchItems(adminMode),
          fetchIdeaDrafts(adminMode),
        ])
        setResearchItems(researchList)
        setIdeaDrafts(ideasList)
      } catch (error) {
        showNotice(getFirebaseErrorMessage(error), 'warning')
      } finally {
        setDataLoading(false)
      }
    },
    [showNotice],
  )

  useEffect(() => {
    let mounted = true
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      if (!mounted) return
      setUser(nextUser)
      setAuthLoading(false)
      loadAllData(isAdminUser(nextUser))
    })
    return () => {
      mounted = false
      unsubscribe()
    }
  }, [loadAllData])

  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => setNotice(null), 5000)
    return () => window.clearTimeout(timer)
  }, [notice])

  const handleLogin = async () => {
    try {
      const result = await signInWithPopup(auth, googleProvider)
      if (isAdminUser(result.user)) {
        showNotice('관리자 계정으로 로그인했습니다.')
      } else {
        showNotice(
          '방문자 계정으로 로그인했습니다. 공개 자료만 읽기 전용으로 볼 수 있습니다.',
          'warning',
        )
      }
    } catch (error) {
      showNotice(getFirebaseErrorMessage(error), 'warning')
    }
  }

  const handleLogout = async () => {
    try {
      await signOut(auth)
      setModalState({ isOpen: false, mode: 'research', item: null })
      showNotice('로그아웃되었습니다. 공개 자료 열람 모드로 전환합니다.')
    } catch (error) {
      showNotice(getFirebaseErrorMessage(error), 'warning')
    }
  }

  const openAddModal = (mode) => {
    if (!isAdmin) return
    setModalState({ isOpen: true, mode, item: null })
  }

  const openEditModal = (mode, item) => {
    if (!isAdmin) return
    setModalState({ isOpen: true, mode, item })
  }

  const closeModal = () => {
    if (isSaving) return
    setModalState((prev) => ({ ...prev, isOpen: false, item: null }))
  }

  const handleSaveItem = async (formData) => {
    if (!isAdmin) return
    const isResearch = modalState.mode === 'research'
    const editingItem = modalState.item
    const targetCollection = isResearch ? RESEARCH_COLLECTION : IDEAS_COLLECTION

    setIsSaving(true)
    try {
      if (editingItem) {
        const updated = await updateCollectionItem(
          targetCollection,
          editingItem.id,
          formData,
        )
        if (isResearch) {
          setResearchItems((prev) =>
            prev.map((item) =>
              item.id === editingItem.id ? { ...item, ...updated } : item,
            ),
          )
          showNotice('연구 자료를 수정했습니다.')
        } else {
          setIdeaDrafts((prev) =>
            prev.map((item) =>
              item.id === editingItem.id ? { ...item, ...updated } : item,
            ),
          )
          showNotice('콘텐츠 아이디어/초고를 수정했습니다.')
        }
      } else {
        const created = await createCollectionItem(targetCollection, formData)
        if (isResearch) {
          setResearchItems((prev) => [created, ...prev])
          showNotice('새 연구 자료를 Firestore에 저장했습니다.')
        } else {
          setIdeaDrafts((prev) => [created, ...prev])
          showNotice('새 콘텐츠 아이디어/초고를 Firestore에 저장했습니다.')
        }
      }
      setModalState((prev) => ({ ...prev, isOpen: false, item: null }))
    } catch (error) {
      showNotice(getFirebaseErrorMessage(error), 'warning')
    } finally {
      setIsSaving(false)
    }
  }

  const handleTogglePublic = async (collectionName, targetItem) => {
    if (!isAdmin) return
    const nextPublic = !targetItem.isPublic

    try {
      const updated = await updateCollectionItem(collectionName, targetItem.id, {
        isPublic: nextPublic,
      })
      if (collectionName === RESEARCH_COLLECTION) {
        setResearchItems((prev) =>
          prev.map((item) =>
            item.id === targetItem.id ? { ...item, ...updated } : item,
          ),
        )
      } else {
        setIdeaDrafts((prev) =>
          prev.map((item) =>
            item.id === targetItem.id ? { ...item, ...updated } : item,
          ),
        )
      }
      showNotice(
        nextPublic
          ? '항목을 공개 상태로 전환했습니다.'
          : '항목을 비공개 상태로 전환했습니다.',
      )
    } catch (error) {
      showNotice(getFirebaseErrorMessage(error), 'warning')
    }
  }

  const handleDeleteResearch = async (targetItem) => {
    if (!isAdmin) return
    const confirmed = window.confirm(
      `"${targetItem.title}" 연구 자료를 삭제할까요?`,
    )
    if (!confirmed) return

    try {
      const nextIdeas = await deleteResearchItemWithRefs(
        targetItem.id,
        ideaDrafts,
      )
      setResearchItems((prev) =>
        prev.filter((item) => item.id !== targetItem.id),
      )
      setIdeaDrafts(nextIdeas)
      showNotice('연구 자료를 삭제했습니다.')
    } catch (error) {
      showNotice(getFirebaseErrorMessage(error), 'warning')
    }
  }

  const handleDeleteIdea = async (targetItem) => {
    if (!isAdmin) return
    const confirmed = window.confirm(
      `"${targetItem.title}" 초고/아이디어를 삭제할까요?`,
    )
    if (!confirmed) return

    try {
      await deleteCollectionItem(IDEAS_COLLECTION, targetItem.id)
      setIdeaDrafts((prev) => prev.filter((item) => item.id !== targetItem.id))
      showNotice('아이디어/초고를 삭제했습니다.')
    } catch (error) {
      showNotice(getFirebaseErrorMessage(error), 'warning')
    }
  }

  const handleImportSampleData = async () => {
    if (!isAdmin || isImporting) return
    setIsImporting(true)
    try {
      await importSampleDataToFirestore()
      await loadAllData(true)
      showNotice('초기 샘플 데이터(연구 자료 4건, 아이디어 4건)를 가져왔습니다!')
    } catch (error) {
      showNotice(getFirebaseErrorMessage(error), 'warning')
    } finally {
      setIsImporting(false)
    }
  }

  const showEmptyDbImportBanner =
    isAdmin &&
    !dataLoading &&
    researchItems.length === 0 &&
    ideaDrafts.length === 0

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <Header
        activeTab={activeTab}
        onChangeTab={setActiveTab}
        researchCount={researchItems.length}
        ideasCount={ideaDrafts.length}
        user={user}
        isAdmin={isAdmin}
        authLoading={authLoading}
        onLogin={handleLogin}
        onLogout={handleLogout}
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

        {showEmptyDbImportBanner && (
          <div className="mb-6 flex flex-col gap-4 rounded-2xl border border-indigo-200 bg-indigo-50/80 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white">
                <Database className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-indigo-950">
                  Firestore 데이터베이스가 아직 비어 있습니다
                </h2>
                <p className="mt-0.5 text-xs text-indigo-800">
                  1~2교시에 사용한 샘플 연구 자료 4건과 아이디어 4건을 클릭 한
                  번으로 Firestore에 저장할 수 있습니다.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleImportSampleData}
              disabled={isImporting}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700 disabled:opacity-60"
            >
              {isImporting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>
                {isImporting
                  ? '가져오는 중...'
                  : '샘플 데이터 한 번에 가져오기'}
              </span>
            </button>
          </div>
        )}

        {dataLoading ? (
          <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white py-20 text-slate-500">
            <Loader2 className="h-6 w-6 animate-spin text-slate-700" />
            <p className="text-sm font-medium">
              Firestore에서 데이터를 불러오는 중입니다...
            </p>
          </div>
        ) : activeTab === 'research' ? (
          <ResearchTab
            items={researchItems}
            isAdmin={isAdmin}
            onAdd={() => openAddModal('research')}
            onEdit={(item) => openEditModal('research', item)}
            onDelete={handleDeleteResearch}
            onTogglePublic={(item) =>
              handleTogglePublic(RESEARCH_COLLECTION, item)
            }
            onNotify={showNotice}
          />
        ) : (
          <IdeasTab
            items={ideaDrafts}
            researchItems={researchItems}
            isAdmin={isAdmin}
            onAdd={() => openAddModal('ideas')}
            onEdit={(item) => openEditModal('ideas', item)}
            onDelete={handleDeleteIdea}
            onTogglePublic={(item) =>
              handleTogglePublic(IDEAS_COLLECTION, item)
            }
          />
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-4 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>
            3교시 Firebase 연결 완료 (Google 로그인 · Cloud Firestore · 관리자
            전용 쓰기 보안 규칙)
          </p>
          <p className="text-slate-400">4교시에 Gemini AI 초고 생성 연결 예정</p>
        </div>
      </footer>

      {modalState.isOpen && (
        <ItemModal
          key={`${modalState.mode}-${modalState.item?.id || 'new'}`}
          mode={modalState.mode}
          initialItem={modalState.item}
          researchItems={researchItems}
          isSaving={isSaving}
          onClose={closeModal}
          onSave={handleSaveItem}
        />
      )}
    </div>
  )
}
