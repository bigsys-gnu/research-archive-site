// 연구 자료와 콘텐츠 아이디어의 초기 샘플 데이터 및 로컬 저장소 도우미를 정의합니다.

export const RESEARCH_STORAGE_KEY = 'research_archive_items_v1'
export const IDEAS_STORAGE_KEY = 'research_archive_ideas_v1'

export const IDEA_STATUSES = ['아이디어', '초고 작성 중', '발행 준비']

export const INITIAL_RESEARCH_ITEMS = [
  {
    id: 'res-1',
    title: 'Attention Is All You Need (Transformer 원 논문)',
    summary:
      '순환 신경망(RNN) 없이 어텐션 메커니즘만으로 시퀀스 데이터를 처리하는 트랜스포머 아키텍처를 제안한 핵심 논문입니다. 병렬 학습 효율과 장거리 문맥 이해의 기초를 정리할 때 참고합니다.',
    tags: ['딥러닝', 'Transformer', 'NLP'],
    externalUrl: 'https://arxiv.org/abs/1706.03762',
    isPublic: true,
    createdAt: '2026-12-01T09:00:00.000Z',
    updatedAt: '2026-12-10T14:30:00.000Z',
  },
  {
    id: 'res-2',
    title: '검색 증강 생성(RAG) 기반 교육용 튜터 설계 사례',
    summary:
      '강의 PDF와 수업 노트를 벡터 검색으로 연결해 환각(Hallucination)을 줄이는 실습형 AI 튜터 아키텍처 정리 자료입니다. 수업용 데모 구조 설계에 유용합니다.',
    tags: ['RAG', 'AI교육', '아키텍처'],
    externalUrl: 'https://arxiv.org/abs/2005.11401',
    isPublic: true,
    createdAt: '2026-12-04T11:20:00.000Z',
    updatedAt: '2026-12-12T16:15:00.000Z',
  },
  {
    id: 'res-3',
    title: '연구 노트 정리용 Zettelkasten 메모 원칙 요약',
    summary:
      '한 장의 메모에는 하나의 핵심 개념만 담고, 기존 노트와 연결 고리를 명시해 지식을 복리로 축적하는 글쓰기·연구 관리 방법론입니다.',
    tags: ['연구방법론', '지식관리', '글쓰기'],
    externalUrl: 'https://zettelkasten.de/introduction/',
    isPublic: false,
    createdAt: '2026-12-07T08:45:00.000Z',
    updatedAt: '2026-12-14T10:00:00.000Z',
  },
  {
    id: 'res-4',
    title: 'Google Gemini API 프롬프트 엔지니어링 공식 가이드',
    summary:
      '역할 부여, 구조화된 출력(JSON), 퓨샷(Few-shot) 예시 작성법 등 4교시에 Gemini 모델을 연결할 때 바로 적용할 수 있는 실전 가이드입니다.',
    tags: ['Gemini', '프롬프트', 'API'],
    externalUrl: 'https://ai.google.dev/gemini-api/docs/prompting-strategies',
    isPublic: true,
    createdAt: '2026-12-10T13:10:00.000Z',
    updatedAt: '2026-12-16T09:20:00.000Z',
  },
]

