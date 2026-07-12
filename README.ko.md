# 🐷 zzamtong-bot

<p align="center">
  <img src="assets/zzamtong-mascot.png" alt="zzamtong mascot" width="320">
</p>

[English](README.md) | **한국어**

텔레그램 봇에 하루 종일 링크·텍스트·이미지를 던져두면, **매일 밤 22시에 Claude가 방문·요약해서 Obsidian vault에 주제별로 정리**해주는 개인용 자동 아카이버.

![node](https://img.shields.io/badge/node-%3E%3D20-339933?logo=node.js&logoColor=white)
![deps](https://img.shields.io/badge/dependencies-0-brightgreen)
![telegram](https://img.shields.io/badge/Telegram-Bot%20API-26A5E4?logo=telegram&logoColor=white)
![obsidian](https://img.shields.io/badge/Obsidian-vault-7C3AED?logo=obsidian&logoColor=white)
![claude](https://img.shields.io/badge/Claude-headless-D97757?logo=anthropic&logoColor=white)
![schedule](https://img.shields.io/badge/runs-daily%2022%3A00-orange)
![license](https://img.shields.io/github/license/s1ns3nz0/zzamtong-bot)
![last commit](https://img.shields.io/github/last-commit/s1ns3nz0/zzamtong-bot)

## 무엇을 하나

```
아무 때나 봇에 던지기 →→→ 매일 22:00 (launchd) →→→ Obsidian vault
   링크 / 텍스트 / 이미지          수집 → 요약 → 정리         주제 폴더 + 요약 노트
                                                              + 텔레그램 완료 알림
```

| 입력 | 처리 |
|---|---|
| 🔗 링크 | WebFetch로 방문 → 요약 |
| 📝 텍스트만 | WebSearch로 관련 자료 찾아 종합 요약 |
| 🖼️ 이미지 | 비전으로 내용 설명 + OCR, 원본 보관 후 노트에 임베드 |
| 💬 자연어 지시 | "Design 폴더에 넣어줘", "리스크 위주로" 등을 읽어 폴더·초점 반영 |

- **주제 폴더 자동 매칭** (보수적 — 기존 폴더 재사용 우선)
- **관련 노트 자동 위킷링크** (`[[...]]`)
- 처리 끝나면 봇으로 `📥 오늘 N건 정리` 알림
- 실패한 링크는 다음 날 자동 재시도 (유실 0)

### SNS·커뮤니티 소스

소셜은 직접 스크래핑이 막히지만 테크 커뮤니티는 대개 API가 열려있다. 각 플랫폼은 **자격증명 게이트 인리처** — `.env`에 선택 자격증명을 넣으면 인증 경로가 켜지고, 없으면 best-effort + "원본 방문" 배너로 강등된다.

| 소스 | 접근 | 자격증명 |
|---|---|---|
| Hacker News | 글 + 상위 댓글 완전 (Algolia API) | 불필요 |
| Lobsters | 글 + 상위 댓글 완전 (`.json`) | 불필요 |
| arXiv | 제목 + 초록 + 저자 (export API) | 불필요 |
| X / 트위터 | 트윗 본문 완전 (신디케이션) | 불필요 |
| Bluesky | 글 + 답글 완전 (공개 AppView API) | 불필요 |
| YouTube | 제목 + 채널 + 설명 (자막 제외) | 불필요 |
| Reddit | 글 + 상위 댓글 (OAuth) | `REDDIT_CLIENT_ID` / `REDDIT_CLIENT_SECRET` (선택) |
| Threads / Instagram | og 스니펫 (best-effort) | — |
| Facebook / Truth Social | 대개 차단 → 배너 | — |
| LinkedIn | WebFetch 먼저 시도; 게시글은 대개 authwall → og 스니펫, `pulse` 아티클은 종종 전문 | — |

HN/Reddit 노트는 **토론 강조**: `## 토론` 섹션에 상위 댓글 논점을 종합. 간접 수집한 SNS 글엔 원본 방문 배너가 붙는다.

**본문 미확보 기본 처리** (X·LinkedIn 등 플랫폼 불문): 버리지 않는다 — 파악 가능한 정보(`enriched` 데이터 → og 스니펫 → 제목·URL 순)로 요약하고, 원본 링크를 노트 `source`와 "원본 방문" 배너에 명시. 실패가 아닌 부분 성공으로 집계.

## 요약 노트 형식

```markdown
---
title: ...
source: <URL | telegram-text | telegram-image>
captured: YYYY-MM-DD
topic: <주제>
tags: [auto, ...]
---
## 한줄 요약
## 핵심 요약        (5~8 불릿)
## 배경 / 맥락
## 시사점 / 활용
## 관련 노트
```

## 구성

| 파일 | 역할 |
|---|---|
| `collect.mjs` | Telegram getUpdates → chat_id 필터 → 메시지 수집(링크/이미지/텍스트) → `pending.jsonl` |
| `lib/parse-message.mjs` | 메시지 파싱 (text / urls / photo) |
| `lib/extract-urls.mjs` | URL 추출 (entities + 정규식 폴백) |
| `lib/state.mjs` | offset / pending 상태 파일 |
| `prompt.md` | Claude 요약·주제매칭·정리 지시서 |
| `run.sh` | collect → `claude -p` 헤드리스 → notify |
| `notify.mjs` | 실행 결과를 텔레그램 봇으로 전송 |
| `com.zzamtong.linksummarizer.plist` | launchd 매일 22:00 스케줄 |

의존성 **0개** — Node 내장 `fetch` / `node:test`만 사용.

## 설치

```bash
git clone https://github.com/s1ns3nz0/zzamtong-bot.git
cd zzamtong-bot
cp .env.example .env      # 값 채우기 (아래)
node --test               # 단위 테스트 12개 통과 확인
```

`.env` 채우기:
1. 텔레그램 `@BotFather` → `/newbot` → 토큰 → `TELEGRAM_TOKEN`
2. 봇에 `/start` 후 `https://api.telegram.org/bot<TOKEN>/getUpdates` 열어 `chat.id` → `TELEGRAM_CHAT_ID`
3. Obsidian vault 경로 → `VAULT_DIR`

launchd 등록 (매일 22:00):
```bash
# plist의 경로를 본인 환경에 맞게 수정 후
cp com.zzamtong.linksummarizer.plist ~/Library/LaunchAgents/
launchctl load ~/Library/LaunchAgents/com.zzamtong.linksummarizer.plist
```

수동 실행 / 테스트:
```bash
./run.sh
```

## 보안

- `.env`(토큰)·상태 파일·로그·이미지 원본은 전부 `.gitignore` 처리 — 커밋되지 않음.
- 봇은 `.env`의 `TELEGRAM_CHAT_ID` 본인 메시지만 처리 (타인 필터).
- `claude -p`는 `ANTHROPIC_API_KEY`로 동작 시 API 토큰이 과금됨.

## License

MIT
