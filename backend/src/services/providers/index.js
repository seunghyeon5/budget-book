const mockProvider = require('./mock_provider');
const codefProvider = require('./codef_provider');

// financial_accounts.provider 값으로 구현체를 고름
// 컨트롤러는 어떤 구현인지 몰라도 같은 함수로 연결과 동기화를 할 수 있음
const PROVIDERS = { mock: mockProvider, codef: codefProvider };

function getProvider(name) {
  const provider = PROVIDERS[name];
  if (!provider) throw new Error(`지원하지 않는 provider입니다: ${name}`);
  return provider;
}

module.exports = { getProvider };
