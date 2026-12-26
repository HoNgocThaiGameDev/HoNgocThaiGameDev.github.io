"""Builds the static pages. Run from the repo root: python tools/build.py"""
import json
from html import escape as e
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITE = "https://hongocthaigamedev.github.io"
PLAY = "https://play.google.com/store/apps/details?id="

# Line icons on a 24 px grid.
ICONS = {
    "arrow": "M5 12h14M13 6l6 6-6 6", "up": "M12 19V5M6 11l6-6 6 6", "info": "M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M12 11v5M12 8h.01",
    "pad": "M7 7h10a5 5 0 0 1 4.8 6.4l-.9 3a2.6 2.6 0 0 1-4.4 1L14.5 15h-5l-2 2.4a2.6 2.6 0 0 1-4.4-1l-.9-3A5 5 0 0 1 7 7M8 9.5v3M6.5 11h3M15 11h.01M17.5 11h.01",
    "flask": "M9 3h6M10 3v6l-5.5 9A2 2 0 0 0 6.2 21h11.6a2 2 0 0 0 1.7-3L14 9V3M7.5 15h9", "user": "M12 4a4 4 0 1 0 0 8a4 4 0 1 0 0-8M4.5 21a7.5 7.5 0 0 1 15 0",
    "chat": "M4 5h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1h-8l-5 4v-4H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1M8 11h.01M12 11h.01M16 11h.01",
    "bag": "M5 8h14l1 13H4zM8.5 11V7a3.5 3.5 0 0 1 7 0v4", "compass": "M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M15.5 8.5l-2 5-5 2 2-5z",
    "event": "M4 6h16v15H4zM4 10h16M8 3v4M16 3v4M12 12.5l.9 1.8 2 .3-1.45 1.4.35 2-1.8-.95-1.8.95.35-2-1.45-1.4 2-.3z",
    "server": "M4 4h16v7H4zM4 13h16v7H4zM8 7.5h.01M8 16.5h.01M12 7.5h5M12 16.5h5", "code": "M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16",
    "download": "M12 4v11M7 11l5 5 5-5M5 20h14", "phone": "M8 2h8a1.5 1.5 0 0 1 1.5 1.5v17A1.5 1.5 0 0 1 16 22H8a1.5 1.5 0 0 1-1.5-1.5v-17A1.5 1.5 0 0 1 8 2M11 18.5h2",
    "calendar": "M4 6h16v15H4zM4 10h16M8 3v4M16 3v4", "building": "M5 21V4h9v17M14 9h5v12M3 21h18M8.5 8h2M8.5 12h2M8.5 16h2", "rocket": "M9 15l-3-3c1-5 5-9 14-9 0 9-4 13-9 14zM9 15l-4 4M14.5 9.5h.01M6 12H3l3-4M12 18v3l4-3",
    "briefcase": "M3 8h18v12H3zM9 8V5h6v3M3 13h18", "store": "M6 3.5l14 8.5-14 8.5zM6 3.5l9.5 11.2M6 20.5l9.5-11.2",
    "github": "M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0 0 20 4.77 5.07 5.07 0 0 0 19.91 1S18.73.65 16 2.48a13.38 13.38 0 0 0-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 0 0 9 18.13V22",
    "film": "M3 5h18v14H3zM10 9l5 3-5 3z",
    "pointer": "M9 11V5a1.8 1.8 0 0 1 3.6 0v5l5 1.2a2 2 0 0 1 1.5 2.3L18 21h-7.5l-5-6.5a1.7 1.7 0 0 1 2.5-2.2zM5 5a6 6 0 0 1 1-2M16 5a6 6 0 0 0-1-2",
    "bug": "M9 7V6a3 3 0 0 1 6 0v1M12 20a6 6 0 0 1-6-6v-3a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v3a6 6 0 0 1-6 6M12 20v-9M6 13H2M22 13h-4M6.5 9L3 7M17.5 9L21 7M6.5 17L3 19M17.5 17l3.5 2",
    "image": "M4 4h16v16H4zM9 7.5a1.5 1.5 0 1 0 0 3a1.5 1.5 0 1 0 0-3M4 17l5-4 3 2.5 4-4.5 4 4", "bird": "M16 7h.01M3.4 18H12a8 8 0 0 0 8-8V7a4 4 0 0 0-7.3-2.3L2 20M20 7l2 .5-2 .5M10 18v3M14 17.7V21M7 18a6 6 0 0 0 3.8-10.6",
    "camera": "M3 8h4l2-3h6l2 3h4v11H3zM12 10a3 3 0 1 0 0 6a3 3 0 1 0 0-6", "gift": "M3 8h18v4H3zM5 12v9h14v-9M12 8v13M12 8c-5 0-5-5-2.5-5S12 8 12 8c0 0 0-5 2.5-5S17 8 12 8",
    "crosshair": "M12 5a7 7 0 1 0 0 14a7 7 0 1 0 0-14M12 2v5M12 17v5M2 12h5M17 12h5", "star": "M12 3l2.7 5.7 6.3.8-4.6 4.3 1.2 6.2-5.6-3.1L6.4 20l1.2-6.2L3 9.5l6.3-.8z",
    "bolt": "M13 2L4 14h7l-1 8 9-12h-7z", "skull": "M5 16a8 8 0 1 1 14 0l-2 2v3H7v-3zM9 12h.01M15 12h.01M12 18v3", "layers": "M12 3l9 5-9 5-9-5zM3 12.5l9 5 9-5M3 17l9 5 9-5",
    "loop": "M4 11a8 5 0 0 1 14-3l2 2M20 5v5h-5M20 13a8 5 0 0 1-14 3l-2-2M4 19v-5h5", "box": "M12 3l8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9",
    "move": "M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3", "puzzle": "M4 8h4.5a2 2 0 1 1 3.5 0H16v4.5a2 2 0 1 1 0 3.5v5H4z", "clock": "M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M12 7v5l3.5 2",
    "split": "M12 21v-7M12 14L5 7M12 14l7-7M5 12V7h5M14 7h5v5",
    "save": "M4 4h13l3 3v13H4zM8 4v5h7V4M8 20v-6h8v6", "chart": "M4 4v16h16M8 16v-4M12 16V8M16 16v-6", "sliders": "M4 7h9M17 7h3M15 5v4M4 17h3M11 17h9M9 15v4M4 12h16",
    "shield": "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM8.5 12l2.5 2.5 4.5-5", "check": "M5 4h14v17H5zM8.5 9l1.5 1.5L12.5 8M8.5 15l1.5 1.5 2.5-2.5M15 9.5h1M15 15.5h1", "coin": "M12 4a8 8 0 1 0 0 16a8 8 0 1 0 0-16M12 8v8M9.5 10h5M9.5 14h5",
}

