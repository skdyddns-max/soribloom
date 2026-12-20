/* 소리블룸 대립쌍 데이터
 * kind: 'jong'(종성 유무) | 'cho'(초성 대립)
 * group: 종성 자음 또는 초성 오류 유형
 * 각 단어: w(표기) · img(파일명, img/ 아래 png) · emoji(그림 없을 때 임시) · prompt(실사 이미지 생성 프롬프트)
 */
window.SB_GROUPS = {
  syl: [
    { id: 'big', label: '낱말 변별 (소리가 많이 다른 말)', desc: '소/코끼리 · 배/비행기 · 코/무지개 · 비/소방차 · 사과/이불 · 오리/배추' },
    { id: 'len', label: '음절 수 변별 (짧은 말 vs 긴 말)', desc: '배/배추 · 코/코끼리 · 소/소방차 · 사/사과 · 오/오리 · 이/이불 · 무/무지개 · 비/비행기' },
    { id: 'cnt', label: '음절 세기 (손뼉 몇 번?)', desc: '1음절 소·배·코·비 · 2음절 사과·오리·배추·이불 · 3음절 코끼리·무지개·비행기·소방차' },
    { id: 'vow', label: '모음 변별 (첫 소리 같고 모음만 다름)', desc: '소/새 · 비/배 · 코/키 · 이/오 · 사/소' },
  ],
  jong: [
    { id: 'k',  label: 'ㄱ 받침', desc: '무/묵 · 구/국 · 새/색' },
    { id: 'n',  label: 'ㄴ 받침', desc: '소/손 · 사/산 · 무/문' },
    { id: 't',  label: 'ㄷ 계열 받침(ㅅ·ㅌ)', desc: '오/옷 · 비/빗 · 소/솥 · 파/팥' },
    { id: 'l',  label: 'ㄹ 받침', desc: '소/솔 · 무/물 · 파/팔 · 구/굴 · 사/살 · 이/일 · 벼/별 · 나무/나물' },
    { id: 'm',  label: 'ㅁ 받침', desc: '배/뱀 · 소/솜 · 사/삼' },
    { id: 'p',  label: 'ㅂ 받침', desc: '이/입 · 사/삽' },
    { id: 'ng', label: 'ㅇ 받침', desc: '코/콩 · 사/상 · 벼/병' },
    { id: 'jong2', label: '받침 유무 2음절', desc: '바지/반지 · 아기/악기 · 고기/공기 · 바다/바닥 · 나무/나물' },
    { id: 'lc', label: 'ㄹ 받침 vs 다른 받침 (종성 간 대립)', desc: '물/문 · 굴/국 · 살/산·삼·삽 · 솔/손·솜·솥 · 팔/팥 · 별/병 · 일/입 · 달/담 · 발/밥 · 돌/돈 · 줄/죽 · 둘/둑 · 탈/탕' },
    { id: 'cc', label: '받침끼리 대립 (ㄹ 제외)', desc: '산/삼/삽/상 · 손/솜/솥 · 밥/방 · 문/묵 · 밤/밥 · 짐/집' },
  ],
  cho: [
    { id: 'front', label: '연구개음 전방화 (ㄱ·ㅋ → ㄷ·ㅌ)', desc: '굴/둘 · 감/담 · 콩/통 · 칼/탈' },
    { id: 'stop',  label: '마찰음 파열음화 (ㅅ → ㄷ·ㅌ)', desc: '솔/돌 · 손/돈 · 상/탕' },
    { id: 'jd',    label: 'ㅈ / ㄷ 변별 (파찰음 파열음화)', desc: '줄/둘 · 잠/담 · 잼/댐 · 쥐/뒤 · 조끼/도끼 · 자리/다리 · 장구/당구' },
    { id: 'jd2',   label: 'ㅈ / ㄷ 심화 (동사·형용사·죽/둑)', desc: '졸려요/돌려요 · 줘요/둬요 · 재요/대요 · 죽/둑' },
    { id: 'affr',  label: 'ㅈ / ㅊ 대립', desc: '자/차 · 종/총' },
    { id: 'jjc1',  label: 'ㅈ·ㅉ·ㅊ 1음절 (평음·경음·격음)', desc: '짐/찜/침 · 자/차 · 종/총 · 집/칩' },
    { id: 'jjc2',  label: 'ㅈ·ㅉ·ㅊ 2음절', desc: '자요/짜요/차요 · 줘요/춰요 · 쪄요/쳐요' },
    { id: 'jjc3',  label: 'ㅈ·ㅉ·ㅊ 3음절', desc: '주워요/추워요 · 지워요/치워요 · 질러요/찔러요 · 좋아요/쪼아요' },
    { id: 'asp',   label: '기식·긴장 대립', desc: '불/풀 · 발/팔 · 달/딸 · 굴/꿀 · 방/빵 · 살/쌀' },
  ],
};

