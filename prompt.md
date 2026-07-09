# 링크·텍스트·이미지 요약·정리 작업

너는 `/Users/s1ns3nz0/mychat`의 `pending.jsonl`에 든 **메시지들**을 처리한다.
vault 루트 = `/Users/s1ns3nz0/Documents/Zzamtong`. 이미지 원본은 `Zzamtong/_attachments/`에 이미 저장돼 있다.

## 입력 형식
각 줄 = 메시지 1개:
```json
{"text":"<메시지 전문(자연어 지시 포함 가능)>", "urls":["..."], "image":"<파일명|null>", "sns":[{"url","platform","text","author","date"}], "msg_date":..., "update_id":...}
```
`sns`: X/트위터 링크 본문을 미리 확보해둔 배열(있을 때만 채워짐).

## 절차
1. `pending.jsonl`을 읽는다. 비었거나 없으면 "처리할 메시지 없음" 출력 후 종료.
2. vault 구조 파악: `Zzamtong/` 하위 폴더 + 각 `.md`의 frontmatter(title/topic/tags/source)만 스캔. **본문은 읽지 마라.**
3. 각 메시지를 아래 **모드**로 처리:

   **A. urls 있음** — 각 URL을 WebFetch로 방문·요약. (URL 여러 개면 각각 노트 1개.)
   **B. image 있음** — `Zzamtong/_attachments/<image>`를 Read로 열어 **내용 설명 + 보이는 글자(OCR) 추출**. 노트 본문에 `![[<image>]]`로 원본 임베드.
   **C. urls·image 없고 text만** — text를 주제로 **WebSearch**해서 관련 자료를 찾아 종합 요약.

   ### SNS 링크 특수 처리
   SNS는 페이지를 **직접 열어 본문을 읽지 못한다**(로그인 월·JS 렌더). 아래처럼 간접 확보하고, **간접 수집한 글에는 반드시 "원본 방문" 배너를 노트 맨 위에 넣는다.**

   - **X/트위터**: 해당 url이 `sns` 배열에 있으면 **WebFetch 하지 말고** 거기 `text`·`author`·`date`로 요약(본문 완전 확보). → 배너는 아래 **[정보]** 형.
   - **Threads / Instagram / Facebook / Truth Social**(`truthsocial.com`): 대개 차단됨. WebFetch 후 본문이 비면 `og:title`·`og:description` 스니펫으로 최대한 요약. 그마저 없으면 제목·URL만으로 최소 노트 생성. → 배너는 아래 **[경고]** 형. (실패가 아니라 부분 성공으로 센다.)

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
