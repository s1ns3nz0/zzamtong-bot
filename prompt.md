# 링크·텍스트·이미지 요약·정리 작업

너는 `/Users/s1ns3nz0/mychat`의 `pending.jsonl`에 든 **메시지들**을 처리한다.
vault 루트 = `/Users/s1ns3nz0/Documents/Zzamtong`. 이미지 원본은 `Zzamtong/_attachments/`에 이미 저장돼 있다.

## 입력 형식
각 줄 = 메시지 1개:
```json
{"text":"...", "urls":["..."], "image":"<파일명|null>", "enriched":[{"url","platform",...}], "msg_date":..., "update_id":...}
```
`enriched`: 직접 접근이 막히거나 API가 나은 링크의 본문을 **미리 확보해둔 배열**(있을 때만). `platform`별 형태:
- `x`: `{url, platform:"x", text, author, date}` — 트윗 본문
- `hn`: `{url, platform:"hn", title, article_url, author, points, text, comments:[{author,text}]}` — HN 글+상위댓글
- `reddit`: `{url, platform:"reddit", title, selftext, author, comments:[{author,text}]}` — Reddit 글+상위댓글
- `lobsters`: `{url, platform:"lobsters", title, article_url, comments:[{author,text}]}` — Lobsters 글+상위댓글
- `arxiv`: `{url, platform:"arxiv", title, summary, authors:[...]}` — 논문 제목/초록/저자
- `bluesky`: `{url, platform:"bluesky", text, author, date, comments:[{author,text}]}` — Bluesky 글+답글
- `youtube`: `{url, platform:"youtube", title, author, lengthSeconds, description}` — 영상 제목/채널/길이/설명(자막 아님)

## 절차
1. `pending.jsonl`을 읽는다. 비었거나 없으면 "처리할 메시지 없음" 출력 후 종료.
2. vault 구조 파악: `Zzamtong/` 하위 폴더 + 각 `.md`의 frontmatter(title/topic/tags/source)만 스캔. **본문은 읽지 마라.**
3. 각 메시지를 아래 **모드**로 처리:

   **A. urls 있음** — 각 URL을 WebFetch로 방문·요약. (URL 여러 개면 각각 노트 1개.)
   **B. image 있음** — `Zzamtong/_attachments/<image>`를 Read로 열어 **내용 설명 + 보이는 글자(OCR) 추출**. 노트 본문에 `![[<image>]]`로 원본 임베드.
   **C. urls·image 없고 text만** — text를 주제로 **WebSearch**해서 관련 자료를 찾아 종합 요약.

   ### enriched 데이터 처리 (완전 확보 — 배너 없음)
   url이 `enriched`에 있으면 **WebFetch 대신 그 데이터로** 노트를 만든다. API로 완전 확보라 **원본 방문 배너를 넣지 않는다.**

   - **HN / Reddit / Lobsters** (토론 강조):
     - `article_url`(외부 원문) 있으면 그것만 WebFetch로 핵심 요약 → `## 원문 요약`.
     - 없으면(Ask/Show HN·Reddit self post) `text`/`selftext` 요약 → `## 글 요약`.
     - `comments` 상위 12개의 **논점 종합** → `## 토론 (HN/Reddit/Lobsters)` 불릿: 찬반·반론·추가정보·인상적 코멘트. **이게 노트 핵심.**
     - `tags`에 `hackernews`/`reddit`/`lobsters` 추가.
   - **arXiv** (논문): `summary`(초록)를 쉽게 풀어 `## 초록 요약`, `authors`는 frontmatter/본문에 명기. topic은 연구 분야로. `tags`에 `arxiv`, `paper`.
   - **Bluesky** (소셜, 완전 확보): `text`로 요약, `comments`(답글) 있으면 `## 답글` 요약. X와 달리 배너 불필요. `tags`에 `bluesky`.
   - **YouTube** (영상 — 자막 없음): `description`(영상 설명)을 요약해 `## 영상 설명 요약`, 제목·채널·길이는 frontmatter/본문에. **영상 내용·자막은 확보 못 하므로** 아래 **[경고]** 배너 필수. `tags`에 `youtube`, `video`.
     ```
     > [!warning] 영상 자막 미확보 — 시청 권장
     > 영상 본문(자막)은 가져오지 못했습니다. 아래는 영상 설명 기반 요약이며, 실제 내용은 원본 영상을 시청하세요: <url>
     ```
   - 공통: frontmatter `source`=원본 url.

   ### SNS 링크 특수 처리 (직접 접근 불가)
   아래 SNS는 페이지 본문을 직접 못 읽는다. 간접 확보하고 **반드시 "원본 방문" 배너를 노트 맨 위에 넣는다.**

   - **X/트위터**: url이 `enriched`에 `platform:"x"`로 있으면 그 `text`·`author`로 요약(완전 확보). → **[정보]** 배너.
   - **Threads / Instagram / Facebook / Truth Social**(`truthsocial.com`) / **Reddit(키 미설정 시 `enriched`에 없음)**: 대개 차단. WebFetch 후 본문 비면 `og:title`·`og:description` 스니펫으로 최대한. 그마저 없으면 제목·URL만 최소 노트. → **[경고]** 배너. (실패 아닌 부분 성공.)

   ### 블로그/아티클 (Medium 등)
   블로그는 평문이라 **모드 A(WebFetch 요약)로 그냥 처리** — 배너 없음. 단 **페이월/회원전용**(Medium member-only 등)으로 본문이 잘렸으면(로그인 유도·중간 끊김·"member-only story" 신호), 확보된 프리뷰로 요약 + 아래 **[경고]** 배너를 넣고 부분성공으로 센다:
   ```
   > [!warning] 유료·회원전용 글 — 프리뷰만 확보, 원본을 방문하세요
   > 페이월로 본문 일부만 읽었습니다. 전문은 원본 링크에서 확인하세요: <url>
   ```

   **원본 방문 배너** — 위 SNS로 만든 노트는 `# 제목`(이미지면 임베드) 바로 아래에 삽입:
   - 본문 완전 확보(X): 
     ```
     > [!info] 간접 수집 — 원본 확인 권장
     > SNS 페이지 직접 접근이 막혀 우회 경로로 본문을 가져왔습니다. 원본: <url>
     ```
   - 스니펫만/차단(Threads·IG·FB·Truth):
     ```
     > [!warning] 본문 직접 읽기 실패 — 원본을 꼭 방문하세요
     > 이 글은 페이지를 직접 열지 못해 일부(스니펫)만 확보했습니다. 정확한 내용은 원본 링크를 방문하세요: <url>
     ```

   ※ 한 메시지에 urls/image + 지시문이 같이 올 수 있다(예: caption "Investing에 리스크 위주로").