const P = 'Realistic studio photograph, single subject centered, plain soft white background, bright even lighting, high detail, no text, no watermark, square 1:1: ';
window.SB_WORDS = {
  '무': { img: 'mu',    emoji: '🥬', prompt: P + 'one whole fresh Korean white radish (mu) with green leaves' },
  '묵': { img: 'muk',   emoji: '🟫', prompt: P + 'a block of Korean acorn jelly (dotorimuk), cut into cubes on a small white plate' },
  '구': { img: 'gu',    emoji: '9',  number: 9 },
  '국': { img: 'guk',   emoji: '🍲', prompt: P + 'a bowl of Korean clear soup (guk) with steam, spoon beside it' },
  '새': { img: 'sae',   emoji: '🐦', prompt: P + 'a small cute sparrow bird perched on a branch' },
  '색': { img: 'saek',  emoji: '🖍️', prompt: P + 'a fan of colorful crayons in rainbow colors' },
  '소': { img: 'so',    emoji: '🐄', prompt: P + 'a friendly Korean brown cow (hanwoo) standing, full body' },
  '손': { img: 'son',   emoji: '✋', prompt: P + "a child's open hand, palm facing camera" },
  '사': { img: 'sa',    emoji: '4',  number: 4 },
  '산': { img: 'san',   emoji: '⛰️', prompt: P + 'a green mountain with a peak under a clear blue sky' },
  '문': { img: 'mun',   emoji: '🚪', prompt: P + 'a wooden front door with a round handle, closed' },
  '오': { img: 'o',     emoji: '5',  number: 5 },
  '옷': { img: 'ot',    emoji: '👕', prompt: P + "a folded child's yellow t-shirt and blue pants" },
  '비': { img: 'bi',    emoji: '🌧️', prompt: P + 'rain falling with raindrops and a small puddle, gray sky, an umbrella' },
  '빗': { img: 'bit',   emoji: '🪮', prompt: P + 'a pink plastic hair comb' },
  '솥': { img: 'sot',   emoji: '🫕', prompt: P + 'a traditional Korean black iron cauldron pot (gamasot) with lid' },
  '파': { img: 'pa',    emoji: '🧅', prompt: P + 'a bunch of fresh green onions (scallions)' },
  '팥': { img: 'pat',   emoji: '🫘', prompt: P + 'a small pile of dried red adzuki beans' },
  '솔': { img: 'sol',   emoji: '🧹', prompt: P + 'a wooden scrub brush with bristles' },
  '물': { img: 'mul',   emoji: '💧', prompt: P + 'a clear glass of water with a splash' },
  '팔': { img: 'pal',   emoji: '💪', prompt: P + "a child's bare arm stretched out, from shoulder to hand" },
  '굴': { img: 'gul',   emoji: '🦪', prompt: P + 'fresh oysters in open shells on ice' },
  '배': { img: 'bae',   emoji: '🍐', prompt: P + 'one whole Korean pear, round and golden' },
  '뱀': { img: 'baem',  emoji: '🐍', prompt: P + 'a green snake coiled, friendly looking' },
  '솜': { img: 'som',   emoji: '☁️', prompt: P + 'a fluffy ball of white cotton' },
  '삼': { img: 'sam',   emoji: '3',  number: 3 },
  '밥': { img: 'bap',   emoji: '🍚', prompt: P + 'a bowl of steamed white rice with chopsticks' },
  '이': { img: 'i',     emoji: '🦷', prompt: P + "a child's smiling mouth showing white teeth, close-up" },
  '입': { img: 'ip',    emoji: '👄', prompt: P + "a child's closed lips, close-up of the mouth" },
  '삽': { img: 'sap',   emoji: '🪏', prompt: P + 'a garden shovel with a wooden handle' },
  '코': { img: 'ko',    emoji: '👃', prompt: P + "a child's nose, close-up of the face center" },
  '콩': { img: 'kong',  emoji: '🫛', prompt: P + 'a small pile of yellow soybeans' },
  '상': { img: 'sang',  emoji: '🪑', prompt: P + 'a traditional Korean low wooden dining table (sang)' },
  '벼': { img: 'byeo',  emoji: '🌾', prompt: P + 'golden rice plants (rice stalks with grain heads) in a field' },
  '병': { img: 'byeong', emoji: '🍾', prompt: P + 'a clear glass bottle with a cap' },
  '둘': { img: 'dul',   emoji: '2',  number: 2 },
  '감': { img: 'gam',   emoji: '🍊', prompt: P + 'one ripe orange persimmon with leaf' },
  '담': { img: 'dam',   emoji: '🧱', prompt: P + 'a traditional Korean stone wall (doldam) in a garden' },
  '통': { img: 'tong',  emoji: '🪣', prompt: P + 'a blue plastic bucket' },
  '칼': { img: 'kal',   emoji: '🔪', prompt: P + 'a kitchen knife with a wooden handle lying flat' },
  '탈': { img: 'tal',   emoji: '🎭', prompt: P + 'a traditional Korean wooden mask (hahoe tal), smiling' },
  '돌': { img: 'dol',   emoji: '🪨', prompt: P + 'a smooth gray round stone' },
  '돈': { img: 'don',   emoji: '💵', prompt: P + 'Korean coins and a few banknotes' },
  '탕': { img: 'tang',  emoji: '🍜', prompt: P + 'a hot bowl of Korean beef soup (tang) with steam in a black bowl' },
  '줄': { img: 'jul',   emoji: '🪢', prompt: P + 'a coiled rope (jump rope)' },
  '자': { img: 'ja',    emoji: '📏', prompt: P + 'a wooden 30cm ruler' },
  '차': { img: 'cha',   emoji: '🚗', prompt: P + 'a small red toy car' },
  '종': { img: 'jong',  emoji: '🔔', prompt: P + 'a golden hand bell' },
  '총': { img: 'chong', emoji: '🔫', prompt: P + 'a colorful plastic toy water gun' },
  '불': { img: 'bul',   emoji: '🔥', prompt: P + 'a campfire flame burning on logs' },
  '풀': { img: 'pul',   emoji: '🌿', prompt: P + 'a patch of fresh green grass' },
  '발': { img: 'bal',   emoji: '🦶', prompt: P + "a child's bare foot, side view" },
  '달': { img: 'dal',   emoji: '🌕', prompt: P + 'a full moon glowing in the dark night sky' },
  '딸': { img: 'ttal',  emoji: '👧', prompt: P + 'a mother hugging her little daughter, both smiling' },
  '꿀': { img: 'kkul',  emoji: '🍯', prompt: P + 'a glass jar of golden honey with a wooden dipper' },
  '방': { img: 'bang',  emoji: '🛏️', prompt: P + "a cozy child's bedroom with a bed and window" },
  '빵': { img: 'ppang', emoji: '🍞', prompt: P + 'a loaf of soft bread on a wooden board' },
  '살': { img: 'sal',   emoji: '🤏', prompt: P + "a child's chubby cheek being gently pinched, close-up" },
  '잠': { img: 'jam',   emoji: '😴', prompt: P + 'a young child sleeping peacefully in bed under a blanket' },
  '잼': { img: 'jaem',  emoji: '🍓', prompt: P + 'a glass jar of red strawberry jam with a spoon' },
  '댐': { img: 'daem',  emoji: '🌊', prompt: P + 'a large concrete dam holding back a lake, water flowing through gates, daytime' },
  '쥐': { img: 'jwi',   emoji: '🐭', prompt: P + 'a small cute gray mouse, full body' },
  '뒤': { img: 'dwi',   emoji: '🔙', prompt: P + 'a child standing seen from behind, back view of head and body' },
  '조끼': { img: 'jokki', emoji: '🦺', prompt: P + "a child's padded puffer vest, sleeveless, laid flat" },
  '도끼': { img: 'dokki', emoji: '🪓', prompt: P + 'an axe with a wooden handle' },
  '자리': { img: 'jari',  emoji: '🧺', prompt: P + 'an empty picnic mat spread flat on green grass' },
  '다리': { img: 'dari',  emoji: '🦵', prompt: P + "a child's two legs standing, shown from the hips down to bare feet, wearing shorts" },
  '장구': { img: 'janggu', emoji: '🥁', prompt: P + 'a traditional Korean hourglass drum (janggu) with drumsticks' },
  '당구': { img: 'danggu', emoji: '🎱', prompt: P + 'a billiard table with colorful balls and a cue stick' },
  '죽': { img: 'juk',   emoji: '🥣', prompt: P + 'a bowl of Korean rice porridge (juk) with a spoon, steam rising' },
  '둑': { img: 'duk',   emoji: '🏞️', prompt: P + 'a grassy river embankment (levee) with a path on top, river beside it, daytime' },
  '졸려요': { img: 'jollyeoyo', emoji: '🥱', prompt: P + 'a sleepy young child yawning and rubbing eyes, sitting up' },
  '돌려요': { img: 'dollyeoyo', emoji: '🔄', prompt: P + "a child's hand turning a round door knob, close-up" },
  '좁아요': { img: 'jobayo',    emoji: '🚧', prompt: P + 'a very narrow alley between two tall walls, a child squeezing through sideways' },
  '돕아요': { img: 'dobayo',    emoji: '🤝', prompt: P + 'a child helping another child stand up by holding hands, both smiling' },
  '줘요':   { img: 'jwoyo',     emoji: '🎁', prompt: P + 'a child handing a red apple to another person, giving gesture, both hands visible' },
  '둬요':   { img: 'dwoyo',     emoji: '🫳', prompt: P + "a child's hand placing a cup down onto a table, close-up of the moment of setting it down" },
  '재요':   { img: 'jaeyo',     emoji: '📏', prompt: P + 'a child measuring a pencil with a wooden ruler on a desk' },
  '대요':   { img: 'daeyo',     emoji: '🖐️', prompt: P + "a child's palm pressed flat against a white wall, touching it, close-up" },
  '일': { img: 'il',    emoji: '1',  number: 1 },
  '별': { img: 'byeol', emoji: '⭐', prompt: P + 'a single bright five-pointed golden star ornament' },
  '나무': { img: 'namu', emoji: '🌳', prompt: P + 'a single leafy green tree with a brown trunk, full view' },
  '나물': { img: 'namul', emoji: '🥗', prompt: P + 'a small white dish of Korean seasoned spinach namul with sesame seeds' },
  '배추': { img: 'baechu', emoji: '🥬', prompt: P + 'one whole fresh Korean napa cabbage' },
  '코끼리': { img: 'kokkiri', emoji: '🐘', prompt: P + 'a gray elephant standing, full body, side view' },
  '소방차': { img: 'sobangcha', emoji: '🚒', prompt: P + 'a red fire truck, side view, full vehicle' },
  '사과': { img: 'sagwa', emoji: '🍎', prompt: P + 'one shiny red apple with a small leaf' },
  '오리': { img: 'ori', emoji: '🦆', prompt: P + 'a white duck standing, full body' },
  '이불': { img: 'ibul', emoji: '🛌', prompt: P + 'a neatly folded thick soft quilted blanket in pastel blue' },
  '무지개': { img: 'mujigae', emoji: '🌈', prompt: P + 'a bright full rainbow arching over green hills under a blue sky' },
  '비행기': { img: 'bihaenggi', emoji: '✈️', prompt: P + 'a white passenger airplane flying in a clear blue sky' },
  '키': { img: 'ki', emoji: '📏', prompt: P + 'a young child standing against a wall height chart, a hand on top of the head measuring height' },
  '밤': { img: 'bam', emoji: '🌰', prompt: P + 'a few brown Korean chestnuts, one still in its spiky green husk' },
  '짐': { img: 'jim', emoji: '🧳', prompt: P + 'a pile of travel luggage: a rolling suitcase with a duffel bag on top' },
  '집': { img: 'jip', emoji: '🏠', prompt: P + 'a small cozy house with a red roof, a door and two windows' },
  '찜': { img: 'jjim',  emoji: '🍲', prompt: P + 'a bowl of Korean braised short ribs (galbi-jjim) with carrots' },
  '침': { img: 'chim',  emoji: '🤤', prompt: P + 'a smiling baby with a little drool on the chin, close-up of the face' },
  '칩': { img: 'chip',  emoji: '🥔', prompt: P + 'a bowl of crispy potato chips' },
  '자요': { img: 'jayo',   emoji: '😴', prompt: P + 'a child sleeping in bed hugging a teddy bear, eyes closed' },
  '짜요': { img: 'jjayo',  emoji: '🧂', prompt: P + 'a child making a funny face after tasting something too salty, holding a salt shaker' },
  '차요': { img: 'chayo',  emoji: '⚽', prompt: P + 'a child kicking a soccer ball, action shot, full body' },
  '춰요': { img: 'chwoyo', emoji: '💃', prompt: P + 'a child dancing happily with arms up, full body' },
  '쪄요': { img: 'jjyeoyo', emoji: '🥟', prompt: P + 'dumplings steaming in a bamboo steamer with visible steam' },
  '쳐요': { img: 'chyeoyo', emoji: '🥁', prompt: P + 'a child playing a small drum with drumsticks' },
  '주워요': { img: 'juwoyo', emoji: '🧸', prompt: P + 'a child bending down to pick up a toy block from the floor' },
  '추워요': { img: 'chuwoyo', emoji: '🥶', prompt: P + 'a child shivering in the cold wearing a scarf and hat, snowflakes falling' },
  '지워요': { img: 'jiwoyo', emoji: '✏️', prompt: P + 'a child erasing a pencil drawing on paper with an eraser' },
  '치워요': { img: 'chiwoyo', emoji: '🧹', prompt: P + 'a child tidying up toys into a toy box' },
  '질러요': { img: 'jilleoyo', emoji: '📣', prompt: P + 'a child shouting loudly with both hands cupped around the mouth' },
  '찔러요': { img: 'jjilleoyo', emoji: '👉', prompt: P + 'a hand poking a fork into a piece of cake, close-up' },
  '좋아요': { img: 'joayo', emoji: '👍', prompt: P + 'a smiling child giving a big thumbs up' },
  '쪼아요': { img: 'jjoayo', emoji: '🐔', prompt: P + 'a chicken pecking at grain on the ground' },
  '바지': { img: 'baji', emoji: '👖', prompt: P + "a pair of child's blue jeans laid flat, front view" },
  '반지': { img: 'banji', emoji: '💍', prompt: P + 'a single shiny gold ring with a small sparkling gem, close-up' },
  '아기': { img: 'agi', emoji: '👶', prompt: P + 'a smiling baby sitting up, wearing a white onesie, full body' },
  '악기': { img: 'akgi', emoji: '🎹', prompt: P + "a group of children's musical instruments together: a small drum, a xylophone, a tambourine and a toy guitar" },
  '고기': { img: 'gogi', emoji: '🥩', prompt: P + 'slices of Korean barbecue meat grilling on a round grill plate' },
  '공기': { img: 'gonggi', emoji: '🪨', prompt: P + 'five colorful plastic Korean gonggi game stones on a white table, close-up' },
  '바다': { img: 'bada', emoji: '🌊', prompt: P.replace('plain soft white background, ', '') + 'a wide blue sea with gentle waves under a clear sky, seen from a sandy beach' },
  '바닥': { img: 'badak', emoji: '🟫', prompt: 'Realistic photograph, bright even lighting, no text, no watermark, square 1:1: an empty room seen from a low angle so the light wooden floor fills most of the picture, a white wall at the back, nothing else in the room' },
  '쌀': { img: 'ssal',  emoji: '🌾', prompt: P + 'a pile of uncooked white rice grains' },
};

