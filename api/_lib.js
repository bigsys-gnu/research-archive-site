// Vercel 서버리스 함수들이 함께 쓰는 Firebase 로그인 검증, 연구실 권한 확인, Gemini 호출 도우미입니다.
// 파일 이름이 _로 시작하므로 Vercel이 별도의 API 주소로 공개하지 않습니다.

import { ADMIN_EMAIL, firebaseConfig } from '../src/firebase.js'

const GEMINI_TIMEOUT_MS = 45000

/**
 * Firebase Identity Toolkit REST API로 클라이언트가 보낸 ID 토큰을 검증하고 이메일을 추출합니다.
 */
export async function verifyFirebaseIdToken(idToken) {
  const response = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${firebaseConfig.apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken }),
    },
  )

  if (!response.ok) {
    return null
  }

  const data = await response.json()
  const userInfo = data?.users?.[0]
  if (!userInfo || !userInfo.email || !userInfo.emailVerified) {
    return null
  }

  return {
    email: userInfo.email.trim().toLowerCase(),
    displayName: userInfo.displayName || '',
  }
}

/**
 * 관리자 또는 Firestore lab_members에 등록된 활성 연구원인지 확인합니다.
 */
export async function checkLabAuthorization(email, idToken) {
  if (email === ADMIN_EMAIL.trim().toLowerCase()) {
    return { authorized: true, role: 'admin' }
  }

  const docUrl = `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/(default)/documents/lab_members/${encodeURIComponent(email)}`
  const response = await fetch(docUrl, {
    headers: {
      Authorization: `Bearer ${idToken}`,
    },
  })

  if (!response.ok) {
    return { authorized: false, role: 'visitor' }
  }

  const docData = await response.json()
  const isActive = docData?.fields?.active?.booleanValue === true
  return {
    authorized: isActive,
    role: isActive ? 'member' : 'visitor',
  }
}

/**
 * Authorization 헤더의 토큰으로 로그인과 연구실 권한을 확인합니다.
 * 실패하면 { status, code, error }를, 성공하면 { user, role }을 반환합니다.
 */
export async function authorizeLabRequest(req) {
  const authHeader = req.headers.authorization || ''
  const idToken = authHeader.startsWith('Bearer ')
    ? authHeader.slice(7).trim()
    : ''

  if (!idToken) {
    return {
      status: 401,
      code: 'ai/unauthorized',
      error: 'AI 기능을 사용하려면 연구실 계정으로 로그인해야 합니다.',
    }
  }

  const verifiedUser = await verifyFirebaseIdToken(idToken)
  if (!verifiedUser) {
    return {
      status: 401,
      code: 'ai/invalid-token',
      error: '로그인 인증 정보가 유효하지 않습니다. 다시 로그인해 주세요.',
    }
  }

  const permission = await checkLabAuthorization(verifiedUser.email, idToken)
  if (!permission.authorized) {
    return {
      status: 403,
      code: 'ai/forbidden',
      error:
        '등록된 연구원 또는 관리자만 AI 기능을 사용할 수 있습니다. 관리자에게 연구원 이메일 등록을 요청해 주세요.',
    }
  }

  return { user: verifiedUser, role: permission.role }
}

/**
 * 서버 환경변수의 키로 Gemini를 호출하고 응답 텍스트를 반환합니다.
 * 실패하면 code(ai/upstream-auth, ai/upstream-model, ai/upstream-quota, ai/upstream-server, ai/empty, ai/network)가 붙은 오류를 던집니다.
 */
export async function callGeminiServer({
  apiKey,
  model,
  systemInstruction,
  userPayload,
  temperature,
}) {
  const fail = (code, upstreamStatus) => {
    const error = new Error(code)
    error.code = code
    error.upstreamStatus = upstreamStatus
    return error
  }

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), GEMINI_TIMEOUT_MS)
  let response
  try {
    response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          // 키는 URL에 남지 않도록 헤더로만 전달합니다.
          'x-goog-api-key': apiKey,
        },
        signal: controller.signal,
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemInstruction }] },
          contents: [
            { role: 'user', parts: [{ text: JSON.stringify(userPayload) }] },
          ],
          generationConfig: {
            temperature,
            responseMimeType: 'application/json',
          },
        }),
      },
    )
  } catch {
    throw fail('ai/network')
  } finally {
    clearTimeout(timer)
  }

  if (!response.ok) {
    const status = response.status
    if (status === 400 || status === 401 || status === 403) {
      throw fail('ai/upstream-auth', status)
    }
    if (status === 404) throw fail('ai/upstream-model', status)
    if (status === 429) throw fail('ai/upstream-quota', status)
    throw fail('ai/upstream-server', status)
  }

  let data
  try {
    data = await response.json()
  } catch {
    throw fail('ai/empty')
  }
  const candidate = data?.candidates?.[0]
  if (
    data?.promptFeedback?.blockReason ||
    ['SAFETY', 'PROHIBITED_CONTENT', 'BLOCKLIST'].includes(
      candidate?.finishReason,
    )
  ) {
    throw fail('ai/empty')
  }
  const rawText = (candidate?.content?.parts || [])
    .map((part) => part?.text || '')
    .join('')
  if (!rawText) throw fail('ai/empty')
  return rawText
}