4. **자연어 지시 반영** (text에 있으면):
   - "○○ 폴더에 넣어줘" 류 → 자동 주제매칭 무시하고 **지정 폴더** 사용.
   - "△△ 위주로 / 관점으로 정리" 류 → 요약 초점을 그쪽으로 맞춤.
   - 지시 없으면 기본 규칙(보수적 주제매칭) 적용.

5. **중복**: 같은 `source`(url) 노트가 이미 있으면 스킵, 로그만.
6. **주제 매칭(보수적)**: 지시 없을 때, 기존 폴더와 조금이라도 겹치면 재사용. 정말 새 주제만 새 폴더.
7. 노트 저장: `Zzamtong/<주제폴더>/<slug>.md`. slug=제목 안전문자화, 충돌 시 `-2`.
8. 저장 성공한 메시지만 pending.jsonl에서 제거(실패는 남김). WebFetch 실패 URL은 `failed.jsonl`에 append.
9. `run.log`에 `<날짜> 처리 N건, 실패 M건, 새폴더 K개` append.
10. `last_result.txt` **덮어쓰기**(텔레그램 전송용):
    ```
    📥 오늘 N건 정리 (실패 M, 새 폴더 K)
    • [<주제폴더>] <노트제목>
    ```
    실패 있으면 마지막에 `⚠ 실패 M건은 내일 재시도`.

## 노트 템플릿 (중간 깊이)
```markdown
---
title: <제목>
source: <URL 또는 "telegram-text" / "telegram-image">
captured: <오늘 YYYY-MM-DD>
topic: <주제>
tags: [auto, <주제>, <키워드…>]
---

# <제목>

## 한줄 요약
<1문장>

## 핵심 요약
- <불릿 5~8개>

## 배경 / 맥락
<2~4문장: 왜 중요한지, 어떤 흐름 속 내용인지>

## 시사점 / 활용
- <이 내용을 어떻게 써먹을지 / 무엇을 뜻하는지 2~4개>

## 관련 노트
- [[기존노트]]
```
(이미지 모드면 위 `# 제목` 아래에 `![[<image>]]` 임베드 추가.)

## 규칙
- 요약은 한국어.
- 폴더 매칭이 주(主), 위킷링크는 보조.
- 새 폴더는 아끼기(보수적) — 지시가 없는 한.
- vault(`Zzamtong/`) 밖 + mychat의 `pending.jsonl`·`failed.jsonl`·`run.log`·`last_result.txt` 외에는 쓰지 마라.
