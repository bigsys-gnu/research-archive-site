// Firestore 데이터베이스에서 연구실 통합 컬렉션(주제, 업무, 미팅, 자료, 논문, 연구원, AI 리포트)을 조회·관리하는 서비스입니다.

import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore'
import {
  INITIAL_IDEA_DRAFTS,
  INITIAL_LAB_MEETINGS,
  INITIAL_LAB_TASKS,
  INITIAL_RESEARCH_ITEMS,
  INITIAL_RESEARCH_TOPICS,
} from '../data/sampleData'
import { auth, db, isAdminUser, normalizeEmail } from '../firebase'

export const RESEARCH_COLLECTION = 'research_items'
export const IDEAS_COLLECTION = 'idea_drafts'
export const TOPICS_COLLECTION = 'research_topics'
export const TASKS_COLLECTION = 'lab_tasks'
export const MEETINGS_COLLECTION = 'lab_meetings'
export const MEMBERS_COLLECTION = 'lab_members'
export const AI_REPORTS_COLLECTION = 'ai_reports'

/**
 * Firestore Timestamp 또는 문자열 날짜 값을 ISO 문자열로 안전하게 변환합니다.
 */
function normalizeDateValue(value) {
  if (!value) return ''
  if (typeof value === 'string') return value
  if (typeof value?.toDate === 'function') {
    return value.toDate().toISOString()
  }
  return ''
}

/**
 * 최신순(updatedAt 우선, 없으면 createdAt 기준)으로 목록을 정렬합니다.
 */
function sortByLatest(items) {
  return [...items].sort((a, b) => {
    const timeA = new Date(a.updatedAt || a.createdAt || 0).getTime()
    const timeB = new Date(b.updatedAt || b.createdAt || 0).getTime()
    return timeB - timeA
  })
}

/**
 * 로그인 사용자의 연구실 권한('admin' | 'member' | 'visitor')을 확인합니다.
 */
export async function resolveUserLabAccess(user) {
  if (!user || !user.email) {
    return { role: 'visitor', memberProfile: null }
  }

  if (isAdminUser(user)) {
    return {
      role: 'admin',
      memberProfile: {
        email: normalizeEmail(user.email),
        name: user.displayName || '연구실 관리자',
        roleLabel: '지도교수 / PI',
        specialty: '연구실 총괄',
        active: true,
      },
    }
  }

  const emailKey = normalizeEmail(user.email)
  try {
    const memberSnap = await getDoc(doc(db, MEMBERS_COLLECTION, emailKey))
    if (memberSnap.exists() && memberSnap.data()?.active === true) {
      return {
        role: 'member',
        memberProfile: {
          email: memberSnap.id,
          ...memberSnap.data(),
        },
      }
    }
  } catch {
    // 권한 확인 실패 시 안전하게 방문자 모드로 처리합니다.
  }

  return { role: 'visitor', memberProfile: null }
}

/**
 * 권한에 따라 컬렉션 문서를 조회한 뒤 JavaScript에서 최신순 정렬합니다.
 */
async function fetchCollectionItems(collectionName, canAccessLab) {
  const colRef = collection(db, collectionName)
  const targetQuery = canAccessLab
    ? colRef
    : query(colRef, where('isPublic', '==', true))

  const snapshot = await getDocs(targetQuery)
  const items = snapshot.docs.map((docSnap) => {
    const data = docSnap.data()
    return {
      ...data,
      id: docSnap.id,
      tags: Array.isArray(data.tags) ? data.tags : [],
      sourceRefIds: Array.isArray(data.sourceRefIds) ? data.sourceRefIds : [],
      participants: Array.isArray(data.participants) ? data.participants : [],
      createdAt: normalizeDateValue(data.createdAt),
      updatedAt: normalizeDateValue(data.updatedAt),
    }
  })

  return sortByLatest(items)
}

export function fetchResearchItems(canAccessLab) {
  return fetchCollectionItems(RESEARCH_COLLECTION, canAccessLab)
}

export function fetchIdeaDrafts(canAccessLab) {
  return fetchCollectionItems(IDEAS_COLLECTION, canAccessLab)
}

export function fetchResearchTopics(canAccessLab) {
  return fetchCollectionItems(TOPICS_COLLECTION, canAccessLab)
}

export function fetchLabTasks(canAccessLab) {
  return fetchCollectionItems(TASKS_COLLECTION, canAccessLab)
}

