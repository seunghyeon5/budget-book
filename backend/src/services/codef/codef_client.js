const crypto = require('crypto');
const { codefConfig } = require('../../../config/env');

// 공식 SDK(easycodef-node)는 취약점이 있는 request 라이브러리에 의존해서 쓰지 않고
// SDK와 같은 방식(토큰 발급, URL 인코딩된 JSON 본문)으로 내장 fetch를 사용해 직접 호출함
const OAUTH_URL = 'https://oauth.codef.io/oauth/token';
const DOMAINS = {
  API: 'https://api.codef.io',
  DEMO: 'https://development.codef.io',
  SANDBOX: 'https://sandbox.codef.io'
};
// 공식 SDK에 공개되어 있는 샌드박스 전용 키 (고정 테스트 데이터만 응답함)
const SANDBOX_CLIENT = {
  clientId: 'ef27cfaa-10c1-4470-adac-60ba476273f9',
  clientSecret: '83160c33-9045-4915-86d8-809473cdf5c3'
};
const SUCCESS_CODE = 'CF-00000';

// 토큰은 약 1주일 유효하므로 메모리에 보관해서 재사용함
let cachedToken = null;

// CODEF 응답 오류를 컨트롤러에서 구분할 수 있게 별도 에러로 만듦
class CodefError extends Error {
  constructor(message, code, extraMessage) {
    super(message);
    this.name = 'CodefError';
    this.code = code;
    this.extraMessage = extraMessage;
  }
}

function getServiceType() {
  return DOMAINS[codefConfig.serviceType] ? codefConfig.serviceType : 'SANDBOX';
}

function getClient() {
  if (getServiceType() === 'SANDBOX' && !codefConfig.clientId) return SANDBOX_CLIENT;
  return { clientId: codefConfig.clientId, clientSecret: codefConfig.clientSecret };
}

// CODEF 기능을 쓸 수 있는 설정인지 확인함
// 샌드박스는 키 없이도 되고, 데모와 정식은 키와 공개키가 모두 있어야 함
function isConfigured() {
  if (getServiceType() === 'SANDBOX') return true;
  return Boolean(codefConfig.clientId && codefConfig.clientSecret && codefConfig.publicKey);
}

// 카드사 비밀번호를 CODEF 공개키로 암호화함 (CODEF는 암호화된 비밀번호만 받음)
function encryptPassword(plainText) {
  if (!codefConfig.publicKey) {
    // 샌드박스는 비밀번호를 검사하지 않으므로 공개키가 없으면 입력값을 그대로 보냄
    if (getServiceType() === 'SANDBOX') return plainText;
    throw new CodefError('CODEF 공개키가 설정되지 않았어요.', 'CONFIG');
  }
  const key = `-----BEGIN PUBLIC KEY-----\n${codefConfig.publicKey}\n-----END PUBLIC KEY-----`;
  return crypto
    .publicEncrypt({ key, padding: crypto.constants.RSA_PKCS1_PADDING }, Buffer.from(plainText))
    .toString('base64');
}

async function requestToken() {
  const { clientId, clientSecret } = getClient();
  const response = await fetch(OAUTH_URL, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/x-www-form-urlencoded',
      Authorization: `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString('base64')}`
    },
    body: 'grant_type=client_credentials&scope=read'
  });
  if (!response.ok) throw new CodefError(`CODEF 토큰 발급에 실패했어요. (HTTP ${response.status})`, 'TOKEN');
  const data = await response.json();
  // 만료 1시간 전에 새로 받도록 여유를 둠
  cachedToken = { value: data.access_token, expiresAt: Date.now() + (Number(data.expires_in || 604800) - 3600) * 1000 };
  return cachedToken.value;
}

async function getToken() {
  if (cachedToken && cachedToken.expiresAt > Date.now()) return cachedToken.value;
  return requestToken();
}

// CODEF는 응답 본문을 URL 인코딩해서 보내므로 디코딩 후 JSON으로 바꿈
function decodeBody(text) {
  try { return JSON.parse(decodeURIComponent(text.replace(/\+/g, ' '))); }
  catch { return JSON.parse(text); }
}

// CODEF API를 호출하고 성공하면 data만 반환함
async function request(path, params, { retried = false } = {}) {
  const token = await getToken();
  const response = await fetch(`${DOMAINS[getServiceType()]}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    // 공식 SDK와 같이 JSON 문자열을 URL 인코딩해서 보냄
    body: encodeURIComponent(JSON.stringify(params))
  });
  const text = await response.text();

  // 토큰이 만료되었으면 한 번만 새로 받아서 다시 요청함
  if (response.status === 401 && !retried) {
    cachedToken = null;
    return request(path, params, { retried: true });
  }
  if (!response.ok) throw new CodefError(`CODEF 요청에 실패했어요. (HTTP ${response.status})`, `HTTP_${response.status}`);

  const body = decodeBody(text);
  const result = body.result || {};
  if (result.code !== SUCCESS_CODE) {
    throw new CodefError(result.message || 'CODEF 요청에 실패했어요.', result.code, result.extraMessage);
  }
  return body.data;
}

module.exports = { request, encryptPassword, isConfigured, getServiceType, CodefError };
