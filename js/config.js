/* 소리블룸 설정 */
const SB_VER = '11';   // 정적 자산 캐시 버스터(index.html ?v= 와 sw.js VERSION 과 함께 올릴 것)

/* Supabase(공유 프로젝트: 키토냉장고·핏메이트·알말카와 동일) — 비어 있으면 로컬 저장만 */
const SUPABASE_CONFIG = {
  url: 'https://wzlapxdnfhgapheuuqnl.supabase.co',
  anonKey: 'sb_publishable_I7P96pUCMlS9eGv_uGdRfg_Etx_0ooc',
  childTable: 'soribloom_child',
  resultTable: 'soribloom_result',
};

const BRAND = { name: '소리블룸', en: 'SoriBloom', emoji: '🌱' };

/* 선생님 화면 보호: 서버 함수가 '선생님 열쇠'를 확인한다(supabase/schema.sql). 열쇠는 private/teacher-key.txt */
/* 보호 SQL 실행 전에만 쓰는 열쇠 확인값(긴 무작위 열쇠의 SHA-256이라 되돌려 알아낼 수 없음) */
const TEACHER_KEY_HASH = 'eb99dbd5f891b739c2ee3beadfab3c90bb3dfcb21e86cadbc3c415f3f83b334e';

/* 연습 기본값 */
const SB_DEFAULTS = { n: 10, retry: true, showText: true, showJamo: true };
