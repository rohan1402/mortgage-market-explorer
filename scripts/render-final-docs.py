"""Export the existing Markdown to two meeting-ready HTML documents.

Run: python -m pip install markdown beautifulsoup4
     python scripts/render-final-docs.py
No application dependencies or source content are changed.
"""
from pathlib import Path
from urllib.parse import urlsplit, quote
import base64
import html
import json
import re
import markdown
from bs4 import BeautifulSoup

ROOT = Path(__file__).resolve().parents[1]
DOCS = ROOT / 'docs'
REPO = 'https://github.com/rohan1402/mortgage-market-explorer/'
RAW = 'https://raw.githubusercontent.com/rohan1402/mortgage-market-explorer/main/'


def convert(name):
    text = re.sub(r'<!--.*?-->', '', (DOCS / name).read_text(encoding='utf-8'), flags=re.S)
    soup = BeautifulSoup(markdown.markdown(text, extensions=['tables', 'fenced_code', 'toc']), 'html.parser')
    for a in soup.select('a[href]'):
        target = a['href']
        if target.startswith('#') or urlsplit(target).scheme:
            continue
        part, sep, anchor = target.partition('#')
        local = (DOCS / part).resolve()
        rel = local.relative_to(ROOT).as_posix()
        a['href'] = REPO + ('tree/main/' if local.is_dir() else 'blob/main/') + quote(rel) + (sep + anchor if sep else '')
    for th in soup.select('th'):
        th['scope'] = 'col'
    return soup


