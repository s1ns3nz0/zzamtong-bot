#!/bin/bash
# 매일 22:00 launchd가 실행. 수집 → claude 요약·정리.
set -euo pipefail
cd "$(dirname "$0")"

# node(nvm) + claude(cmux) 바이너리 경로 확보 (launchd는 최소 PATH로 실행됨)
export PATH="/Users/s1ns3nz0/.nvm/versions/node/v24.14.0/bin:/Applications/cmux.app/Contents/Resources/bin:/opt/homebrew/bin:/usr/bin:/bin"

echo "=== $(date '+%Y-%m-%d %H:%M') run 시작 ===" >> run.log

# 이번 실행 결과 초기화 (claude 또는 아래 else가 채움)
: > last_result.txt

# 1) 수집
node collect.mjs >> run.log 2>&1

# 2) 대기 링크 있으면 claude 실행
if [ -s pending.jsonl ]; then
  claude -p "$(cat prompt.md)" \
    --allowedTools "WebFetch WebSearch Read Write Edit Glob Grep" \
    --add-dir /Users/s1ns3nz0/Documents/Automatic \
    >> run.log 2>&1
else
  echo "pending 없음, claude 스킵" >> run.log
  printf '📭 오늘 새 링크 없음' > last_result.txt
fi

# 3) 결과를 텔레그램 봇으로 전송
node notify.mjs >> run.log 2>&1

echo "=== run 종료 ===" >> run.log