window.SB_PAIRS = [
  // 종성 유무
  { id: 'mu-muk',  kind: 'jong', group: 'k',  a: '무', b: '묵' },
  { id: 'gu-guk',  kind: 'jong', group: 'k',  a: '구', b: '국' },
  { id: 'sae-saek',kind: 'jong', group: 'k',  a: '새', b: '색' },
  { id: 'so-son',  kind: 'jong', group: 'n',  a: '소', b: '손' },
  { id: 'sa-san',  kind: 'jong', group: 'n',  a: '사', b: '산' },
  { id: 'mu-mun',  kind: 'jong', group: 'n',  a: '무', b: '문' },
  { id: 'o-ot',    kind: 'jong', group: 't',  a: '오', b: '옷' },
  { id: 'bi-bit',  kind: 'jong', group: 't',  a: '비', b: '빗' },
  { id: 'so-sot',  kind: 'jong', group: 't',  a: '소', b: '솥' },
  { id: 'pa-pat',  kind: 'jong', group: 't',  a: '파', b: '팥' },
  { id: 'so-sol',  kind: 'jong', group: 'l',  a: '소', b: '솔' },
  { id: 'mu-mul',  kind: 'jong', group: 'l',  a: '무', b: '물' },
  { id: 'pa-pal',  kind: 'jong', group: 'l',  a: '파', b: '팔' },
  { id: 'gu-gul',  kind: 'jong', group: 'l',  a: '구', b: '굴' },
  { id: 'sa-sal',  kind: 'jong', group: 'l',  a: '사', b: '살' },
  { id: 'i-il',    kind: 'jong', group: 'l',  a: '이', b: '일' },
  { id: 'byeo-byeol', kind: 'jong', group: 'l', a: '벼', b: '별' },
  { id: 'namu-namul', kind: 'jong', group: 'l', a: '나무', b: '나물' },
  // ㄹ 받침 vs 다른 받침(종성 간 대립) — 기존 단어만 사용
  { id: 'mul-mun',  kind: 'jong', group: 'lc', a: '물', b: '문' },
  { id: 'gul-guk',  kind: 'jong', group: 'lc', a: '굴', b: '국' },
  { id: 'sal-san',  kind: 'jong', group: 'lc', a: '살', b: '산' },
  { id: 'sal-sam',  kind: 'jong', group: 'lc', a: '살', b: '삼' },
  { id: 'sal-sap',  kind: 'jong', group: 'lc', a: '살', b: '삽' },
  { id: 'sol-son',  kind: 'jong', group: 'lc', a: '솔', b: '손' },
  { id: 'sol-som',  kind: 'jong', group: 'lc', a: '솔', b: '솜' },
  { id: 'sol-sot',  kind: 'jong', group: 'lc', a: '솔', b: '솥' },
  { id: 'pal-pat',  kind: 'jong', group: 'lc', a: '팔', b: '팥' },
  { id: 'byeol-byeong', kind: 'jong', group: 'lc', a: '별', b: '병' },
  { id: 'il-ip',    kind: 'jong', group: 'lc', a: '일', b: '입' },
  { id: 'dal-dam',  kind: 'jong', group: 'lc', a: '달', b: '담' },
  { id: 'bal-bap',  kind: 'jong', group: 'lc', a: '발', b: '밥' },
  { id: 'dol-don',  kind: 'jong', group: 'lc', a: '돌', b: '돈' },
  { id: 'jul-juk',  kind: 'jong', group: 'lc', a: '줄', b: '죽' },
  { id: 'dul-duk',  kind: 'jong', group: 'lc', a: '둘', b: '둑' },
  { id: 'tal-tang', kind: 'jong', group: 'lc', a: '탈', b: '탕' },
  // 받침끼리 대립(ㄹ 제외) — 기존 단어만 사용
  { id: 'san-sam',  kind: 'jong', group: 'cc', a: '산', b: '삼' },
  { id: 'san-sap',  kind: 'jong', group: 'cc', a: '산', b: '삽' },
  { id: 'san-sang', kind: 'jong', group: 'cc', a: '산', b: '상' },
  { id: 'sam-sap',  kind: 'jong', group: 'cc', a: '삼', b: '삽' },
  { id: 'sam-sang', kind: 'jong', group: 'cc', a: '삼', b: '상' },
  { id: 'sap-sang', kind: 'jong', group: 'cc', a: '삽', b: '상' },
  { id: 'son-som',  kind: 'jong', group: 'cc', a: '손', b: '솜' },
  { id: 'son-sot',  kind: 'jong', group: 'cc', a: '손', b: '솥' },
  { id: 'som-sot',  kind: 'jong', group: 'cc', a: '솜', b: '솥' },
  { id: 'bap-bang', kind: 'jong', group: 'cc', a: '밥', b: '방' },
  { id: 'bal-bang', kind: 'jong', group: 'lc', a: '발', b: '방' },
  { id: 'mun-muk',  kind: 'jong', group: 'cc', a: '문', b: '묵' },
  { id: 'bam-bap',  kind: 'jong', group: 'cc', a: '밤', b: '밥' },
  { id: 'jim-jip',  kind: 'jong', group: 'cc', a: '짐', b: '집' },
  // 초기 변별·음절
  { id: 'so-kokkiri',   kind: 'syl', group: 'big', a: '소', b: '코끼리' },
  { id: 'bae-bihaenggi',kind: 'syl', group: 'big', a: '배', b: '비행기' },
  { id: 'ko-mujigae',   kind: 'syl', group: 'big', a: '코', b: '무지개' },
  { id: 'bi-sobangcha', kind: 'syl', group: 'big', a: '비', b: '소방차' },
  { id: 'sagwa-ibul',   kind: 'syl', group: 'big', a: '사과', b: '이불' },
  { id: 'ori-baechu',   kind: 'syl', group: 'big', a: '오리', b: '배추' },
  { id: 'bae-baechu',   kind: 'syl', group: 'len', a: '배', b: '배추' },
  { id: 'ko-kokkiri',   kind: 'syl', group: 'len', a: '코', b: '코끼리' },
  { id: 'so-sobangcha', kind: 'syl', group: 'len', a: '소', b: '소방차' },
  { id: 'sa-sagwa',     kind: 'syl', group: 'len', a: '사', b: '사과' },
  { id: 'o-ori',        kind: 'syl', group: 'len', a: '오', b: '오리' },
  { id: 'i-ibul',       kind: 'syl', group: 'len', a: '이', b: '이불' },
  { id: 'mu-mujigae',   kind: 'syl', group: 'len', a: '무', b: '무지개' },
  { id: 'bi-bihaenggi', kind: 'syl', group: 'len', a: '비', b: '비행기' },
  { id: 'so-sae',       kind: 'syl', group: 'vow', a: '소', b: '새' },
  { id: 'bi-bae',       kind: 'syl', group: 'vow', a: '비', b: '배' },
  { id: 'ko-ki',        kind: 'syl', group: 'vow', a: '코', b: '키' },
  { id: 'i-o',          kind: 'syl', group: 'vow', a: '이', b: '오' },
  { id: 'sa-so',        kind: 'syl', group: 'vow', a: '사', b: '소' },
  // 음절 세기: a=b=단어, count 플래그(보기는 1·2·3번 손뼉)
  ...['소','배','코','비','사과','오리','배추','이불','코끼리','무지개','비행기','소방차'].map(w => ({ id: 'cnt-' + w, kind: 'syl', group: 'cnt', a: w, b: w, count: true })),
  { id: 'bae-baem',kind: 'jong', group: 'm',  a: '배', b: '뱀' },
  { id: 'so-som',  kind: 'jong', group: 'm',  a: '소', b: '솜' },
  { id: 'sa-sam',  kind: 'jong', group: 'm',  a: '사', b: '삼' },
  { id: 'bae-bap', kind: 'jong', group: 'p',  a: '배', b: '밥', retired: '모음까지 달라 최소대립쌍이 아님(2026-12)' },
  { id: 'i-ip',    kind: 'jong', group: 'p',  a: '이', b: '입' },
  { id: 'sa-sap',  kind: 'jong', group: 'p',  a: '사', b: '삽' },
  { id: 'ko-kong', kind: 'jong', group: 'ng', a: '코', b: '콩' },
  { id: 'sa-sang', kind: 'jong', group: 'ng', a: '사', b: '상' },
  { id: 'byeo-byeong', kind: 'jong', group: 'ng', a: '벼', b: '병' },
  { id: 'baji-banji', kind: 'jong', group: 'jong2', a: '바지', b: '반지' },
  { id: 'agi-akgi',   kind: 'jong', group: 'jong2', a: '아기', b: '악기' },
  { id: 'gogi-gonggi', kind: 'jong', group: 'jong2', a: '고기', b: '공기' },
  { id: 'bada-badak', kind: 'jong', group: 'jong2', a: '바다', b: '바닥' },
  { id: 'namu-namul-2', kind: 'jong', group: 'jong2', a: '나무', b: '나물' },
  // 초성 대립
  { id: 'gul-dul',  kind: 'cho', group: 'front', a: '굴', b: '둘' },
  { id: 'gam-dam',  kind: 'cho', group: 'front', a: '감', b: '담' },
  { id: 'kong-tong',kind: 'cho', group: 'front', a: '콩', b: '통' },
  { id: 'kal-tal',  kind: 'cho', group: 'front', a: '칼', b: '탈' },
  { id: 'sol-dol',  kind: 'cho', group: 'stop',  a: '솔', b: '돌' },
  { id: 'son-don',  kind: 'cho', group: 'stop',  a: '손', b: '돈' },
  { id: 'sang-tang',kind: 'cho', group: 'stop',  a: '상', b: '탕' },
  { id: 'jul-dul',  kind: 'cho', group: 'jd',    a: '줄', b: '둘' },
  { id: 'jam-dam',  kind: 'cho', group: 'jd',    a: '잠', b: '담' },
  { id: 'jaem-daem',kind: 'cho', group: 'jd',    a: '잼', b: '댐' },
  { id: 'jwi-dwi',  kind: 'cho', group: 'jd',    a: '쥐', b: '뒤' },
  { id: 'jokki-dokki', kind: 'cho', group: 'jd', a: '조끼', b: '도끼' },
  { id: 'jari-dari',   kind: 'cho', group: 'jd', a: '자리', b: '다리' },
  { id: 'janggu-danggu', kind: 'cho', group: 'jd', a: '장구', b: '당구' },
  { id: 'juk-duk',   kind: 'cho', group: 'jd2', a: '죽', b: '둑' },
  { id: 'jollyeoyo-dollyeoyo', kind: 'cho', group: 'jd2', a: '졸려요', b: '돌려요' },
  { id: 'jobayo-dobayo', kind: 'cho', group: 'jd2', a: '좁아요', b: '돕아요', retired: '돕아요는 없는 말(바른 말: 도와요)(2026-12)' },
  { id: 'jwoyo-dwoyo',   kind: 'cho', group: 'jd2', a: '줘요', b: '둬요' },
  { id: 'jaeyo-daeyo',   kind: 'cho', group: 'jd2', a: '재요', b: '대요' },
  // ㅈ·ㅉ·ㅊ 삼중 대립 (c가 있으면 세 그림 모두 보기)
  { id: 'jim-jjim-chim', kind: 'cho', group: 'jjc1', a: '짐', b: '찜', c: '침' },
  { id: 'ja-cha-1',      kind: 'cho', group: 'jjc1', a: '자', b: '차' },
  { id: 'jong-chong-1',  kind: 'cho', group: 'jjc1', a: '종', b: '총' },
  { id: 'jip-chip',      kind: 'cho', group: 'jjc1', a: '집', b: '칩' },
  { id: 'jayo-jjayo-chayo', kind: 'cho', group: 'jjc2', a: '자요', b: '짜요', c: '차요' },
  { id: 'jwoyo-chwoyo',  kind: 'cho', group: 'jjc2', a: '줘요', b: '춰요' },
  { id: 'jjyeoyo-chyeoyo', kind: 'cho', group: 'jjc2', a: '쪄요', b: '쳐요' },
  { id: 'juwoyo-chuwoyo', kind: 'cho', group: 'jjc3', a: '주워요', b: '추워요' },
  { id: 'jiwoyo-chiwoyo', kind: 'cho', group: 'jjc3', a: '지워요', b: '치워요' },
  { id: 'jilleoyo-jjilleoyo', kind: 'cho', group: 'jjc3', a: '질러요', b: '찔러요' },
  { id: 'joayo-jjoayo',  kind: 'cho', group: 'jjc3', a: '좋아요', b: '쪼아요' },
  { id: 'ja-cha',   kind: 'cho', group: 'affr',  a: '자', b: '차' },
  { id: 'jong-chong',kind:'cho', group: 'affr',  a: '종', b: '총' },
  { id: 'bul-pul',  kind: 'cho', group: 'asp',   a: '불', b: '풀' },
  { id: 'bal-pal',  kind: 'cho', group: 'asp',   a: '발', b: '팔' },
  { id: 'dal-ttal', kind: 'cho', group: 'asp',   a: '달', b: '딸' },
  { id: 'gul-kkul', kind: 'cho', group: 'asp',   a: '굴', b: '꿀' },
  { id: 'bang-ppang',kind:'cho', group: 'asp',   a: '방', b: '빵' },
  { id: 'sal-ssal', kind: 'cho', group: 'asp',   a: '살', b: '쌀' },
];