CSS = """
:root{--ink:#142e36;--teal:#126a70;--muted:#536871;--line:#d9e3e5;--paper:#fff;--back:#eef3f3}
*{box-sizing:border-box}html{scroll-behavior:smooth}body{margin:0;background:var(--back);color:var(--ink);font:16px/1.75 'Segoe UI',Arial,sans-serif}
a{color:#096b76;text-underline-offset:3px;overflow-wrap:anywhere}button{font:inherit;cursor:pointer;border:0;border-radius:8px;background:var(--teal);color:white;padding:10px 18px}button:focus-visible,a:focus-visible,input:focus-visible,textarea:focus-visible{outline:3px solid #d48b28;outline-offset:3px}
.bar{background:#142e36;color:white;padding:13px 4vw;display:flex;justify-content:space-between;align-items:center;gap:18px}.bar a{color:#d5eff0}.bar button{background:#e2f0ee;color:#142e36}
.layout{max-width:1320px;margin:34px auto;display:grid;grid-template-columns:240px minmax(0,1fr);gap:30px;padding:0 28px}aside{align-self:start;position:sticky;top:24px;font-size:14px}aside a{display:block;padding:9px 10px;border-left:2px solid var(--line);text-decoration:none;line-height:1.45;margin:5px 0}aside a:hover{background:#dce9e8}aside .small{font-size:12px;color:var(--muted)}
main{background:white;border:1px solid var(--line);border-radius:14px;padding:48px 54px;min-width:0}.eyebrow{text-transform:uppercase;letter-spacing:.16em;font-size:12px;font-weight:700;color:var(--teal)}h1{font:700 43px/1.1 Georgia,serif;letter-spacing:-1px;margin:15px 0}h2{font:700 28px/1.25 Georgia,serif;margin:46px 0 18px;padding-top:20px;border-top:1px solid var(--line);scroll-margin-top:24px}h3{font-size:19px;line-height:1.4;margin:28px 0 12px}p{margin:0 0 18px}li{margin:8px 0}.meta{color:var(--muted);font-size:14px}.metrics{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin:28px 0}.metric{padding:18px 14px;background:#edf5f3;border-radius:8px}.metric strong{font-size:25px;display:block;line-height:1.25}.metric span{font-size:12px;color:var(--muted)}blockquote{margin:24px 0;border-left:4px solid var(--teal);background:#f2f7f7;padding:16px 20px;font-size:14px}blockquote p:last-child{margin:0}
.table-scroll{overflow-x:auto;margin:22px 0}table{border-collapse:collapse;width:100%;font-size:13px;line-height:1.55}th{text-align:left;background:#e8f0f0;font-weight:650}th,td{padding:11px 12px;border-bottom:1px solid var(--line);vertical-align:top}tbody tr:nth-child(even){background:#f8faf9}code{font:13px/1.5 Consolas,monospace;overflow-wrap:anywhere}pre{white-space:pre-wrap;background:#eff3f4;padding:18px;border-radius:8px}.footer{font-size:12px;color:var(--muted);margin-top:40px;padding-top:18px;border-top:1px solid var(--line)}
.publish{max-width:1080px;margin:26px auto;padding:26px;background:#fff;border:1px solid var(--line);border-radius:12px}.publish h1{font-size:30px}.publish label{display:block;font-size:14px;font-weight:600;margin-top:15px}.publish input{width:100%;padding:9px;border:1px solid #a7b9bd;border-radius:5px;font:14px 'Segoe UI',sans-serif}.publish textarea{width:100%;height:240px;font:12px/1.5 Consolas,monospace;padding:12px}.publish ol{padding-left:24px}.notice{background:#fff4dd;border-left:4px solid #bd7c1b;padding:12px 16px;font-size:14px}.preview{max-width:1080px;margin:26px auto;background:#fff;padding:32px;border:1px solid var(--line);border-radius:12px}.actions{display:flex;gap:12px;align-items:center;flex-wrap:wrap;margin:18px 0}.status{font-size:14px;color:#126a70}
@media(max-width:900px){.layout{display:block;padding:0 14px;margin:18px auto}aside{position:static;margin-bottom:20px}aside nav{display:flex;flex-wrap:wrap;gap:4px}aside a{font-size:12px;padding:5px}main{padding:28px 24px}h1{font-size:34px}.publish,.preview{margin:14px;padding:20px}}
@media(max-width:480px){body{font-size:15px}main{padding:24px 18px}.metrics{grid-template-columns:1fr}.metric{padding:12px 16px}.metric strong{font-size:23px}h1{font-size:31px}h2{font-size:25px}.bar{font-size:13px}.bar button{padding:8px 12px}}
@media print{@page{size:A4;margin:18mm 16mm}body{background:white;color:#111;font-size:10.5pt;line-height:1.5}.bar,aside,.publish,.no-print{display:none!important}.layout{display:block;margin:0;padding:0;max-width:none}main,.preview{margin:0;padding:0;border:0;border-radius:0;max-width:none}.table-scroll{overflow:visible}h1{font-size:28pt}h2{font-size:18pt;break-after:avoid}h3{break-after:avoid}table{font-size:8.5pt}tr,blockquote,.metric{break-inside:avoid}thead{display:table-header-group}a{color:#183d44}p{orphans:3;widows:3}.metrics{display:grid;grid-template-columns:repeat(3,1fr)}.footer{font-size:8pt}}
"""


def document(title, body, script=''):
    return '<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>' + html.escape(title) + '</title><style>' + CSS + '</style></head><body>' + body + script + '</body></html>'


report = convert('final-report.md')
headings = [(h['id'], h.get_text()) for h in report.select('h2[id]')]
first = report.h2
for node in list(report.contents):
    if node is first:
        break
    node.extract()
for table in report.select('table'):
    wrap = report.new_tag('div', attrs={'class': 'table-scroll'})
    table.wrap(wrap)