def svg(name, cls=""):
    return f'<svg{f" class={cls}" if cls else ""} viewBox="0 0 24 24" aria-hidden="true"><path d="{ICONS[name]}"/></svg>'

def pic(name, label, tab=True):
    """An icon that stands in for words: tooltip for the eye, label for screen readers."""
    return f'<span class="ic" role="img"{" tabindex=0" if tab else ""} aria-label="{e(label)}" data-tip="{e(label)}">{svg(name)}</span>'

def flow(steps, plain=False):
    return f'<ol class="flow{" plain" if plain else ""}">{"".join(f"<li><i>{svg(n)}</i><span>{e(l)}</span></li>" for n, l in steps)}</ol>'

ARROW = svg("arrow", "arrow")

SOLO = "This is a personal project. I made it on my own."

GAMES = [
    dict(slug="colony-flow", role_icon="bag", loop=[("pointer","Tap a box"),("bug","Ants pick up matching blocks"),("image","The picture is cleared")], tech=[],
         started="Feb 2026", released="Jun 2026", name="Colony Flow!", role="Shop and LiveOps content", kind="Ant colony puzzle", tone="peach",
         publisher="ABI Games (publisher)", studio="HD Game (studio)", downloads="5M+", play=PLAY + "com.abi.colony.flow", icon="icon_cf",
         cover=["cf_3", "cf_6"], shots=["cf_1", "cf_3", "cf_4", "cf_6"], shape="tall",
         lead="A relaxing puzzle where ants carry a pixel-art picture back to the nest, block by block.",
         parts=[("My part", ["I was a fresher game developer at HD Game, a partner studio of OneSoft, from October 2025 to September 2026.", "I worked on the in-game shop and made content for some of the LiveOps events."]),
                ("The game", ["Players tap a box to send out ants of one color. The ants pick up every matching block.",
                              "There are only five slots, so the order of the boxes decides the level."])]),
    dict(slug="bird-sort", role_icon="compass", loop=[("pointer","Tap a bird"),("bird","It flies to a matching nest"),("camera","New birds join the photo album"),("gift","Album rewards")], tech=[],
         started="Sep 2026", released="Oct 2026", name="Bird Sort: Nest Puzzle", role="Product owner", kind="Bird sorting puzzle", tone="leaf",
         publisher="Lihuhu Publishing Pte. Ltd.", downloads="10K+", play=PLAY + "and.lhhpub.bird.sort", icon="icon_bs",
         cover=["bs_1", "bs_3"], shots=["bs_1", "bs_2", "bs_3", "bs_4"], shape="tall",
         lead="A cozy puzzle where every level is a flock of colorful birds waiting to go home.",
         parts=[("My part", ["I have been a game product owner at Lihuhu Publishing Pte. Ltd. since September 2026.", "I take Bird Sort features from idea to prototype.", "I work on LiveOps events, A/B tests and remote config."]),
                ("The game", ["Players tap a bird to send it to a matching nest. Birds with no nest wait in a small holding row.",
                              "New birds go into a photo album with coin rewards."])]),
    dict(slug="hyper-gunner", role_icon="user", loop=[("crosshair","Clear waves"),("star","Gain EXP"),("bolt","Choose a perk"),("skull","Beat the boss")], tech=["Unity 2022.3","C#","URP","Photon Fusion 2","Firebase","VContainer","UniTask","Jenkins","Fastlane"],
         started="Sep 2025", updated="Apr 2026", name="Hyper Gunner Online", role="Solo project", kind="Top-down survivor shooter", tone="night",
         publisher=None, downloads=None, play=PLAY + "com.DefaultCompany.HyperGunner", icon="icon_hg",
         video="https://drive.google.com/file/d/1WqkOJWwkruTGs9fmKhWGQRR6GihPHoU0/view",
         cover=["hg_1"], shots=["hg_1", "hg_5", "hg_3", "hg_6"], shape="wide",
         lead="A top-down shooter with monster waves, boss fights, co-op and PvP.",
         parts=[("My part", [SOLO]), ("Product", ["The loop is short: clear waves, gain EXP, choose a perk, beat the boss.",
                             "Quests, battle pass, daily rewards and a leaderboard bring players back."]),
                ("Engineering", ["Lobby and sessions run on Photon Fusion 2 Shared Mode.",
                                 "One IBackendService contract has offline, Firebase and WebSocket/SQL versions. It covers saves, purchases, ranking, social features and GM tools."])]),
    dict(slug="conveyer-craze", role_icon="user", loop=[("layers","Pick matching cards"),("loop","They ride the conveyor belt"),("box","Fill every box")], tech=["Unity 2022.3","C#","Unity Splines","DOTween","Google Mobile Ads","Unity IAP"],
         started="May 2025", released="May 2026", name="Conveyer Craze: Card Sort", role="Solo project", kind="3D conveyor puzzle", tone="steel",
         publisher=None, downloads=None, play=PLAY + "com.NebulaSoftStudio.ConveyerCrazeCardSortPuzzle", icon="icon_cc",
         video="https://drive.google.com/file/d/13uM9Clp1OSWHNPoUWi7ML1pGx7ZwWjDM/view",
         cover=["cc_4", "cc_7"], shots=["cc_4", "cc_5", "cc_7"], shape="tall",
         lead="A 3D card-sorting puzzle where matching cards ride a conveyor belt into their boxes.",
         parts=[("My part", [SOLO]), ("Product", ["Players send matching cards onto the belt and fill every box before the deck overflows.",
                             "Coins pay for helpers such as shuffle, backed by rewarded ads and IAP."]),
                ("Engineering", ["Card packs are generated per level with color balancing and box capacity rules.",
                                 "The conveyor follows a spline, with spawn-point filtering, box refill and a retry flow when the deck is full."])]),
    dict(slug="cute-animal-slide-rescue", role_icon="user", loop=[("move","Slide the blocks"),("puzzle","Complete the animal picture"),("clock","Beat the timer"),("bolt","Use boosters")], tech=[],
         started="Jul 2025", released="Jul 2026", name="Cute Animal Slide Rescue", role="Solo project", kind="Sliding picture puzzle", tone="plum",
         publisher=None, downloads=None, play=PLAY + "com.NebulaSoftStudio.CuteAnimalSlideRescue", icon="icon_ca",
         cover=["ca_3", "ca_6"], shots=["ca_2", "ca_3", "ca_4", "ca_6"], shape="tall",
         lead="A sliding puzzle where blocks come together to complete pictures of animals.",
         parts=[("My part", [SOLO]), ("The game", ["Players slide blocks around a board until each animal picture is whole, before the timer runs out.",
                              "Boards get larger and hold more animals as the levels go on."]),
                ("Boosters", ["Boosters unlock one at a time. They can freeze the timer, knock off a small chunk or slide a block through others."])]),
]

