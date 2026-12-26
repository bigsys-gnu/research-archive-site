// Vercel 서버리스 함수: 로그인한 관리자·활성 연구원의 요청을 확인한 뒤 서버 환경변수의 Gemini 키로
// AI 초고 생성(task: 'draft')과 미팅 메모 정리(task: 'meeting')를 수행합니다.

import {
  buildDraftPrompt,
  buildMeetingPrompt,
  GEMINI_MODEL,
  parseDraftResult,
  parseMeetingResult,
} from '../src/services/aiPrompts.js'
import { authorizeLabRequest, callGeminiServer } from './_lib.js'

const UPSTREAM_STATUS = {
  'ai/upstream-auth': 502,
  'ai/upstream-model': 502,
  'ai/upstream-quota': 429,
  'ai/upstream-server': 502,
  'ai/empty': 502,
  'ai/network': 504,
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({
      code: 'ai/method',
      error: '허용되지 않은 요청 방식입니다. POST 요청만 지원합니다.',
    })
  }

  const geminiApiKey = process.env.GEMINI_API_KEY
  const model = process.env.GEMINI_MODEL || GEMINI_MODEL
  if (!geminiApiKey) {
    return res.status(503).json({
      code: 'ai/missing-api-key',
      error:
        '서버에 Gemini API 키가 아직 등록되지 않았습니다. 관리자가 Vercel → Settings → Environment Variables에 GEMINI_API_KEY를 등록한 뒤 재배포해야 합니다.',
    })
  }

  try {
    const auth = await authorizeLabRequest(req)
    if (auth.status) {
      return res
        .status(auth.status)
        .json({ code: auth.code, error: auth.error })
    }

    let body = req.body
    if (typeof body === 'string') {
      try {
        body = JSON.parse(body)
      } catch {
        body = null
      }
    }
    const task = body?.task
    const input = body?.input || {}

    let prompt
    let parse
    if (task === 'draft') {
      prompt = buildDraftPrompt(input)
      parse = (raw) => parseDraftResult(raw)
    } else if (task === 'meeting') {
      prompt = buildMeetingPrompt(input)
      parse = (raw) => parseMeetingResult(raw, prompt.baseDate)
    } else {
      return res.status(400).json({
        code: 'ai/invalid-input',
        error: '알 수 없는 AI 요청입니다.',
      })
    }

    const rawText = await callGeminiServer({
      apiKey: geminiApiKey,
      model,
      systemInstruction: prompt.systemInstruction,
      userPayload: prompt.userPayload,
      temperature: prompt.temperature,
    })

    return res.status(200).json({
      ok: true,
      model,
      requestedBy: auth.user.email,
      result: parse(rawText),
    })
  } catch (error) {
    if (error?.code === 'invalid-input') {
      return res
        .status(400)
        .json({ code: 'ai/invalid-input', error: error.message })
    }
    if (error?.code === 'empty') {
      return res.status(502).json({ code: 'ai/empty', error: error.message })
    }
    if (UPSTREAM_STATUS[error?.code]) {
      return res.status(UPSTREAM_STATUS[error.code]).json({
        code: error.code,
        model,
        upstreamStatus: error.upstreamStatus || null,
      })
    }
    return res.status(500).json({
      code: 'ai/server-error',
      error: 'AI 요청을 처리하는 중 서버 오류가 발생했습니다.',
    })
  }
}
