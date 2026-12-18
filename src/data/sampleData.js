// 연구실 통합 관리(연구 주제, 업무, 미팅, 연구 자료, 논문/초고)의 초기 샘플 데이터와 공통 유틸리티를 정의합니다.

export const RESEARCH_STORAGE_KEY = 'research_archive_items_v1'
export const IDEAS_STORAGE_KEY = 'research_archive_ideas_v1'

export const IDEA_STATUSES = [
  '아이디어',
  '초고 작성 중',
  '발행 준비',
  '투고 준비',
  '심사 중',
  '게재 완료',
]

export const TOPIC_STATUSES = ['계획', '진행 중', '논문 작성', '완료']
export const TASK_STATUSES = ['할 일', '진행 중', '검토 중', '완료']
export const TASK_PRIORITIES = ['높음', '보통', '낮음']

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
    topicId: 'topic-1',
    leadName: '김연구',
    targetVenue: '연구실 기술 블로그',
    isPublic: true,
    createdAt: '2026-12-05T10:00:00.000Z',
    updatedAt: '2026-12-15T18:00:00.000Z',
  },
  {
    id: 'idea-2',
    title: '우리 학과 강의자료를 학습하는 미니 AI 조교 설계 및 평가 논문',
    content:
      '수업 주차별 PDF 요약본과 자주 묻는 질문(FAQ)을 묶어 학생들에게 근거 페이지 번호와 함께 답변해 주는 웹 도구 연구.\n\n검토할 점:\n- 출처 링크를 반드시 함께 보여줄 것\n- 학생 만족도 및 환각률 정량 평가 추가',
    status: '초고 작성 중',
    tags: ['RAG', '에듀테크', '학술논문'],
    sourceRefIds: ['res-2', 'res-4'],
    topicId: 'topic-1',
    leadName: '이석사',
    targetVenue: 'KCC 2027 학술대회',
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
    topicId: 'topic-3',
    leadName: '박학부',
    targetVenue: '신입 연구원 온보딩 가이드',
    isPublic: true,
    createdAt: '2026-12-11T09:15:00.000Z',
    updatedAt: '2026-12-16T14:05:00.000Z',
  },
  {
    id: 'idea-4',
    title: '연구실 미팅 기반 후속 업무 자동 도출 프레임워크 비교 분석',
    content:
      '아카이브에 축적된 미팅 기록과 참고 문헌을 Gemini 모델에 구조화 입력으로 제공했을 때, 연구원별 실행 과제 도출 정확도가 얼마나 향상되는지 비교 실험 초안.',
    status: '투고 준비',
    tags: ['수업설계', 'Gemini', '자동화'],
    sourceRefIds: ['res-2', 'res-4'],
    topicId: 'topic-2',
    leadName: '김연구',
    targetVenue: '정보과학회 논문지',
    isPublic: false,
    createdAt: '2026-12-13T17:00:00.000Z',
    updatedAt: '2026-12-17T08:50:00.000Z',
  },
]

export const INITIAL_RESEARCH_TOPICS = [
  {
    id: 'topic-1',
    title: '강의자료 기반 RAG AI 튜터 고도화 연구',
    description:
      '학과 전공 수업 PDF와 질의응답 이력을 기반으로 출처 기반 답변 정확도를 높이고 실제 수업에서 효과를 검증하는 핵심 과제입니다.',
    leadName: '이석사',
    leadEmail: 'lee.ms@example.com',
    status: '논문 작성',
    progress: 70,
    tags: ['RAG', 'AI교육', '튜터'],
    isPublic: true,
    createdAt: '2026-12-01T09:00:00.000Z',
    updatedAt: '2026-12-17T10:30:00.000Z',
  },
  {
    id: 'topic-2',
    title: '연구실 지식 축적 및 AI 후속업무 도출 시스템',
    description:
      '주간 미팅 회의록과 논문 노트를 통합 저장하고 LLM 분석으로 누락된 실험·후속 과제를 자동 추천하는 연구실 운영 플랫폼입니다.',
    leadName: '김연구',
    leadEmail: 'kjhnet@gmail.com',
    status: '진행 중',
    progress: 55,
    tags: ['Gemini', '연구자동화', '지식그래프'],
    isPublic: true,
    createdAt: '2026-12-03T11:00:00.000Z',
    updatedAt: '2026-12-18T09:15:00.000Z',
  },
  {
    id: 'topic-3',
    title: '신입 연구원 문헌 리뷰 온보딩 표준화',
    description:
      'Zettelkasten 방식과 구조화된 논문 요약 템플릿을 적용해 랩실 구성원이 문헌 리뷰를 일관되게 축적하도록 돕는 프로젝트입니다.',
    leadName: '박학부',
    leadEmail: 'park.ug@example.com',
    status: '계획',
    progress: 25,
    tags: ['연구방법론', '온보딩'],
    isPublic: false,
    createdAt: '2026-12-09T14:00:00.000Z',
    updatedAt: '2026-12-16T15:00:00.000Z',
  },
]

