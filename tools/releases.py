import sys, os, re, json, urllib.request
# Refresh the bundled release snapshot from GitHub and write the latest release
# into the home page download block, so the page is right even before JS runs.
REPO = "iissannaik/Mornye-Neo"
d = sys.argv[1]

headers = {"Accept": "application/vnd.github+json", "User-Agent": "mornye-site-build"}
if os.environ.get("GITHUB_TOKEN"):
    headers["Authorization"] = f"Bearer {os.environ['GITHUB_TOKEN']}"
req = urllib.request.Request(f"https://api.github.com/repos/{REPO}/releases?per_page=10", headers=headers)
rel = [r for r in json.load(urllib.request.urlopen(req, timeout=20)) if not r.get("draft") and not r.get("prerelease")]
if not rel:
    json.dump([], open(os.path.join(d, "assets/releases.json"), "w"), ensure_ascii=False)
    p = os.path.join(d, "index.html")
    t = open(p).read()
    t = re.sub(r'<h2 id="getTitle">Get [^<]*</h2>', '<h2 id="getTitle">Get Mornye Neo</h2>', t)
    t = re.sub(r'<p class="meta" id="getMeta">Released [^<]*?(?= ·|</p>)', '<p class="meta" id="getMeta">No releases yet', t)
    t = re.sub(r'<ul class="dl grouped" id="getList">[\s\S]*?</ul>', '<ul class="dl grouped" id="getList"></ul>', t, count=1)
    t = t.replace('<p class="meta" id="getMeta">No releases yet · SHA-256 checksums included</p>', '<p class="meta" id="getMeta">No releases yet</p>')
    open(p, "w").write(t)
    print("no releases yet")
    sys.exit(0)
keep = ("tag_name", "name", "published_at", "html_url", "body")
snap = [{**{k: r.get(k) for k in keep},
         "assets": [{k: a.get(k) for k in ("name", "size", "download_count", "browser_download_url")} for a in r["assets"]]}
        for r in rel]
json.dump(snap, open(os.path.join(d, "assets/releases.json"), "w"), ensure_ascii=False)

latest = snap[0]
ver = latest["tag_name"].lstrip("v")
from datetime import datetime
day = datetime.strptime(latest["published_at"][:10], "%Y-%m-%d")
date = f"{day.day} {day:%B %Y}"
url = {}
for a in latest["assets"]:
    n = a["name"]
    if re.search(r"arm64.*\.apk$", n, re.I): url["arm64"] = a["browser_download_url"]
    elif re.search(r"arm32.*\.apk$", n, re.I): url["arm32"] = a["browser_download_url"]
    elif re.search(r"universal.*\.apk$", n, re.I): url["universal"] = a["browser_download_url"]
assert len(url) == 3, url

p = os.path.join(d, "index.html")
t = open(p).read()
t, k1 = re.subn(r'<h2 id="getTitle">Get [^<]*</h2>', f'<h2 id="getTitle">Get Mornye Neo {ver}</h2>', t)
t, k2 = re.subn(r'<p class="meta" id="getMeta">[^<]*</p>',
                f'<p class="meta" id="getMeta">Released {date} · SHA-256 checksums included</p>', t)
rows = "".join(
    f'<li><a data-file="{key}" href="{url[key]}"><span class="ms fill">android</span>'
    f'<span><b>{label}</b><small>{note}</small></span><span class="ms go">download</span></a></li>'
    for key, label, note in (
        ("arm64", "arm64 APK", "Most Android phones"),
        ("arm32", "arm32 APK", "Older 32-bit devices"),
        ("universal", "universal APK", "Works on any Android device"),
    )
)
t, k3 = re.subn(r'<ul class="dl grouped" id="getList">[\s\S]*?</ul>',
                f'<ul class="dl grouped" id="getList"><li class="os"><span class="os-name">Android</span><ul>{rows}</ul></li></ul>', t, count=1)
assert k1 == 1 and k2 == 1 and k3 == 1, (k1, k2, k3)
open(p, "w").write(t)
print("releases ok", latest["tag_name"], date)