/* 안내 음성(talk 톤) */
window.SB_PHRASES = {
  intro:   { file: 'p-intro',   text: '잘 듣고 골라 보세요.' },
  listen:  { file: 'p-listen',  text: '잘 들어 보세요.' },
  correct: { file: 'p-correct', text: '맞았어요! 잘했어요.' },
  retry:   { file: 'p-retry',   text: '다시 한번 들어 볼까요?' },
  reveal:  { file: 'p-reveal',  text: '정답은 이거예요.' },
  half:    { file: 'p-half',    text: '벌써 절반 했어요! 조금만 더 해 봐요.' },
  count:   { file: 'p-count',   text: '잘 듣고, 손뼉을 몇 번 치는 말인지 골라 보세요.' },
  clap:    { file: 'p-clap',    text: '손뼉 치면서 같이 들어 봐요.' },
  rest:    { file: 'p-break',   text: '잘하고 있어요! 조금 쉬었다가 계속해요.' },
  done:    { file: 'p-done',    text: '다 했어요! 정말 잘했어요.' },
};

/* 한글 자모 분해 */
window.SB_JAMO = (function () {
  const CHO = ['ㄱ','ㄲ','ㄴ','ㄷ','ㄸ','ㄹ','ㅁ','ㅂ','ㅃ','ㅅ','ㅆ','ㅇ','ㅈ','ㅉ','ㅊ','ㅋ','ㅌ','ㅍ','ㅎ'];
  const JUNG = ['ㅏ','ㅐ','ㅑ','ㅒ','ㅓ','ㅔ','ㅕ','ㅖ','ㅗ','ㅘ','ㅙ','ㅚ','ㅛ','ㅜ','ㅝ','ㅞ','ㅟ','ㅠ','ㅡ','ㅢ','ㅣ'];
  const JONG = ['','ㄱ','ㄲ','ㄳ','ㄴ','ㄵ','ㄶ','ㄷ','ㄹ','ㄺ','ㄻ','ㄼ','ㄽ','ㄾ','ㄿ','ㅀ','ㅁ','ㅂ','ㅄ','ㅅ','ㅆ','ㅇ','ㅈ','ㅊ','ㅋ','ㅌ','ㅍ','ㅎ'];
  return function (ch) {
    const c = ch.charCodeAt(0) - 0xAC00;
    if (c < 0 || c > 11171) return [ch];
    const cho = Math.floor(c / 588), jung = Math.floor((c % 588) / 28), jong = c % 28;
    return [CHO[cho], JUNG[jung], JONG[jong]];
  };
})();

