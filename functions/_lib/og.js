// 링크 미리보기(카카오톡·문자·SNS) 이미지 — /assets/img/og/ 에 미리 만들어 둔 1200×630 카드
// 지점 이름·인원이 바뀌거나 지점이 새로 생기면 카드를 다시 만들고 OG_VER를 올린다 (카드가 없는 지점은 첫 사진을 쓴다)
export const OG_VER = '20261111';
export const OG_ROOMS = new Set(["S-0001", "S-0002", "S-0003", "S-0005", "S-0008", "S-0009", "S-0011", "S-0012", "S-0013", "S-0014", "S-0016", "S-0017", "S-0018", "S-0019", "S-0021", "S-0022", "S-0024", "S-0025", "S-0026", "S-0028", "S-0029", "S-0032", "S-0033", "S-0034", "S-0035", "S-0036", "S-0037", "S-0040", "S-0041", "S-0042", "S-0043", "S-0044"]);
export const OG_AREAS = new Set(["bundang", "bupyeong", "busan", "cheonho", "daejeon", "dongtan", "gundae", "guro", "gyeonggi", "hongdae", "hyehwa", "incheon", "kkachisan", "misa", "namyangju", "seoul", "sinchon", "sindorim", "suwon", "uiwang", "wolmido"]);
// 쏘플파티몰 준비물 화면 카드 (/assets/img/og/mall/<slug>.jpg) — 준비물 화면을 새로 만들면 카드도 같이 만들어요
export const OG_MALL = new Set(["anniversary", "baby-shower", "balloons-decor", "bbq-cooking", "best", "birthday", "birthday-props", "board-game-night", "board-games", "bridal-shower", "calculator", "camping", "camping-picnic-gear", "christmas-year-end", "cleanup", "drinks-ice", "graduation", "home-bar", "home-party", "housewarming", "kids-birthday", "movie-night", "mt-workshop", "office-party", "parents-birthday", "party-favors-gifts", "party-snacks", "party-tableware", "partyroom", "pet-party", "pet-party-supplies", "photo-memories", "picnic", "seasonal-party", "speakers-party-games", "weather-ready"]);
export const ogImg = (path) => `/assets/img/og/${path}.jpg?v=${OG_VER}`;
