// Firestore 데이터베이스에서 연구 자료와 아이디어를 조회·작성·수정·삭제하고 오류를 한국어로 안내하는 서비스입니다.

import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  query,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore'
import {
  INITIAL_IDEA_DRAFTS,
  INITIAL_RESEARCH_ITEMS,
} from '../data/sampleData'
import { db } from '../firebase'

export const RESEARCH_COLLECTION = 'research_items'
export const IDEAS_COLLECTION = 'idea_drafts'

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
 * 권한에 따라 컬렉션 문서를 조회한 뒤 JavaScript에서 최신순 정렬합니다.
 */
async function fetchCollectionItems(collectionName, isAdmin) {
  const colRef = collection(db, collectionName)
  const targetQuery = isAdmin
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
      createdAt: normalizeDateValue(data.createdAt),
      updatedAt: normalizeDateValue(data.updatedAt),
    }
  })

  return sortByLatest(items)
}

export function fetchResearchItems(isAdmin) {
  return fetchCollectionItems(RESEARCH_COLLECTION, isAdmin)
}

export function fetchIdeaDrafts(isAdmin) {
  return fetchCollectionItems(IDEAS_COLLECTION, isAdmin)
}

export async function createCollectionItem(collectionName, data) {
  const now = new Date().toISOString()
  const payload = {
    ...data,
    createdAt: now,
    updatedAt: now,
  }
  const docRef = await addDoc(collection(db, collectionName), payload)
  return {
    id: docRef.id,
    ...payload,
  }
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
 * sampleData.js의 초기 연구 자료 4건과 아이디어 4건을 Firestore에 일괄 저장합니다.
 */
export async function importSampleDataToFirestore() {
  const batch = writeBatch(db)

  INITIAL_RESEARCH_ITEMS.forEach((item) => {
    const { id, ...rest } = item
    batch.set(doc(db, RESEARCH_COLLECTION, id), rest)
  })

  INITIAL_IDEA_DRAFTS.forEach((draft) => {
    const { id, ...rest } = draft
    batch.set(doc(db, IDEAS_COLLECTION, id), rest)
  })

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
      return 'Firestore 접근 권한이 없습니다. Firebase 콘솔에서 보안 규칙을 게시했는지, 관리자 이메일(kjhnet@gmail.com)이 맞는지 확인해 주세요.'
    default:
      return code
        ? `Firebase 요청 중 오류가 발생했습니다. (${code})`
        : 'Firebase 요청 중 오류가 발생했습니다. 인터넷 연결과 설정을 확인해 주세요.'
  }
}