export async function fetchLabMeetings(canAccessLab) {
  const items = await fetchCollectionItems(MEETINGS_COLLECTION, canAccessLab)
  return [...items].sort((a, b) => {
    const dateA = a.meetingDate || a.createdAt || ''
    const dateB = b.meetingDate || b.createdAt || ''
    return String(dateB).localeCompare(String(dateA))
  })
}

export async function fetchAiReports(canAccessLab) {
  if (!canAccessLab) return []
  const snapshot = await getDocs(collection(db, AI_REPORTS_COLLECTION))
  const items = snapshot.docs.map((docSnap) => {
    const data = docSnap.data()
    return {
      ...data,
      id: docSnap.id,
      createdAt: normalizeDateValue(data.createdAt),
    }
  })
  return sortByLatest(items)
}

export async function fetchLabMembers(isAdmin) {
  if (!isAdmin) return []
  const snapshot = await getDocs(collection(db, MEMBERS_COLLECTION))
  const items = snapshot.docs.map((docSnap) => ({
    email: docSnap.id,
    ...docSnap.data(),
    createdAt: normalizeDateValue(docSnap.data().createdAt),
    updatedAt: normalizeDateValue(docSnap.data().updatedAt),
  }))
  return items.sort((a, b) =>
    String(a.name || a.email).localeCompare(String(b.name || b.email), 'ko'),
  )
}

export async function createCollectionItem(collectionName, data) {
  const now = new Date().toISOString()
  const createdBy = normalizeEmail(auth.currentUser?.email || '')
  const payload = {
    ...data,
    createdBy: data.createdBy || createdBy,
    createdAt: now,
    updatedAt: now,
  }
  const docRef = await addDoc(collection(db, collectionName), payload)
  return {
    id: docRef.id,
    ...payload,
  }
}

/**
 * AI가 정리한 미팅 기록과 후속 업무들을 한 번에(전부 성공 또는 전부 취소) 저장합니다.
 * meetingData가 null이면 업무만 저장합니다. 저장된 미팅과 업무 목록을 반환합니다.
 */
export async function createMeetingWithTasks(meetingData, tasksData) {
  const now = new Date().toISOString()
  const createdBy = normalizeEmail(auth.currentUser?.email || '')
  const batch = writeBatch(db)

  let meeting = null
  if (meetingData) {
    const meetingRef = doc(collection(db, MEETINGS_COLLECTION))
    const payload = { ...meetingData, createdBy, createdAt: now, updatedAt: now }
    batch.set(meetingRef, payload)
    meeting = { id: meetingRef.id, ...payload }
  }

  const tasks = tasksData.map((task) => {
    const taskRef = doc(collection(db, TASKS_COLLECTION))
    const payload = {
      ...task,
      meetingId: meeting ? meeting.id : task.meetingId || '',
      createdBy,
      createdAt: now,
      updatedAt: now,
    }
    batch.set(taskRef, payload)
    return { id: taskRef.id, ...payload }
  })

  await batch.commit()
  return { meeting, tasks }
}

export async function updateCollectionItem(collectionName, id, data) {
  const now = new Date().toISOString()
  const payload = {
    ...data,
    updatedAt: now,
  }
  await updateDoc(doc(db, collectionName, id), payload)
  return {
    id,
    ...payload,
  }
}

export async function deleteCollectionItem(collectionName, id) {
  await deleteDoc(doc(db, collectionName, id))
}

/**
 * 연구원을 이메일 기준 문서 ID로 등록하거나 수정합니다.
 */
export async function saveLabMember(memberData) {
  const emailKey = normalizeEmail(memberData.email)
  if (!emailKey) {
    throw new Error('연구원 이메일 주소를 입력해 주세요.')
  }
  const now = new Date().toISOString()
  const payload = {
    email: emailKey,
    name: String(memberData.name || '').trim() || emailKey.split('@')[0],
    roleLabel: String(memberData.roleLabel || '연구원').trim(),
    specialty: String(memberData.specialty || '').trim(),
    active: memberData.active !== false,
    updatedAt: now,
    createdAt: memberData.createdAt || now,
  }
  await setDoc(doc(db, MEMBERS_COLLECTION, emailKey), payload, { merge: true })
  return payload
}

export async function deleteLabMember(email) {
  const emailKey = normalizeEmail(email)
  await deleteDoc(doc(db, MEMBERS_COLLECTION, emailKey))
}