nav = ''.join('<a href="#' + ident + '">' + html.escape(label) + '</a>' for ident, label in headings)
hero = '''<header><div class="eyebrow">Final report · Fall 2026</div><h1>Mortgage Market<br>Explorer</h1><p class="meta">Data Management for Advanced Data Science Applications<br>Alex Goferman · Rohan Pant · Junemo Moon · Juhun Kim</p><p>Four guided investigations. Five years of New Jersey mortgage records. A measured account of what we built and how it behaves at scale.</p><div class="metrics"><div class="metric"><strong>1,856,124</strong><span>cleaned application records</span></div><div class="metric"><strong>3 scales</strong><span>10k · 100k · full dataset</span></div><div class="metric"><strong>135 plans</strong><span>9 SQL statements × 3 scales × 5 runs</span></div></div><blockquote><p><strong>Evidence:</strong> December 7 API query versions measured December 7, 2026 on PostgreSQL 18.7 / Ubuntu WSL2. Historical PostgreSQL 16 experiments are labeled separately. This reading edition was prepared December 10 from the report source.</p></blockquote></header>'''
body = '<div class="bar"><span>MME / FINAL REPORT</span><button onclick="window.print()">Print / Save as PDF</button></div><div class="layout"><aside><div class="eyebrow">Contents</div><nav>' + nav + '</nav><p class="small">Reading edition · December 10, 2026<br>Supporting links point to the GitHub repository. Deployed validation was rechecked December 10.</p></aside><main>' + hero + str(report) + '<div class="footer">Mortgage Market Explorer · Final Report · Source: docs/final-report.md<br>Prepared for team review. This file reads offline; evidence links require access to the repository.</div></main></div>'
(DOCS / 'final-report.html').write_text(document('Mortgage Market Explorer — Final Report', body), encoding='utf-8')

page = convert('final-page.md')
for node in page.select('h1,h2,h3'):
    level = int(node.name[1]) + 1
    node.name = f'h{level}'
styles = {
    'h2': 'font-size:30px;line-height:1.2;color:#153d46;margin:8px 0 20px;',
    'h3': 'font-size:23px;line-height:1.3;color:#153d46;border-bottom:2px solid #d9e7e6;padding-bottom:10px;margin:32px 0 16px;',
    'h4': 'font-size:18px;color:#175a63;margin:24px 0 12px;',
    'p': 'margin:0 0 16px;',
    'table': 'border-collapse:collapse;width:100%;font-size:14px;margin:18px 0;',
    'th': 'background-color:#e8f1f0;text-align:left;padding:10px;border:1px solid #cbdcdd;',
    'td': 'padding:10px;border:1px solid #cbdcdd;vertical-align:top;',
    'a': 'color:#096b76;text-decoration:underline;',
    'img': 'max-width:100%;height:auto;border:1px solid #d9e3e5;',
}
for tag, style in styles.items():
    for node in page.select(tag):
        node['style'] = style
for image in page.select('img'):
    image['src'] = RAW + (DOCS / image['src']).resolve().relative_to(ROOT).as_posix()