PLAY = ('<svg viewBox="0 0 24 24" aria-hidden="true">'
        + "".join(f'<path fill="{c}" stroke="{c}" d="{d}"/>' for c, d in [
            ("#00a0ff", "M4 2.6v18.8L13 12z"), ("#00c853", "M4 2.6L13 12l3.3-3z"),
            ("#ff3a44", "M4 21.4L13 12l3.3 3z"), ("#ffb900", "M16.3 9L13 12l3.3 3 5.2-3z")]) + "</svg>")

# Filled marks in their own colors, so they stand out on the dark contact card.
LINKS = [(c, n, u, f'<svg viewBox="{b}" aria-hidden="true"><path fill-rule="evenodd" d="{d}"/></svg>') for c, n, u, b, d in [
    ("in", "LinkedIn", "https://www.linkedin.com/in/ngoc-thai-ho-a8a9153b6", "0 0 24 24",
     "M3.5 9h4v12h-4zM5.5 3a2.25 2.25 0 1 1 0 4.5a2.25 2.25 0 0 1 0-4.5M10 9h3.8v1.7c.6-1.1 1.9-2 3.8-2 3.6 0 4.4 2.3 4.4 5.4V21h-4v-6.1c0-1.5 0-3-2-3s-2.1 1.5-2.1 2.9V21H10z"),
    ("gh", "GitHub", "https://github.com/HoNgocThaiGameDev", "0 0 16 16",
     "M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0 0 16 8c0-4.42-3.58-8-8-8z"),
    ("yt", "YouTube", "https://www.youtube.com/@thai643", "0 0 24 24",
     "M5 4.5h14a4 4 0 0 1 4 4v7a4 4 0 0 1-4 4H5a4 4 0 0 1-4-4v-7a4 4 0 0 1 4-4M9.8 8.3v7.4L16.2 12z")]]