export const INITIAL_IDEA_DRAFTS = [
  {
    id: 'idea-1',
    title: '비전공자를 위한 "트랜스포머가 글을 이해하는 방식" 쉽게 풀기',
    content:
      '핵심 비유: 도서관에서 모든 책의 목차를 한눈에 펼쳐두고 관련 있는 단어끼리 형광펜으로 연결하는 과정으로 설명하기.\n\n구성 초안:\n1. 기존 방식(순서대로 읽기)의 한계\n2. 셀프 어텐션의 직관적 그림 예시\n3. 오늘날 우리가 쓰는 AI 챗봇과의 연결점',
    status: '발행 준비',
    tags: ['뉴스레터', 'AI입문', 'Transformer'],
    sourceRefIds: ['res-1'],
    isPublic: true,
    createdAt: '2026-12-05T10:00:00.000Z',
    updatedAt: '2026-12-15T18:00:00.000Z',
  },
  {
    id: 'idea-2',
    title: '우리 학과 강의자료를 학습하는 미니 AI 조교 기획안',
    content:
      '수업 주차별 PDF 요약본과 자주 묻는 질문(FAQ)을 묶어 학생들에게 근거 페이지 번호와 함께 답변해 주는 웹 도구 아이디어.\n\n검토할 점:\n- 출처 링크를 반드시 함께 보여줄 것\n- 오답 가능성 안내 문구 고정 배치',
    status: '초고 작성 중',
    tags: ['RAG', '에듀테크', '프로젝트'],
    sourceRefIds: ['res-2', 'res-4'],
    isPublic: false,
    createdAt: '2026-12-08T15:30:00.000Z',
    updatedAt: '2026-12-16T11:40:00.000Z',
  },
  {
    id: 'idea-3',
    title: '논문 읽고 그냥 덮지 않기: 3줄 요약 + 1개 질문 루틴',
    content:
      '논문을 읽을 때마다 파일만 쌓이는 문제를 막기 위해,\n- 오늘 읽은 논문의 핵심 주장 3줄\n- 내 연구나 수업에 써먹을 포인트 1가지\n- 다음 글감으로 연결할 태그 2개\n를 아카이브에 바로 기록하는 습관 콘텐츠.',
    status: '아이디어',
    tags: ['연구습관', '아카이브', '블로그'],
    sourceRefIds: ['res-3'],
    isPublic: true,
    createdAt: '2026-12-11T09:15:00.000Z',
    updatedAt: '2026-12-16T14:05:00.000Z',
  },
  {
    id: 'idea-4',
    title: '4교시 실습 시나리오: 저장된 연구 자료 2개로 블로그 초고 뽑기',
    content:
      '아카이브에 저장한 연구 자료 카드를 선택하면 Gemini가 서론-본론-결론 구조의 초안을 만들어 주는 워크플로우 설계 메모.\n\n먼저 1~2교시에는 수동으로 글감을 적고, 3교시 로그인 연결 후 4교시에 자동 생성 버튼을 활성화한다.',
    status: '초고 작성 중',
    tags: ['수업설계', 'Gemini', '자동화'],
    sourceRefIds: ['res-2', 'res-4'],
    isPublic: false,
    createdAt: '2026-12-13T17:00:00.000Z',
    updatedAt: '2026-12-17T08:50:00.000Z',
  },
]

/**
 * 외부 URL이 http:// 또는 https://로 시작하는 안전한 링크인지 확인합니다.
 */
export function isSafeExternalUrl(url) {
  if (typeof url !== 'string') return false
  const trimmed = url.trim()
  if (!trimmed) return false
  if (!/^https?:\/\//i.test(trimmed)) return false
  try {
    const parsed = new URL(trimmed)
    return parsed.protocol === 'http:' || parsed.protocol === 'https:'
  } catch {
    return false
  }
}

/**
 * localStorage에서 저장된 배열 데이터를 안전하게 불러옵니다.
 */
export function loadStoredList(storageKey, fallbackItems) {
  try {
    const raw = window.localStorage.getItem(storageKey)
    if (!raw) return fallbackItems
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : fallbackItems
  } catch {
    return fallbackItems
  }
}

/**
 * localStorage에 배열 데이터를 JSON 문자열로 저장합니다.
 */
export function saveStoredList(storageKey, items) {
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(items))
  } catch {
    // 브라우저 저장 공간이 가득 차거나 차단된 경우에도 화면 동작은 유지합니다.
  }
}

/**
 * ISO 날짜 문자열을 읽기 쉬운 한국어 날짜 형식으로 변환합니다.
 */
export function formatDate(isoString) {
  if (!isoString) return ''
  const date = new Date(isoString)
  if (Number.isNaN(date.getTime())) return ''
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}.${month}.${day}`
}
