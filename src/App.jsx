// 연구실 통합 플랫폼의 인증·권한(관리자·연구원·방문자), Firestore 연동, AI 분석 및 전체 탭 전환을 총괄하는 메인 앱 컴포넌트입니다.

import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth'
import {
  AlertCircle,
  CheckCircle2,
  Database,
  Loader2,
  X,
} from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import AdminSecurityTab from './components/AdminSecurityTab'
import DashboardTab from './components/DashboardTab'
import Header from './components/Header'
import IdeasTab from './components/IdeasTab'
import ItemModal from './components/ItemModal'
import LabModal from './components/LabModal'
import MeetingsTab from './components/MeetingsTab'
import ResearchTab from './components/ResearchTab'
import TopicsTasksTab from './components/TopicsTasksTab'
import { auth, googleProvider, normalizeEmail } from './firebase'
import {
  checkAiServerStatus,
  requestLabAiAnalysis,
} from './services/aiService'
import {
  AI_REPORTS_COLLECTION,
  createCollectionItem,
  createMeetingWithTasks,
  deleteCollectionItem,
  deleteLabMember,
  deleteResearchItemWithRefs,
  fetchAiReports,
  fetchIdeaDrafts,
  fetchLabMeetings,
  fetchLabMembers,
  fetchLabTasks,
  fetchResearchItems,
  fetchResearchTopics,
  getFirebaseErrorMessage,
  IDEAS_COLLECTION,
  importLabSampleData,
  MEETINGS_COLLECTION,
  RESEARCH_COLLECTION,
  resolveUserLabAccess,
  saveLabMember,
  TASKS_COLLECTION,
  TOPICS_COLLECTION,
  updateCollectionItem,
} from './services/firestoreService'
import { clearLegacyBrowserKey } from './services/geminiService'

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard')
  const [user, setUser] = useState(null)
  const [userRole, setUserRole] = useState('visitor')
  const [authLoading, setAuthLoading] = useState(true)

  const [topics, setTopics] = useState([])
  const [tasks, setTasks] = useState([])
  const [meetings, setMeetings] = useState([])
  const [researchItems, setResearchItems] = useState([])
  const [ideaDrafts, setIdeaDrafts] = useState([])
  const [aiReports, setAiReports] = useState([])
  const [labMembers, setLabMembers] = useState([])
  const [aiServerStatus, setAiServerStatus] = useState({
    available: false,
    configured: false,
  })
  const [aiScopePreset, setAiScopePreset] = useState(null)

  const [dataLoading, setDataLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [isImporting, setIsImporting] = useState(false)

  const [itemModalState, setItemModalState] = useState({
    isOpen: false,
    mode: 'research',
    item: null,
  })
  const [labModalState, setLabModalState] = useState({
    isOpen: false,
    mode: 'topic',
    item: null,
  })
  const [notice, setNotice] = useState(null)

  const isAdmin = userRole === 'admin'
  const canEditLab = userRole === 'admin' || userRole === 'member'
  const currentUserEmail = normalizeEmail(user?.email || '')

  // 예전 버전이 관리자 브라우저에 남긴 Gemini 키를 지웁니다. (이제 키는 서버에만 있습니다)
  useEffect(() => {
    clearLegacyBrowserKey()
  }, [])

  const showNotice = useCallback((message, type = 'success') => {
    setNotice({ message, type })
  }, [])

  const refreshAiStatus = useCallback(async () => {
    const status = await checkAiServerStatus()
    setAiServerStatus(status)
  }, [])

  const loadAllData = useCallback(
    async (role) => {
      const hasLabAccess = role === 'admin' || role === 'member'
      setDataLoading(true)
      try {
        const [
          topicList,
          taskList,
          meetingList,
          researchList,
          ideaList,
          reportList,
          memberList,
        ] = await Promise.all([
          fetchResearchTopics(hasLabAccess),
          fetchLabTasks(hasLabAccess),
          fetchLabMeetings(hasLabAccess),
          fetchResearchItems(hasLabAccess),
          fetchIdeaDrafts(hasLabAccess),
          fetchAiReports(hasLabAccess),
          fetchLabMembers(role === 'admin'),
        ])
        setTopics(topicList)
        setTasks(taskList)
        setMeetings(meetingList)
        setResearchItems(researchList)
        setIdeaDrafts(ideaList)
        setAiReports(reportList)
        setLabMembers(memberList)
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
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      if (!mounted) return
      setUser(nextUser)
      const access = await resolveUserLabAccess(nextUser)
      if (!mounted) return
      setUserRole(access.role)
      setAuthLoading(false)
      await Promise.all([loadAllData(access.role), refreshAiStatus()])
    })
    return () => {
      mounted = false
      unsubscribe()
    }
  }, [loadAllData, refreshAiStatus])

  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => setNotice(null), 5000)
    return () => window.clearTimeout(timer)
  }, [notice])

  const handleLogin = async () => {
    try {
      const result = await signInWithPopup(auth, googleProvider)
      const access = await resolveUserLabAccess(result.user)
      if (access.role === 'admin') {
        showNotice('관리자(PI) 계정으로 로그인했습니다.')
      } else if (access.role === 'member') {
        showNotice(
          `${access.memberProfile?.name || result.user.email} 연구원님, 환영합니다!`,
        )
      } else {
        showNotice(
          '등록되지 않은 외부 계정입니다. 공개 자료만 읽기 전용으로 볼 수 있습니다.',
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
      setItemModalState({ isOpen: false, mode: 'research', item: null })
      setLabModalState({ isOpen: false, mode: 'topic', item: null })
      setActiveTab('dashboard')
      showNotice('로그아웃되었습니다. 공개 자료 열람 모드로 전환합니다.')
    } catch (error) {
      showNotice(getFirebaseErrorMessage(error), 'warning')
    }
  }

  const handleSaveItemModal = async (formData) => {
    if (!canEditLab) return
    const isResearch = itemModalState.mode === 'research'
    const editingItem = itemModalState.item
    const col = isResearch ? RESEARCH_COLLECTION : IDEAS_COLLECTION

    setIsSaving(true)
    try {
      if (editingItem) {
        const updated = await updateCollectionItem(col, editingItem.id, formData)
        if (isResearch) {
          setResearchItems((prev) =>
            prev.map((i) => (i.id === editingItem.id ? { ...i, ...updated } : i)),
          )
        } else {
          setIdeaDrafts((prev) =>
            prev.map((i) => (i.id === editingItem.id ? { ...i, ...updated } : i)),
          )
        }
        showNotice('내용을 수정했습니다.')
      } else {
        const created = await createCollectionItem(col, formData)
        if (isResearch) {
          setResearchItems((prev) => [created, ...prev])
        } else {
          setIdeaDrafts((prev) => [created, ...prev])
        }
        showNotice('새 항목을 Firestore에 저장했습니다.')
      }
      setItemModalState((prev) => ({ ...prev, isOpen: false, item: null }))
    } catch (error) {
      showNotice(getFirebaseErrorMessage(error), 'warning')
    } finally {
      setIsSaving(false)
    }
  }

  const handleSaveAiDraft = async (draftData) => {
    if (!canEditLab) return false
    try {
      const created = await createCollectionItem(IDEAS_COLLECTION, {
        ...draftData,
        isPublic: false,
      })
      setIdeaDrafts((prev) => [created, ...prev])
      showNotice('AI 초고를 아이디어함에 비공개로 저장했습니다.')
      return true
    } catch (error) {
      showNotice(getFirebaseErrorMessage(error), 'warning')
      return false
    }
  }

  const handleImportMeetingTasks = async (meetingData, tasksData) => {
    if (!canEditLab) return false
    try {
      const { meeting, tasks: createdTasks } = await createMeetingWithTasks(
        meetingData,
        tasksData,
      )
      if (meeting) {
        setMeetings((prev) =>
          [meeting, ...prev].sort((a, b) =>
            String(b.meetingDate || b.createdAt || '').localeCompare(
              String(a.meetingDate || a.createdAt || ''),
            ),
          ),
        )
      }
      if (createdTasks.length > 0) {
        setTasks((prev) => [...createdTasks, ...prev])
      }
      showNotice(
        meeting
          ? `미팅 기록과 업무 ${createdTasks.length}개를 등록했습니다.`
          : `업무 ${createdTasks.length}개를 등록했습니다.`,
      )
      return true
    } catch (error) {
      showNotice(getFirebaseErrorMessage(error), 'warning')
      return false
    }
  }

  const handleSaveLabModal = async (formData) => {
    if (!canEditLab) return
    const mode = labModalState.mode
    const editingItem = labModalState.item
    const col =
      mode === 'topic'
        ? TOPICS_COLLECTION
        : mode === 'task'
          ? TASKS_COLLECTION
          : MEETINGS_COLLECTION

    const applyUpdate = (setter, updated) => {
      setter((prev) =>
        prev.map((i) => (i.id === editingItem.id ? { ...i, ...updated } : i)),
      )
    }

    setIsSaving(true)
    try {
      if (editingItem) {
        const updated = await updateCollectionItem(col, editingItem.id, formData)
        if (mode === 'topic') applyUpdate(setTopics, updated)
        else if (mode === 'task') applyUpdate(setTasks, updated)
        else applyUpdate(setMeetings, updated)
        showNotice('항목을 수정했습니다.')
      } else {
        const created = await createCollectionItem(col, formData)
        if (mode === 'topic') setTopics((prev) => [created, ...prev])
        else if (mode === 'task') setTasks((prev) => [created, ...prev])
        else setMeetings((prev) => [created, ...prev])
        showNotice('새 항목을 저장했습니다.')
      }
      setLabModalState((prev) => ({ ...prev, isOpen: false, item: null }))
    } catch (error) {
      showNotice(getFirebaseErrorMessage(error), 'warning')
    } finally {
      setIsSaving(false)
    }
  }

  const handleTogglePublic = async (collectionName, setter, targetItem) => {
    if (!canEditLab) return
    const nextPublic = !targetItem.isPublic
    try {
      const updated = await updateCollectionItem(collectionName, targetItem.id, {
        isPublic: nextPublic,
      })
      setter((prev) =>
        prev.map((item) =>
          item.id === targetItem.id ? { ...item, ...updated } : item,
        ),
      )
      showNotice(
        nextPublic ? '공개 상태로 전환했습니다.' : '비공개 상태로 전환했습니다.',
      )
    } catch (error) {
      showNotice(getFirebaseErrorMessage(error), 'warning')
    }
  }

  const handleDeleteEntry = async (collectionName, setter, targetItem, label) => {
    if (!canEditLab) return
    if (!window.confirm(`"${targetItem.title}" ${label}을(를) 삭제할까요?`)) {
      return
    }
    try {
      if (collectionName === RESEARCH_COLLECTION) {
        const nextIdeas = await deleteResearchItemWithRefs(
          targetItem.id,
          ideaDrafts,
        )
        setResearchItems((prev) => prev.filter((i) => i.id !== targetItem.id))
        setIdeaDrafts(nextIdeas)
      } else {
        await deleteCollectionItem(collectionName, targetItem.id)
        setter((prev) => prev.filter((i) => i.id !== targetItem.id))
      }
      showNotice(`${label}을(를) 삭제했습니다.`)
    } catch (error) {
      showNotice(getFirebaseErrorMessage(error), 'warning')
    }
  }

  const handleChangeTaskStatus = async (task, nextStatus) => {
    if (!canEditLab) return
    try {
      const updated = await updateCollectionItem(TASKS_COLLECTION, task.id, {
        status: nextStatus,
      })
      setTasks((prev) =>
        prev.map((item) =>
          item.id === task.id ? { ...item, ...updated } : item,
        ),
      )
      showNotice(`업무 상태를 "${nextStatus}"(으)로 변경했습니다.`)
    } catch (error) {
      showNotice(getFirebaseErrorMessage(error), 'warning')
    }
  }

  const handleRunAiAnalysis = async ({ scope, targetId, focusPrompt }) => {
    if (!canEditLab) return

    const selectedTopic =
      scope === 'topic' && targetId
        ? topics.find((t) => t.id === targetId)
        : null
    const selectedMeeting =
      scope === 'meeting' && targetId
        ? meetings.find((m) => m.id === targetId)
        : null

    const context = {
      topics: (selectedTopic ? [selectedTopic] : topics).map((t) => ({
        title: t.title,
        leadName: t.leadName,
        status: t.status,
        progress: t.progress,
        description: t.description,
      })),
      tasks: tasks
        .filter((t) => !selectedTopic || t.topicId === selectedTopic.id)
        .slice(0, 20)
        .map((t) => ({
          title: t.title,
          assigneeName: t.assigneeName,
          status: t.status,
          priority: t.priority,
          dueDate: t.dueDate,
        })),
      meetings: (selectedMeeting ? [selectedMeeting] : meetings.slice(0, 5)).map(
        (m) => ({
          meetingDate: m.meetingDate,
          title: m.title,
          participants: m.participants,
          summary: m.summary,
          decisions: m.decisions,
          actionItemsText: m.actionItemsText,
        }),
      ),
      researchItems: researchItems.slice(0, 10).map((r) => ({
        title: r.title,
        summary: r.summary,
        tags: r.tags,
      })),
      papersAndDrafts: ideaDrafts.slice(0, 10).map((d) => ({
        title: d.title,
        status: d.status,
        leadName: d.leadName,
        targetVenue: d.targetVenue,
        content: d.content,
      })),
    }

    try {
      const result = await requestLabAiAnalysis({
        scope,
        focusPrompt,
        context,
      })

      const savedReport = await createCollectionItem(AI_REPORTS_COLLECTION, {
        scope,
        focusPrompt,
        overview: result.analysis.overview,
        progressHighlights: result.analysis.progressHighlights,
        risksAndGaps: result.analysis.risksAndGaps,
        paperRecommendations: result.analysis.paperRecommendations,
        suggestedTasks: result.analysis.suggestedTasks.map((t) => ({
          ...t,
          adopted: false,
        })),
      })

      setAiReports((prev) => [savedReport, ...prev])
      showNotice('AI 연구 분석과 후속 업무 도출을 완료했습니다!')
    } catch (error) {
      showNotice(error.message || 'AI 분석 중 오류가 발생했습니다.', 'warning')
    }
  }

  const handleAdoptSuggestedTask = async (reportId, taskIndex, task) => {
    if (!canEditLab) return
    const matchedTopic = topics.find(
      (t) =>
        task.relatedTopicTitle &&
        t.title.toLowerCase().includes(task.relatedTopicTitle.toLowerCase()),
    )

    try {
      const createdTask = await createCollectionItem(TASKS_COLLECTION, {
        title: task.title,
        description: task.description,
        assigneeName: task.assigneeName || '미지정',
        assigneeEmail: '',
        topicId: matchedTopic?.id || '',
        meetingId: '',
        priority: task.priority || '보통',
        status: '할 일',
        dueDate: /^\d{4}-\d{2}-\d{2}$/.test(task.dueDateSuggestion || '')
          ? task.dueDateSuggestion
          : '',
        source: 'ai',
        isPublic: false,
      })
      setTasks((prev) => [createdTask, ...prev])

      const targetReport = aiReports.find((r) => r.id === reportId)
      if (targetReport) {
        const nextSuggested = (targetReport.suggestedTasks || []).map(
          (item, idx) => (idx === taskIndex ? { ...item, adopted: true } : item),
        )
        await updateCollectionItem(AI_REPORTS_COLLECTION, reportId, {
          suggestedTasks: nextSuggested,
        })
        setAiReports((prev) =>
          prev.map((r) =>
            r.id === reportId ? { ...r, suggestedTasks: nextSuggested } : r,
          ),
        )
      }

      showNotice(`"${task.title}" 업무를 연구원 업무 보드에 등록했습니다!`)
    } catch (error) {
      showNotice(getFirebaseErrorMessage(error), 'warning')
    }
  }

  const handleSaveMember = async (memberData) => {
    if (!isAdmin) return
    try {
      const saved = await saveLabMember(memberData)
      setLabMembers((prev) => {
        const exists = prev.some((m) => m.email === saved.email)
        if (exists) {
          return prev.map((m) => (m.email === saved.email ? saved : m))
        }
        return [saved, ...prev]
      })
      showNotice(`${saved.name}(${saved.email}) 연구원을 등록했습니다.`)
    } catch (error) {
      showNotice(getFirebaseErrorMessage(error), 'warning')
    }
  }

  const handleToggleMemberActive = async (member) => {
    if (!isAdmin) return
    try {
      const saved = await saveLabMember({
        ...member,
        active: !member.active,
      })
      setLabMembers((prev) =>
        prev.map((m) => (m.email === saved.email ? saved : m)),
      )
      showNotice(
        saved.active
          ? `${saved.name} 연구원 권한을 활성화했습니다.`
          : `${saved.name} 연구원 권한을 비활성화했습니다.`,
      )
    } catch (error) {
      showNotice(getFirebaseErrorMessage(error), 'warning')
    }
  }

  const handleDeleteMember = async (member) => {
    if (!isAdmin) return
    if (!window.confirm(`${member.name}(${member.email}) 연구원을 제거할까요?`)) {
      return
    }
    try {
      await deleteLabMember(member.email)
      setLabMembers((prev) => prev.filter((m) => m.email !== member.email))
      showNotice('연구원 권한을 제거했습니다.')
    } catch (error) {
      showNotice(getFirebaseErrorMessage(error), 'warning')
    }
  }

  const handleSeedMissingSamples = async () => {
    if (!isAdmin || isImporting) return
    setIsImporting(true)
    try {
      await importLabSampleData({
        seedResearch: researchItems.length === 0,
        seedIdeas: ideaDrafts.length === 0,
        seedTopics: topics.length === 0,
        seedTasks: tasks.length === 0,
        seedMeetings: meetings.length === 0,
      })
      await loadAllData(userRole)
      showNotice('비어 있던 연구실 샘플 데이터를 채웠습니다!')
    } catch (error) {
      showNotice(getFirebaseErrorMessage(error), 'warning')
    } finally {
      setIsImporting(false)
    }
  }

  const showQuickSeedBanner =
    isAdmin &&
    !dataLoading &&
    (topics.length === 0 || tasks.length === 0 || meetings.length === 0)

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <Header
        activeTab={activeTab}
        onChangeTab={setActiveTab}
        counts={{
          topics: topics.length,
          tasks: tasks.length,
          meetings: meetings.length,
          research: researchItems.length,
          ideas: ideaDrafts.length,
        }}
        user={user}
        userRole={userRole}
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

        {showQuickSeedBanner && (
          <div className="mb-6 flex flex-col gap-4 rounded-2xl border border-indigo-200 bg-indigo-50/80 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white">
                <Database className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-indigo-950">
                  새 연구실 통합 기능(연구 주제·업무·미팅) 샘플을 채워 보세요
                </h2>
                <p className="mt-0.5 text-xs text-indigo-800">
                  기존에 저장하신 연구 자료와 초고는 그대로 보존한 채, 비어 있는
                  주제·업무·미팅 샘플 데이터만 한 번에 추가합니다.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleSeedMissingSamples}
              disabled={isImporting}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700 disabled:opacity-60"
            >
              {isImporting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>
                {isImporting
                  ? '채우는 중...'
                  : '연구실 샘플 데이터 한 번에 가져오기'}
              </span>
            </button>
          </div>
        )}

        {dataLoading ? (
          <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white py-20 text-slate-500">
            <Loader2 className="h-6 w-6 animate-spin text-slate-700" />
            <p className="text-sm font-medium">
              연구실 데이터를 불러오는 중입니다...
            </p>
          </div>
        ) : (
          <>
            {activeTab === 'dashboard' && (
              <DashboardTab
                key={
                  aiScopePreset
                    ? `${aiScopePreset.scope}-${aiScopePreset.targetId}`
                    : 'default'
                }
                topics={topics}
                tasks={tasks}
                meetings={meetings}
                researchItems={researchItems}
                ideaDrafts={ideaDrafts}
                aiReports={aiReports}
                canEditLab={canEditLab}
                aiServerStatus={aiServerStatus}
                aiScopePreset={aiScopePreset}
                onRunAiAnalysis={handleRunAiAnalysis}
                onAdoptSuggestedTask={handleAdoptSuggestedTask}
                onNavigateTab={setActiveTab}
              />
            )}

            {activeTab === 'topics' && (
              <TopicsTasksTab
                topics={topics}
                tasks={tasks}
                meetings={meetings}
                canEditLab={canEditLab}
                isAdmin={isAdmin}
                currentUserEmail={currentUserEmail}
                onAddTopic={() =>
                  setLabModalState({ isOpen: true, mode: 'topic', item: null })
                }
                onEditTopic={(item) =>
                  setLabModalState({ isOpen: true, mode: 'topic', item })
                }
                onDeleteTopic={(item) =>
                  handleDeleteEntry(
                    TOPICS_COLLECTION,
                    setTopics,
                    item,
                    '연구 주제',
                  )
                }
                onToggleTopicPublic={(item) =>
                  handleTogglePublic(TOPICS_COLLECTION, setTopics, item)
                }
                onAddTask={() =>
                  setLabModalState({ isOpen: true, mode: 'task', item: null })
                }
                onEditTask={(item) =>
                  setLabModalState({ isOpen: true, mode: 'task', item })
                }
                onDeleteTask={(item) =>
                  handleDeleteEntry(
                    TASKS_COLLECTION,
                    setTasks,
                    item,
                    '연구 업무',
                  )
                }
                onToggleTaskPublic={(item) =>
                  handleTogglePublic(TASKS_COLLECTION, setTasks, item)
                }
                onChangeTaskStatus={handleChangeTaskStatus}
              />
            )}

            {activeTab === 'meetings' && (
              <MeetingsTab
                meetings={meetings}
                topics={topics}
                canEditLab={canEditLab}
                isAdmin={isAdmin}
                currentUserEmail={currentUserEmail}
                onAdd={() =>
                  setLabModalState({
                    isOpen: true,
                    mode: 'meeting',
                    item: null,
                  })
                }
                onEdit={(item) =>
                  setLabModalState({ isOpen: true, mode: 'meeting', item })
                }
                onDelete={(item) =>
                  handleDeleteEntry(
                    MEETINGS_COLLECTION,
                    setMeetings,
                    item,
                    '미팅 기록',
                  )
                }
                onTogglePublic={(item) =>
                  handleTogglePublic(MEETINGS_COLLECTION, setMeetings, item)
                }
                labMembers={labMembers}
                tasks={tasks}
                onImportFromMemo={handleImportMeetingTasks}
                onAnalyzeMeeting={(meeting) => {
                  setAiScopePreset({
                    scope: 'meeting',
                    targetId: meeting.id,
                    focusPrompt: `"${meeting.title}" 미팅 논의와 결정 사항을 분석해 구체적인 후속 연구 업무를 도출해 주세요.`,
                  })
                  setActiveTab('dashboard')
                }}
              />
            )}

            {activeTab === 'research' && (
              <ResearchTab
                items={researchItems}
                canEditLab={canEditLab}
                isAdmin={isAdmin}
                currentUserEmail={currentUserEmail}
                onAdd={() =>
                  setItemModalState({
                    isOpen: true,
                    mode: 'research',
                    item: null,
                  })
                }
                onEdit={(item) =>
                  setItemModalState({ isOpen: true, mode: 'research', item })
                }
                onDelete={(item) =>
                  handleDeleteEntry(
                    RESEARCH_COLLECTION,
                    setResearchItems,
                    item,
                    '연구 자료',
                  )
                }
                onTogglePublic={(item) =>
                  handleTogglePublic(
                    RESEARCH_COLLECTION,
                    setResearchItems,
                    item,
                  )
                }
                onNotify={showNotice}
              />
            )}

            {activeTab === 'ideas' && (
              <IdeasTab
                items={ideaDrafts}
                researchItems={researchItems}
                topics={topics}
                canEditLab={canEditLab}
                isAdmin={isAdmin}
                currentUserEmail={currentUserEmail}
                onAdd={() =>
                  setItemModalState({
                    isOpen: true,
                    mode: 'ideas',
                    item: null,
                  })
                }
                onEdit={(item) =>
                  setItemModalState({ isOpen: true, mode: 'ideas', item })
                }
                onDelete={(item) =>
                  handleDeleteEntry(
                    IDEAS_COLLECTION,
                    setIdeaDrafts,
                    item,
                    '논문/초고',
                  )
                }
                onTogglePublic={(item) =>
                  handleTogglePublic(IDEAS_COLLECTION, setIdeaDrafts, item)
                }
                onSaveAiDraft={handleSaveAiDraft}
                onOpenAiAnalysis={() => {
                  setAiScopePreset({
                    scope: 'overall',
                    targetId: '',
                    focusPrompt:
                      '현재 작성 중인 논문과 초고의 부족한 근거, 실험 보완점 및 다음 작성 단계를 제안해 주세요.',
                  })
                  setActiveTab('dashboard')
                }}
              />
            )}

            {activeTab === 'admin' && canEditLab && (
              <AdminSecurityTab
                isAdmin={isAdmin}
                members={labMembers}
                counts={{
                  topics: topics.length,
                  tasks: tasks.length,
                  meetings: meetings.length,
                  research: researchItems.length,
                  ideas: ideaDrafts.length,
                }}
                aiServerStatus={aiServerStatus}
                onSaveMember={handleSaveMember}
                onToggleMemberActive={handleToggleMemberActive}
                onDeleteMember={handleDeleteMember}
                onSeedMissingSamples={handleSeedMissingSamples}
                onRefreshAiStatus={refreshAiStatus}
              />
            )}
          </>
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-4 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>
            연구실 통합 웹 워크스페이스 · Firebase 3단계 권한 분리 + Vercel
            서버리스 Gemini AI 연동
          </p>
          <p className="text-slate-400">
            AI 키는 서버 환경변수(GEMINI_API_KEY)에만 보관되며 브라우저·GitHub에는
            저장되지 않습니다
          </p>
        </div>
      </footer>

      {itemModalState.isOpen && (
        <ItemModal
          key={`${itemModalState.mode}-${itemModalState.item?.id || 'new'}`}
          mode={itemModalState.mode}
          initialItem={itemModalState.item}
          researchItems={researchItems}
          topics={topics}
          isSaving={isSaving}
          onClose={() => {
            if (!isSaving)
              setItemModalState((prev) => ({ ...prev, isOpen: false, item: null }))
          }}
          onSave={handleSaveItemModal}
        />
      )}

      {labModalState.isOpen && (
        <LabModal
          key={`${labModalState.mode}-${labModalState.item?.id || 'new'}`}
          mode={labModalState.mode}
          initialItem={labModalState.item}
          topics={topics}
          meetings={meetings}
          isSaving={isSaving}
          onClose={() => {
            if (!isSaving)
              setLabModalState((prev) => ({ ...prev, isOpen: false, item: null }))
          }}
          onSave={handleSaveLabModal}
        />
      )}
    </div>
  )
}