SOCIAL = "".join(f'<a class="{c}" href="{u}" aria-label="{n}" data-tip="{n}">{mark}</a>' for c, n, u, mark in LINKS)
HELLO = "".join(f'<a class="{c}" href="{u}">{mark}{n}</a>' for c, n, u, mark in LINKS[:2])

# Newest first. Store months come from Google Play; job dates and the months a game was started come from Thai.
JOBS = [("Sep 2026 \u2013 now", "Game product owner", "Lihuhu Publishing Pte. Ltd.", "bird-sort", "Taking Bird Sort features from idea to prototype. LiveOps events, A/B tests and remote config."),
        ("Oct 2025 \u2013 Sep 2026", "Fresher game developer", "HD Game, a partner studio of OneSoft", "colony-flow", "Colony Flow! shop and content for some LiveOps events."),
        ("2023 \u2013 Jul 2025", "Intern game developer", "Brayang Studio", "", "Learned game development, trained by Cao Minh Khoa, senior game developer at VNG.")]

def timeline():
    by = {g["slug"]: g for g in GAMES}
    def icon(s, size):
        return f'<img src="/assets/{by[s]["icon"]}.webp" width="{size}" height="{size}" alt="{e(by[s]["name"])}" loading="lazy">'
    jobs = "".join(f'<li{" class=now" if when.endswith("now") else ""}><div><p class="when">{when}</p><h3>{role}</h3><p class="at">{at}</p>{f"<p>{text}</p>" if text else ""}</div>'
                   f'{f"""<a href="/games/{s}/" data-tip="{e(by[s]["name"])}">{icon(s, 60)}</a>""" if s else ""}</li>' for when, role, at, s, text in JOBS)
    return f'''<section class="wrap time" id="timeline">
<h2>{svg("briefcase")}Experience</h2><ol class="jobs">{jobs}</ol></section>'''

