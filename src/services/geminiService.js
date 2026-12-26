// 로그인한 관리자·연구원의 Firebase 토큰과 함께 Vercel 서버(/api/generate)에 AI 초고 생성과 미팅 메모 정리를 요청합니다.
// Gemini API 키는 서버 환경변수(GEMINI_API_KEY)에만 있으며 브라우저에는 저장하지 않습니다.

import { auth } from '../firebase'
import { GEMINI_MODEL, GENERATION_MODES, todayString } from './aiPrompts'

export { GEMINI_MODEL, GENERATION_MODES, todayString }

const REQUEST_TIMEOUT_MS = 60000

// 예전 버전에서 관리자 브라우저에 저장하던 키 이름입니다. 남아 있으면 지웁니다.
const LEGACY_KEY_STORAGE = 'research_archive_gemini_api_key'

export const ERROR_MESSAGES = {
  login: 'AI 기능을 사용하려면 연구실 계정으로 로그인해 주세요.',
  forbidden:
    '등록된 연구원 또는 관리자만 AI 기능을 사용할 수 있습니다. 관리자에게 연구원 이메일 등록을 요청해 주세요.',
  missingServerKey:
    '서버에 Gemini API 키가 아직 등록되지 않았습니다. 관리자가 Vercel 설정에 GEMINI_API_KEY를 등록해야 사용할 수 있습니다.',
  auth: '서버에 등록된 Gemini API 키가 올바르지 않거나 사용 권한이 없습니다. 관리자가 Google AI Studio에서 키를 다시 확인해 Vercel에 등록해야 합니다.',
  model: `현재 API 키 또는 지역에서 ${GEMINI_MODEL} 모델을 호출할 수 없습니다. 관리자가 모델 접근 권한이나 AI Studio 안내를 확인해 주세요.`,
  quota:
    '무료 호출 한도를 잠시 초과했습니다. 1분 정도 기다린 뒤 다시 시도해 주세요.',
  network:
    '인터넷 연결이 불안정하거나 브라우저에서 요청이 차단되었습니다. 네트워크 상태를 확인하고 다시 시도해 주세요.',
  empty:
    '이 주제로는 결과를 생성하지 못했습니다. 질문 표현을 조금 바꿔 다시 시도해 주세요.',
  server: 'AI 서버에 일시적인 문제가 있습니다. 잠시 후 다시 시도해 주세요.',
  noServer:
    'AI 서버(/api/generate)에 연결할 수 없습니다. 배포된 사이트 주소에서 다시 시도해 주세요.',
}

const CODE_TO_MESSAGE = {
  'ai/unauthorized': 'login',
  'ai/invalid-token': 'login',
  'ai/forbidden': 'forbidden',
  'ai/missing-api-key': 'missingServerKey',
  'ai/upstream-auth': 'auth',
  'ai/upstream-model': 'model',
  'ai/upstream-quota': 'quota',
  'ai/upstream-server': 'server',
  'ai/network': 'network',
  'ai/empty': 'empty',
}

function aiClientError(code, message) {
  const error = new Error(message)
  error.code = code
  return error
}

/**
 * 예전 버전이 브라우저 localStorage에 남긴 Gemini 키를 지웁니다. 시크릿 모드 등에서 실패해도 무시합니다.
 */
export function clearLegacyBrowserKey() {
  try {
    window.localStorage.removeItem(LEGACY_KEY_STORAGE)
  } catch {
    // 저장소를 쓸 수 없는 환경이면 지울 것도 없습니다.
  }
}

/**
 * 로그인 토큰과 함께 /api/generate를 호출하고 결과를 반환합니다.
 */
async function requestAi(task, input) {
  const currentUser = auth.currentUser
  if (!currentUser) throw aiClientError('login', ERROR_MESSAGES.login)

  let idToken
  try {
    idToken = await currentUser.getIdToken()
  } catch {
    throw aiClientError('login', ERROR_MESSAGES.login)
  }

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)
  let response
  try {
    response = await fetch('/api/generate', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      signal: controller.signal,
      body: JSON.stringify({ task, input }),
    })
  } catch {
    // Failed to fetch, 시간 초과(AbortError) 등 네트워크 계열 오류
    throw aiClientError('network', ERROR_MESSAGES.network)
  } finally {
    clearTimeout(timer)
  }

  const contentType = response.headers.get('content-type') || ''
  if (!contentType.includes('application/json')) {
    throw aiClientError('noServer', ERROR_MESSAGES.noServer)
  }

  let data
  try {
    data = await response.json()
  } catch {
    throw aiClientError('server', ERROR_MESSAGES.server)
  }

  if (!response.ok) {
    const key = CODE_TO_MESSAGE[data?.code]
    if (data?.code === 'ai/invalid-input' && data?.error) {
      throw aiClientError('invalid-input', data.error)
    }
    throw aiClientError(
      key || 'server',
      key ? ERROR_MESSAGES[key] : data?.error || ERROR_MESSAGES.server,
    )
  }
  return data.result
}

/**
 * 연구 아이디어·초고를 생성합니다.
 * references: [{ title, summary }] 형태의 참고 연구 자료(최대 3개)
 */
export async function generateResearchDraft({
  topic,
  mode = 'ideas',
  references = [],
}) {
  if (!String(topic || '').trim()) {
    throw aiClientError('invalid-input', '주제 또는 메모를 입력해 주세요.')
  }
  return requestAi('draft', { topic, mode, references })
}

/**
 * 미팅 메모를 미팅 기록(제목·요약·결정 사항·참석자)과 후속 업무 목록으로 정리합니다.
 */
export async function extractMeetingTasks({
  memo,
  meetingDate,
  members = [],
  topics = [],
}) {
  if (!String(memo || '').trim()) {
    throw aiClientError('invalid-input', '미팅 메모를 붙여넣어 주세요.')
  }
  return requestAi('meeting', {
    memo,
    meetingDate,
    members,
    topics: topics.map((t) => ({ title: t.title })),
  })
}