/**
 * 연결된 연구 자료가 삭제되었을 때 아이디어 문서의 sourceRefIds에서도 해당 ID를 정리합니다.
 */
export async function deleteResearchItemWithRefs(researchId, currentIdeas) {
  const batch = writeBatch(db)
  batch.delete(doc(db, RESEARCH_COLLECTION, researchId))

  const now = new Date().toISOString()
  const updatedIdeas = currentIdeas.map((idea) => {
    const refs = idea.sourceRefIds || []
    if (!refs.includes(researchId)) return idea
    const nextRefs = refs.filter((refId) => refId !== researchId)
    batch.update(doc(db, IDEAS_COLLECTION, idea.id), {
      sourceRefIds: nextRefs,
      updatedAt: now,
    })
    return {
      ...idea,
      sourceRefIds: nextRefs,
      updatedAt: now,
    }
  })

  await batch.commit()
  return updatedIdeas
}

/**
 * 비어 있는 연구실 컬렉션에만 초기 샘플 데이터를 안전하게 채워 넣습니다.
 */
export async function importLabSampleData({
  seedResearch = false,
  seedIdeas = false,
  seedTopics = false,
  seedTasks = false,
  seedMeetings = false,
}) {
  const batch = writeBatch(db)
  const ownerEmail = normalizeEmail(auth.currentUser?.email || '')

  if (seedResearch) {
    INITIAL_RESEARCH_ITEMS.forEach((item) => {
      const { id, ...rest } = item
      batch.set(doc(db, RESEARCH_COLLECTION, id), {
        ...rest,
        createdBy: ownerEmail,
      })
    })
  }

  if (seedIdeas) {
    INITIAL_IDEA_DRAFTS.forEach((draft) => {
      const { id, ...rest } = draft
      batch.set(doc(db, IDEAS_COLLECTION, id), {
        ...rest,
        createdBy: ownerEmail,
      })
    })
  }

  if (seedTopics) {
    INITIAL_RESEARCH_TOPICS.forEach((topic) => {
      const { id, ...rest } = topic
      batch.set(doc(db, TOPICS_COLLECTION, id), {
        ...rest,
        createdBy: ownerEmail,
      })
    })
  }

  if (seedTasks) {
    INITIAL_LAB_TASKS.forEach((task) => {
      const { id, ...rest } = task
      batch.set(doc(db, TASKS_COLLECTION, id), {
        ...rest,
        createdBy: ownerEmail,
      })
    })
  }

  if (seedMeetings) {
    INITIAL_LAB_MEETINGS.forEach((meeting) => {
      const { id, ...rest } = meeting
      batch.set(doc(db, MEETINGS_COLLECTION, id), {
        ...rest,
        createdBy: ownerEmail,
      })
    })
  }

  await batch.commit()
}

/**
 * Firebase 인증 및 Firestore 오류 코드를 입문자 눈높이의 한국어 메시지로 변환합니다.
 */
export function getFirebaseErrorMessage(error) {
  const code = error?.code || ''

  switch (code) {
    case 'auth/unauthorized-domain':
      return '현재 사이트 주소가 Firebase 승인된 도메인에 등록되지 않았습니다. Firebase 콘솔 → Authentication → 설정 → 승인된 도메인에 Vercel 주소를 추가해 주세요.'
    case 'auth/popup-blocked':
      return '브라우저가 로그인 팝업 창을 차단했습니다. 주소창 오른쪽의 팝업 차단을 해제한 뒤 다시 시도해 주세요.'
    case 'auth/popup-closed-by-user':
      return 'Google 로그인 창이 닫혔습니다. 로그인을 완료하려면 다시 시도해 주세요.'
    case 'auth/cancelled-popup-request':
      return '이전 로그인 요청이 아직 진행 중이어서 취소되었습니다. 잠시 후 다시 눌러 주세요.'
    case 'permission-denied':
      return 'Firestore 접근 권한이 없습니다. 최신 firestore.rules가 게시되었는지, 관리자 또는 등록된 연구원 계정인지 확인해 주세요.'
    default:
      return code
        ? `요청 처리 중 오류가 발생했습니다. (${code})`
        : error?.message ||
            '요청 처리 중 오류가 발생했습니다. 인터넷 연결과 설정을 확인해 주세요.'
  }
}