# From the READMEs of the public repos: topic, pictures, tags, full text, repo.
RESEARCH = [
    ("Realtime networking", [("phone", "Unity C# SDK"), ("bolt", "WebSocket and UDP"), ("server", "Go server")],
     ["Go", "Unity C#", "WebSocket", "UDP"],
     "What does it take to run rooms and live events without Photon? A Go server and a Unity C# SDK: WebSocket for rooms and control, UDP for the realtime path. An experiment, not used in a released game.",
     "HyperGunnerOnline-RealtimeSDK"),
    ("Reusable game framework", [("save", "Saves"), ("film", "Ads"), ("coin", "Purchases"), ("sliders", "Remote config"), ("chart", "Analytics")],
     ["Unity 6", "C#", "Firebase", "Unity IAP"],
     "How much of a casual game can be shared with the next one? Saves, ads, purchases, remote config, analytics and UI as Unity modules. The analytics module records level attempts, ads and purchases. A new game adds only its own rules, levels and scenes.",
     "GameFrameWorkPackage"),
]

def slug(text):
    return text.lower().replace(" ", "-")

def tags(names):
    return f'<p class="tags">{"".join(f"<span>{e(x)}</span>" for x in names)}</p>' if names else ""

def research():
    cards = "".join(f'''<li id="{slug(topic)}"><div class="head"><h2>{topic}</h2><a class="round" href="https://github.com/HoNgocThaiGameDev/{repo}" aria-label="{topic}, code on GitHub" data-tip="Code on GitHub">{svg("github")}</a></div>
<p>{e(text)}</p>{flow(steps, i > 0)}{tags(names)}</li>'''
                    for i, (topic, steps, names, text, repo) in enumerate(RESEARCH))
    return f'<div class="wrap research"><ul>{cards}</ul></div>'

def img(name, alt="", lazy=True):
    return f'<img src="/assets/{name}.webp" alt="{e(alt)}"{" loading=lazy" if lazy else ""}>'

def words(text):
    """Headline with each word in a span, so CSS can bring them in one by one."""
    return " ".join(f'<span style="--i:{i}">{e(w)}</span>' for i, w in enumerate(text.split()))