fragment = '<div style="max-width:1040px;margin:0 auto;font-family:Arial,sans-serif;line-height:1.7;color:#18343c;">' + str(page) + '</div>'
(DOCS / 'final-page-canvas-fragment.html').write_text(fragment, encoding='utf-8')
erd = 'data:image/png;base64,' + base64.b64encode((DOCS / 'images/erd.png').read_bytes()).decode()
preview = fragment.replace(RAW + 'docs/images/erd.png', erd)
intro = '''<section class="publish" lang="ko"><div class="eyebrow">Canvas publishing kit · 2026.12.10</div><h1>프로젝트 페이지 · 미리보기 &amp; 게시</h1><p>아래 미리보기는 조 모임에서 바로 보여줄 수 있습니다. Canvas에는 <strong>이 파일 전체가 아닌 ‘Canvas용 HTML 복사’로 얻은 본문</strong>을 붙여 넣으세요.</p><div class="notice"><strong>게시 전:</strong> 보고서·벤치마크는 GitHub main에 있습니다. 이번 수정 PR을 merge한 뒤 최신 내용과 링크를 확인하세요. 보고서를 Canvas에 올렸다면 아래에 해당 링크를 입력하세요. 여기서는 Canvas에 자동 게시하지 않습니다.</div><ol><li>수업 또는 조별 Canvas의 기존 프로젝트 페이지에서 <strong>Edit</strong>를 누릅니다. 새 페이지 작성 권한이 있으면 <strong>Pages → + Page</strong>도 가능합니다.</li><li>아래 <strong>Canvas용 HTML 복사</strong>를 누릅니다.</li><li>Canvas 본문 편집기의 <strong>HTML Editor / &lt;/&gt;</strong>로 전환해 붙여 넣습니다. 기존 중간발표 내용을 보관할지 확인한 뒤 교체하세요.</li><li>일반 편집기로 돌아와 표·링크를 확인합니다. ERD는 <strong>docs/images/erd.png</strong>를 Canvas에 업로드해 이미지로 넣으면 가장 안정적입니다. 아래 로컬 미리보기는 내장 이미지를 사용하지만, 복사한 본문은 GitHub 이미지 주소를 사용합니다.</li><li><strong>Save</strong>로 저장합니다. <strong>Save &amp; Publish</strong>가 표시되고 게시 권한이 있을 때만 그 버튼으로 게시하세요. 편집·게시 권한이 없으면 조 페이지 관리자/교수님에게 게시를 요청하세요.</li><li>다른 팀원 계정으로 페이지·그림·가이드·보고서 링크를 확인합니다. HTML 편집기가 제공되지 않으면 미리보기 본문을 선택해 일반 편집기에 복사한 뒤 표와 이미지를 확인하세요.</li></ol><label for="reportUrl">Canvas에 업로드한 보고서 링크 (선택 사항)</label><input id="reportUrl" type="url" placeholder="https://…/courses/…/files/…"><div class="actions"><button id="copy">Canvas용 HTML 복사</button><button id="select">HTML 코드 선택</button><a href="final-report.html">Final Report 읽기 버전 열기</a><a href="final-page-canvas-fragment.html" download>복사용 HTML 본문 다운로드</a></div><p id="status" class="status" role="status"></p><details id="codeBox"><summary>복사용 HTML 코드 보기</summary><textarea id="source" aria-label="Canvas에 붙여 넣을 HTML 코드" spellcheck="false"></textarea></details><p style="font-size:13px;margin-top:16px">공식 안내: <a href="https://community.instructure.com/en/instructure/kb/articles/662912-how-do-i-use-the-html-view-in-the-rich-content-editor">Canvas HTML 편집기</a> · <a href="https://community.instructure.com/en/instructure/kb/articles/660947-unknown">페이지 작성과 저장</a></p></section>'''
js = '''<script>
const fragment=__FRAGMENT__;
const reportDefault=__REPORT__;
const source=document.getElementById('source'), status=document.getElementById('status');
function update(){const v=document.getElementById('reportUrl').value.trim();let out=fragment;if(v){try{const u=new URL(v);if(!['http:','https:'].includes(u.protocol))throw Error();const doc=new DOMParser().parseFromString(fragment,'text/html');doc.querySelectorAll('a').forEach(a=>{if(a.href===reportDefault)a.setAttribute('href',u.href);});out=doc.body.innerHTML;status.textContent='보고서 링크를 반영했습니다.';}catch(e){status.textContent='보고서 링크는 https://로 시작하는 유효한 주소를 입력하세요.';return false;}}source.value=out;return true;}
document.getElementById('reportUrl').addEventListener('input',update);
document.getElementById('select').onclick=()=>{if(!update())return;document.getElementById('codeBox').open=true;source.focus();source.select();status.textContent='선택한 코드를 Ctrl+C로 복사하세요.';};
document.getElementById('copy').onclick=async()=>{if(!update())return;try{await navigator.clipboard.writeText(source.value);status.textContent='복사 완료. Canvas HTML 편집기에 붙여 넣으세요.';}catch(e){document.getElementById('codeBox').open=true;source.focus();source.select();status.textContent='브라우저에서 자동 복사가 허용되지 않았습니다. Ctrl+C로 복사하세요.';}};
update();
</script>'''.replace('__FRAGMENT__', json.dumps(fragment).replace('</', '<\\/')).replace('__REPORT__', json.dumps(REPO + 'blob/main/docs/final-report.md'))
(DOCS / 'final-page-canvas.html').write_text(document('Mortgage Market Explorer — Canvas Publishing Kit', intro + '<section class="preview" aria-label="Project page preview">' + preview + '</section>', js), encoding='utf-8')
print('Created docs/final-report.html and docs/final-page-canvas.html')
