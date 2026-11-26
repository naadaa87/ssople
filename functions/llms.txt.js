// AI 검색용 안내 파일 — https://ssople.com/llms.txt
import { llmsResponse } from './_lib/llms.js';

export const onRequestGet = (context) => llmsResponse(context, false);
export const onRequestHead = onRequestGet;
