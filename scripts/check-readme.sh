#!/bin/sh
# Validates a README against the quality checklist in docs/repo-template.md.
# Usage: check-readme.sh [--lang en|pt-BR] [README.md]
# Exit 0 when every automated check passes, 1 otherwise (one FAIL line per problem), 2 on bad usage.
set -u

lang=en
file=README.md
while [ $# -gt 0 ]; do
  case "$1" in
    --lang) [ $# -ge 2 ] || { echo "usage: $0 [--lang en|pt-BR] [README.md]" >&2; exit 2; }
            lang=$2; shift 2 ;;
    -h|--help) echo "usage: $0 [--lang en|pt-BR] [README.md]"; exit 0 ;;
    *) file=$1; shift ;;
  esac
done

[ -f "$file" ] || { echo "FAIL: file not found: $file"; exit 1; }
case "$lang" in
  en)    sections='What it is;What it is not;Quickstart;Install|Run from source;How to test;Decisions;License'
         quick='Quickstart' ;;
  pt-BR) sections='O que é;O que não é;Começar em 30s;Instalação|Rodar a partir do código;Como testar;Decisões;Licença'
         quick='Começar em 30s' ;;
  *) echo "FAIL: unknown --lang '$lang' (use en or pt-BR)"; exit 2 ;;
esac

dir=$(dirname "$file")
fails=0
fail() { echo "FAIL: $1"; fails=$((fails + 1)); }

# Body = file without fenced code blocks (headings, images and links inside examples do not count).
body=$(awk '/^[ \t]*```/ { f = !f; next } !f' "$file")

# 1. Required sections (level-2 headings). "A|B" means either one.
oldifs=$IFS; IFS=';'
for sec in $sections; do
  IFS=$oldifs
  if ! printf '%s\n' "$body" | grep -Eiq "^##[[:space:]]+($sec)[[:space:]]*$"; then
    fail "missing section: $(printf '%s' "$sec" | sed 's/|/ or /g')"
  fi
  IFS=';'
done
IFS=$oldifs

# 2. Quickstart must contain a code block.
if ! awk -v name="$quick" '
  /^[ \t]*```/ { if (on) found = 1 }
  /^## / { on = (tolower($0) == tolower("## " name)) }
  END { exit !found }' "$file"; then
  fail "Quickstart has no code block"
fi

# 3. Images: every <img>/![]() needs alt text; at least one local image must exist on disk.
srcs=$(printf '%s\n' "$body" | grep -Eo '!\[[^]]*\]\([^) ]+|<img[^>]*>' || true)
local_ok=0
oldifs=$IFS; IFS='
'
for img in $srcs; do
  case "$img" in
    '!['*) alt=$(printf '%s' "$img" | sed -E 's/^!\[([^]]*)\].*/\1/')
           src=$(printf '%s' "$img" | sed -E 's/^!\[[^]]*\]\(//') ;;
    *)     alt=$(printf '%s' "$img" | sed -nE 's/.*[[:space:]]alt="([^"]*)".*/\1/p')
           src=$(printf '%s' "$img" | sed -nE 's/.*[[:space:]]src="([^"]*)".*/\1/p') ;;
  esac
  if [ -z "$(printf '%s' "$alt" | tr -d '[:space:]')" ]; then fail "image without alt text: $src"; fi
  case "$src" in
    http://*|https://*) ;;
    '') ;;
    *) if [ -f "$dir/$src" ]; then local_ok=1; else fail "image file not found: $src"; fi ;;
  esac
done
IFS=$oldifs
[ "$local_ok" -eq 1 ] || fail "no local image present (hero print/GIF is required)"

# 4. Local links must resolve (anchors and URLs are not checked).
links=$(printf '%s\n' "$body" | grep -Eo '\]\([^) ]+\)|href="[^"]+"' \
  | sed -E 's/^\]\(//; s/\)$//; s/^href="//; s/"$//' || true)
oldifs=$IFS; IFS='
'
for l in $links; do
  case "$l" in http://*|https://*|mailto:*|'#'*) continue ;; esac
  path=${l%%#*}
  [ -n "$path" ] || continue
  [ -e "$dir/$path" ] || fail "broken local link: $l"
done
IFS=$oldifs

# 5. No placeholders or unfinished markers anywhere (code blocks included).
grep -Eni '\b(TODO|TBD|FIXME)\b|lorem ipsum' "$file" | while IFS= read -r m; do echo "FAIL: unfinished marker at line $m"; done | grep . && fails=$((fails + 1))
grep -En '\bPROJECT\b|<[A-Z][A-Z_]{2,}>|YOUR[-_ ](NAME|REPO)' "$file" | while IFS= read -r m; do echo "FAIL: template placeholder at line $m"; done | grep . && fails=$((fails + 1))
grep -n '<!--' "$file" | while IFS= read -r m; do echo "FAIL: template comment left at line $m"; done | grep . && fails=$((fails + 1))

# 6. Obvious secrets.
grep -En 'ghp_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|sk-[A-Za-z0-9]{20,}|AKIA[0-9A-Z]{16}|-----BEGIN [A-Z ]*PRIVATE KEY-----' "$file" \
  | while IFS= read -r m; do echo "FAIL: possible secret at line ${m%%:*}"; done | grep . && fails=$((fails + 1))

if [ "$fails" -gt 0 ]; then
  echo "$file: $fails problem group(s)"
  exit 1
fi
echo "OK: $file passes the automated checklist"