def letters(*lines):
    """Home headline: every letter springs in on its own. Screen readers get the plain text."""
    i, out = 0, []
    for line in lines:
        ws = []
        for w in line.split():
            ls, start = "", i
            for ch in w:
                ls += f'<i style="--i:{i}">{e(ch)}</i>'
                i += 1
            ws.append(f'<u style="--s:{start}">{ls}</u>')
        out.append(f'<span>{" ".join(ws)}</span>')
    return f'<h1 class="pop" aria-label="{e(" ".join(lines))}"><span aria-hidden="true">{"".join(out)}</span></h1>'

PAGES = []

def page(path, title, desc, body, here="", file="index.html"):
    nav = "".join(f'<a href="{u}" aria-label="{n}" data-tip="{n}"{" aria-current=page" if here == n else ""}>{svg(i)}<span>{n}</span></a>'
                  for n, u, i in (("Work", "/", "pad"), ("Research", "/research/", "flask"), ("About", "/about/", "user"), ("Contact", "#contact", "chat")))
    url = SITE + "/" + path
    head = "" if file == "404.html" else f'<link rel="canonical" href="{url}">\n'
    if not path and head:
        person = {"@context": "https://schema.org", "@type": "Person", "name": "Ho Ngoc Thai", "url": url, "jobTitle": "Game product owner",
                  "worksFor": {"@type": "Organization", "name": "Lihuhu Publishing Pte. Ltd."}, "sameAs": [u for _, _, u, _ in LINKS]}
        head += f'<script type="application/ld+json">{json.dumps(person)}</script>\n'
    if head:
        PAGES.append(url)
    out = f'''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{e(title)}</title>
<meta name="description" content="{e(desc)}">
{head}<meta property="og:title" content="{e(title)}">
<meta property="og:description" content="{e(desc)}">
<meta property="og:type" content="website">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{SITE}/assets/share.png">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#15121e">
<link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'><rect width='32' height='32' rx='8' fill='%235a24d6'/><path d='M10 8v16M22 8v16M10 16h12' stroke='white' stroke-width='4'/></svg>">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;600;700&display=swap">
<link rel="stylesheet" href="/style.css">
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header><div class="wrap top"><a class="name" href="/">Ho Ngoc Thai</a><nav aria-label="Main">{nav}</nav></div></header>
<main id="main">
{body}
</main>
<footer id="contact"><div class="wrap">
  <div class="talk"><div><h2>Let's talk</h2><p>I'm open to game development, product and game backend work.</p><p>I'm also open to training small AI models that learn how each player behaves, so the game can adapt to them.</p></div>
  <div class="links">{SOCIAL}<a class="top-link" href="#" aria-label="Back to top" data-tip="Back to top">{svg("up")}</a></div></div>
</div></footer>
<script src="/neurons.js" defer></script>
</body>
</html>
'''
    f = ROOT / path / file
    f.parent.mkdir(parents=True, exist_ok=True)
    f.write_text(out, encoding="utf-8", newline="\n")

def slider(g):
    n = len(g["shots"])
    pics = "".join(f'<li><img src="/assets/{s}.webp" alt="{e(g["name"])} screenshot {i}" draggable="false"></li>' for i, s in enumerate(g["shots"], 1))
    dots = "".join(f'<button aria-label="Screenshot {i} of {n}"></button>' for i in range(1, n + 1))
    return f'''<section class="slider {g['shape']}" aria-label="Screenshots">
<ul class="track" tabindex="0" aria-label="{e(g['name'])} screenshots">{pics}</ul>
<div class="controls" hidden><button class="prev" aria-label="Previous screenshot">{ARROW}</button><div class="dots">{dots}</div><button class="after" aria-label="Next screenshot">{ARROW}</button></div>
</section>'''

def dates(g):
    """Icon, label and text: the month work started, then the release or last update."""
    if g.get("released"):
        return "calendar", "Started", f"{g['started']}, released {g['released']}"
    return "loop", "Started", f"{g['started']}, updated {g['updated']}"