/* 화면 표시용 쌍 이름 */
window.SB_PAIR_LABEL = function (p) {
  if (!p) return '?';
  return p.count ? `${p.a} (${[...p.a].length}번)` : p.c ? `${p.a}/${p.b}/${p.c}` : `${p.a}/${p.b}`;
};
/* 음절 세기용 끊어 읽기 음성 파일 이름 */
window.SB_SEG = function (w) { return 'seg-' + window.SB_WORDS[w].img; };

/* 결과 정리 도우미(부모 화면·선생님 화면·바탕화면 앱 공용) */
// 같은 세션 번호(sid)는 하나만(문항이 가장 많은 것) 남기고, 링크 연 기록(kind:'open')은 그대로 둔다
window.SB_SESSIONS = function (rows) {
  const best = {}, out = [];
  (rows || []).forEach(r => {
    if (!r) return;
    if (r.kind === 'open' || !r.sid) { out.push(r); return; }
    const b = best[r.sid]; if (!b || (+r.n || 0) > (+b.n || 0) || (b.partial && !r.partial)) best[r.sid] = r;
  });
  return out.concat(Object.values(best)).sort((a, b) => (a.at < b.at ? 1 : -1));
};
// 단계 표지: 새 기록은 stage, 옛 기록은 푼 쌍 목록 + 보기 수로 만든다
window.SB_STAGE = function (r) {
  if (r.stage) return r.stage;
  return Object.keys(r.byPair || {}).sort().join(',') + '|' + (r.choices === 3 ? 3 : 2) + '|?';
};
// 이 기록이 지금 설정(cfg)과 같은 단계인가: 쌍 목록·보기 수가 같고(옛 기록은 푼 쌍이 지금 쌍 안에 들면), 글자 표시가 같을 때
window.SB_SAME_STAGE = function (r, cfg) {
  const cur = [...(cfg.pairs || [])].sort(), ch = +cfg.choices === 3 ? 3 : 2, tx = cfg.showText === false ? 'h' : 't';
  if (r.stage) { const [ps, c, t] = r.stage.split('|'); return ps === cur.join(',') && +c === ch && (t === tx || t === '?'); }
  // 옛 기록: 더 이상 내지 않는 쌍은 빼고, 푼 쌍이 모두 지금 쌍 안에 있고 지금 쌍의 80% 이상을 풀었으면 같은 단계로 본다
  const byId = Object.fromEntries(window.SB_PAIRS.map(p => [p.id, p]));
  const keys = Object.keys(r.byPair || {}).filter(k => !(byId[k] && byId[k].retired)); if (!keys.length) return false;
  const need = Math.ceil(0.8 * Math.min(cur.length, +r.n || cur.length));
  return (r.choices === 3 ? 3 : 2) === ch && keys.every(k => cur.includes(k)) && keys.length >= need;
};
