// AI 검색용 자세한 안내 파일 — https://ssople.com/llms-full.txt (지점별 요금·시설·주차·이용 기준)
import { llmsResponse } from './_lib/llms.js';

export const onRequestGet = (context) => llmsResponse(context, true);
export const onRequestHead = onRequestGet;