def tile(g, lazy=True):
    pics = "".join(img(c, lazy=lazy) for c in g["cover"])
    meta = [("download", "Downloads", g["downloads"]), dates(g)]
    meta = "".join(f'<span title="{k}">{svg(ic)}<span class="sr">{k}: </span>{v}</span>' for ic, k, v in meta if v)
    return f'''<a class="tile {g['tone']}" href="/games/{g['slug']}/">
  <div class="cover {g['tone']} {g['shape']}">{pics}</div>
  <div class="info"><img src="/assets/{g['icon']}.webp" width="52" height="52" alt="" style="view-transition-name:{g['slug']}"{" loading=lazy" if lazy else ""}><div><h3>{e(g['name'])}</h3><p>{e(g["role"])}</p></div></div>
  <p class="about">{e(g["lead"])}</p>
  <p class="meta">{meta}</p>
</a>'''

def game(i, g):
    nxt = GAMES[(i + 1) % len(GAMES)]
    facts = [(g["role_icon"], "My part", g["role"]), ("building", "Studio", g.get("studio")), ("rocket", "Publisher", g["publisher"]), ("download", "Downloads", g["downloads"]),
             dates(g), ("phone", "Platform", "Android")]
    dl = "".join(f"<div{' class=when-row' if k.startswith('Started') else ''}><dt>{pic(ic, k)}</dt><dd>{e(v)}</dd></div>" for ic, k, v in facts if v)
    parts = "".join(f'<section id="{slug(h)}"><h2>{e(h)}</h2><div>'f"{''.join(f'<p>{e(p)}</p>' for p in ps)}</div></section>" for h, ps in g["parts"])
    if g["tech"]:
        parts += f'<section><h2>Built with</h2><div>{tags(g["tech"])}</div></section>'
    video = f'<a class="round" href="{g["video"]}" aria-label="Watch gameplay" data-tip="Gameplay video">{svg("film")}</a>' if g.get("video") else ""
    body = f'''<article class="{g['tone']}">
<div class="wrap lead">
  <img class="icon" src="/assets/{g['icon']}.webp" width="88" height="88" alt="" style="view-transition-name:{g['slug']}">
  <h1>{words(g['name'])}</h1>
  <p class="sub">{e(g['lead'])}</p>
  <p class="cta"><a class="play" href="{g['play']}" aria-label="{e(g['name'])} on Google Play">{PLAY}Google Play</a>{video}</p>
</div>
{slider(g)}
<div class="wrap"><dl>{dl}</dl>
<div class="panel">{flow(g["loop"])}{parts}</div></div>
</article>
<a class="next {nxt['tone']}" href="/games/{nxt['slug']}/" aria-label="Next game: {e(nxt['name'])}"><span class="wrap"><img src="/assets/{nxt['icon']}.webp" width="64" height="64" alt=""><b>{e(nxt['name'])}</b>{ARROW}</span></a>
<script src="/slider.js" defer></script>'''
    page(f"games/{g['slug']}/", f"{g['name']} | Ho Ngoc Thai", g["lead"], body, "Work")

# Each skill opens the place on the site that shows it.
SKILLS = [("code", "Unity and C#", "/research/#reusable-game-framework", "See the game framework"), ("pad", "Gameplay", "/games/conveyer-craze/#engineering", "See Conveyer Craze"),
          ("event", "LiveOps events", "/games/colony-flow/#my-part", "See Colony Flow!"), ("split", "A/B tests", "/games/bird-sort/#my-part", "See Bird Sort"),
          ("chart", "Player data", "/research/#reusable-game-framework", "See the analytics module"), ("server", "Online services", "/games/hyper-gunner/#engineering", "See Hyper Gunner Online")]
def grid(games, cls, lazy):
    return f'<div class="grid {cls}">{"".join(tile(g, lazy) for g in games)}</div>'