export const INITIAL_LAB_TASKS = [
  {
    id: 'task-1',
    title: 'RAG 답변 환각률 비교 실험 데이터셋 50문항 구축',
    description:
      '전공 강의 1~6주차 PDF에서 핵심 개념 질의 50쌍을 추출하고 정답 페이지 근거를 라벨링합니다.',
    assigneeName: '이석사',
    assigneeEmail: 'lee.ms@example.com',
    topicId: 'topic-1',
    meetingId: 'meet-1',
    priority: '높음',
    status: '진행 중',
    dueDate: '2026-12-24',
    source: 'manual',
    isPublic: true,
    createdAt: '2026-12-12T10:00:00.000Z',
    updatedAt: '2026-12-17T16:20:00.000Z',
  },
  {
    id: 'task-2',
    title: 'KCC 학술대회 관련 연구(Related Work) 섹션 초안 작성',
    description:
      '저장된 Transformer·RAG 핵심 논문 2건을 인용해 2장 관련 연구 문단을 완성합니다.',
    assigneeName: '이석사',
    assigneeEmail: 'lee.ms@example.com',
    topicId: 'topic-1',
    meetingId: 'meet-1',
    priority: '보통',
    status: '검토 중',
    dueDate: '2026-12-28',
    source: 'manual',
    isPublic: false,
    createdAt: '2026-12-13T11:30:00.000Z',
    updatedAt: '2026-12-17T17:10:00.000Z',
  },
  {
    id: 'task-3',
    title: '미팅 기록 기반 AI 프롬프트 JSON 출력 안정성 테스트',
    description:
      'Gemini 2.5 Flash 응답에서 누락 필드 없이 후속 업무 배열이 반환되는지 케이스별 검증합니다.',
    assigneeName: '김연구',
    assigneeEmail: 'kjhnet@gmail.com',
    topicId: 'topic-2',
    meetingId: 'meet-2',
    priority: '높음',
    status: '진행 중',
    dueDate: '2026-12-22',
    source: 'manual',
    isPublic: false,
    createdAt: '2026-12-15T09:00:00.000Z',
    updatedAt: '2026-12-18T11:00:00.000Z',
  },
  {
    id: 'task-4',
    title: '문헌 요약 템플릿 가이드 문서 초안 정리',
    description:
      '신입 연구원이 논문을 읽고 3줄 요약과 핵심 질문을 남길 수 있는 작성 예시를 정리합니다.',
    assigneeName: '박학부',
    assigneeEmail: 'park.ug@example.com',
    topicId: 'topic-3',
    meetingId: '',
    priority: '낮음',
    status: '할 일',
    dueDate: '2026-12-30',
    source: 'manual',
    isPublic: true,
    createdAt: '2026-12-16T13:20:00.000Z',
    updatedAt: '2026-12-16T13:20:00.000Z',
  },
]

export const INITIAL_LAB_MEETINGS = [
  {
    id: 'meet-1',
    title: '12월 2주차 RAG AI 튜터 실험 설계 정기 미팅',
    meetingDate: '2026-12-12',
    topicId: 'topic-1',
    participants: ['지도교수', '이석사', '김연구'],
    summary:
      '강의자료 청킹(Chunking) 크기별 검색 정확도 차이를 점검했고, 정성 평가 외에 환각률(Hallucination Rate) 정량 지표가 반드시 필요하다는 의견이 모였습니다.',
    decisions:
      '1) 1~6주차 강의 PDF 기준 50개 평가 문항 셋을 우선 구축하기로 결정\n2) 논문 관련 연구 섹션은 연말 전 1차 리뷰 진행',
    actionItemsText:
      '- 이석사: 50문항 평가 데이터셋 구축 및 기준선 측정\n- 김연구: 평가 루브릭 검토 및 학술대회 템플릿 공유',
    isPublic: true,
    createdAt: '2026-12-12T15:00:00.000Z',
    updatedAt: '2026-12-12T15:30:00.000Z',
  },
  {
    id: 'meet-2',
    title: '연구실 통합 플랫폼 보안 및 AI 연동 아키텍처 회의',
    meetingDate: '2026-12-16',
    topicId: 'topic-2',
    participants: ['지도교수', '김연구', '박학부'],
    summary:
      '미공개 연구자료와 API 키 유출을 방지하기 위해 브라우저에 키를 두지 않고 Vercel 서버리스 함수에서 Gemini API를 호출하는 구조를 채택하기로 논의했습니다.',
    decisions:
      '1) 관리자(PI) + 등록된 연구원 + 외부 방문자 3단계 권한 분리 적용\n2) AI 분석 결과는 연구실 내부 전용(ai_reports)으로만 보관',
    actionItemsText:
      '- 김연구: Vercel API 프록시 구현 및 Firebase 토큰 검증 테스트\n- 박학부: 신입 연구원 문헌 리뷰 가이드 초안 작성',
    isPublic: false,
    createdAt: '2026-12-16T16:00:00.000Z',
    updatedAt: '2026-12-16T16:45:00.000Z',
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
  if (Number.isNaN(date.getTime())) return String(isoString)
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}.${month}.${day}`
}