WORK = [g for g in GAMES if g["role"] != "Solo project"]
OWN = [g for g in GAMES if g["role"] == "Solo project"]
page("", "Ho Ngoc Thai | Game developer and product owner",
     "Ho Ngoc Thai is a game developer and product owner working on Unity mobile games: gameplay, LiveOps, A/B tests, player data and online services.",
     f'''<div class="stage"><div class="wrap hero home"><div>{letters("Game developer", "and product owner")}
<p class="hello">I'm Ho Ngoc Thai, a game product owner at Lihuhu Publishing Pte. Ltd. I also build mobile games in Unity and C#.</p>
<p class="skills">{"".join(f'<a href="{u}" data-tip="{e(tip)}">{svg(n)}{e(l)}</a>' for n, l, u, tip in SKILLS)}</p>
<p class="cta reach">{HELLO}</p></div>
<div class="cluster">{"".join(f'<a href="/games/{g["slug"]}/" style="--i:{i}" data-tip="{e(g["name"])}"><img src="/assets/{g["icon"]}.webp" width="128" height="128" alt="{e(g["name"])}"></a>' for i, g in enumerate(GAMES))}</div></div></div>
<section class="wrap own" id="games"><h2>{svg("pad")}Games at work</h2>{grid(WORK, "two", False)}</section>
{timeline()}
<section class="wrap own"><h2>{svg("user")}Solo projects</h2>{grid(OWN, "three", True)}</section>''', "Work")

STEPS = [("check", "Clear up the rules", "Read the spec and settle the unclear cases before writing code."),
         ("sliders", "Make it tunable", "Keep rewards, cooldowns and balance values in config, apart from logic."),
         ("shield", "Protect progress", "Version and migrate saves so updates keep a player's progress."),
         ("flask", "Test the edges", "Check first-time users, clock changes, failed rewards and old saves.")]
page("about/", "About | Ho Ngoc Thai", "Who Ho Ngoc Thai is and how the work gets done on games, from product spec to store release.",
     f'''<div class="stage"><div class="wrap hero home"><div><h1>{words("About me")}</h1><p class="hello">I'm Ho Ngoc Thai, a game product owner at Lihuhu Publishing Pte. Ltd.</p><p>I started as an intern at Brayang Studio in 2023, then worked on Colony Flow! as a fresher game developer at HD Game. I also make and release my own games.</p></div></div></div>
<div class="wrap how"><h2>{svg("sliders")}How I work</h2><p>On my own games, I take features from spec to store release, then look after what comes next: saves that survive updates, rewards that arrive and events tuned without a new build.</p><ol class="steps">{"".join(f"<li>{svg(n)}<div><h3>{a}</h3><p>{b}</p></div></li>" for n, a, b in STEPS)}</ol></div>''', "About")
page("research/", "Research | Ho Ngoc Thai", "Technical experiments by Ho Ngoc Thai: realtime networking and a reusable Unity game framework.",
     f'''<div class="stage"><div class="wrap hero home"><div><h1>{words("Research")}</h1><p>Technical experiments and shared tools, with the code on GitHub.</p></div></div></div>
{research()}''', "Research")
page("", "Page not found | Ho Ngoc Thai", "This page does not exist.",
     f'''<div class="stage"><div class="wrap hero"><h1>{words("404")}</h1><p class="cta"><a class="round solid" href="/" aria-label="See my games" data-tip="Games">{svg("pad")}</a></p></div></div>''', file="404.html")
for i, g in enumerate(GAMES):
    game(i, g)
(ROOT / "robots.txt").write_text(f"User-agent: *\nAllow: /\nSitemap: {SITE}/sitemap.xml\n", encoding="utf-8", newline="\n")
(ROOT / "sitemap.xml").write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
                                  + "".join(f"  <url><loc>{u}</loc></url>\n" for u in PAGES) + "</urlset>\n", encoding="utf-8", newline="\n")
print("built", 4 + len(GAMES), "pages")
