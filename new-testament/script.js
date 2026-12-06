/* The Ordinary Kingdom — progressive enhancement only. */
(function () {
    "use strict";

    var root = document.documentElement;
    var nav = document.querySelector(".site-nav");
    var bar = document.querySelector(".progress-bar");
    var hero = document.querySelector(".site-hero");
    var now = document.querySelector(".nav-now");
    var railLinks = Array.prototype.slice.call(document.querySelectorAll(".chapter-rail a[href^='#']"));
    var targets = railLinks
        .map(function (a) {
            var el = document.getElementById(a.getAttribute("href").slice(1));
            return { link: a, el: el, label: a.getAttribute("data-label"), era: el ? el.getAttribute("data-era") : null };
        })
        .filter(function (t) { return t.el; });

    var lastY = window.scrollY;
    var ticking = false;
    var current = null;
    var supportsScrollTimeline = window.CSS && typeof CSS.supports === "function" && CSS.supports("animation-timeline", "scroll()");

    function onScroll() {
        var y = window.scrollY;
        if (bar && !supportsScrollTimeline) {
            var max = document.documentElement.scrollHeight - window.innerHeight;
            bar.style.transform = "scaleX(" + (max > 0 ? Math.min(1, y / max) : 0) + ")";
        }

        if (nav && hero) {
            var overHero = y < hero.offsetHeight - nav.offsetHeight - 10;
            nav.classList.toggle("is-top", overHero && !nav.classList.contains("open"));
        }

        if (targets.length) {
            var probe = y + window.innerHeight * 0.35;
            var active = null;
            targets.forEach(function (t) { if (t.el.offsetTop <= probe) active = t; });
            var last = targets[targets.length - 1].el;
            if (active && active.el === last && probe > last.offsetTop + last.offsetHeight) active = null;
            if (active !== current) {
                current = active;
                targets.forEach(function (t) {
                    if (t === active) t.link.setAttribute("aria-current", "true");
                    else t.link.removeAttribute("aria-current");
                });
                if (now) now.textContent = active ? active.label : "";
                if (active && active.era) root.style.setProperty("--current-era", active.era);
                else root.style.removeProperty("--current-era");
            }
        }

        if (nav && !nav.classList.contains("open") && !nav.contains(document.activeElement)) {
            if (y > 600 && y > lastY + 6) nav.classList.add("is-hidden");
            else if (y < lastY - 6 || y <= 600) nav.classList.remove("is-hidden");
        }
        document.body.classList.toggle("nav-is-hidden", Boolean(nav && nav.classList.contains("is-hidden")));
        lastY = y;
        ticking = false;
    }
    window.addEventListener("scroll", function () {
        if (!ticking) { ticking = true; window.requestAnimationFrame(onScroll); }
    }, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    onScroll();

    // Mobile menu
    var toggle = document.querySelector(".nav-toggle");
    if (toggle && nav) {
        toggle.addEventListener("click", function () {
            var open = nav.classList.toggle("open");
            toggle.setAttribute("aria-expanded", open ? "true" : "false");
            onScroll();
        });
        nav.addEventListener("click", function (e) {
            if (e.target.closest("a[href^='#']")) {
                nav.classList.remove("open");
                toggle.setAttribute("aria-expanded", "false");
                var d = nav.querySelector("details[open]");
                if (d) d.removeAttribute("open");
            }
        });
        document.addEventListener("keydown", function (e) {
            if (e.key === "Escape" && nav.classList.contains("open")) {
                nav.classList.remove("open");
                toggle.setAttribute("aria-expanded", "false");
                toggle.focus();
            }
        });
    }
    var menu = document.querySelector(".nav-chapters");
    document.addEventListener("click", function (e) {
        if (menu && menu.open && !menu.contains(e.target)) menu.removeAttribute("open");
    });
    document.addEventListener("keydown", function (e) {
        if (e.key === "Escape" && menu && menu.open) {
            menu.removeAttribute("open");
            menu.querySelector("summary").focus();
        }
    });

    // WAI-ARIA tabs
    document.querySelectorAll("[role='tablist']").forEach(function (list) {
        var tabs = Array.prototype.slice.call(list.querySelectorAll("[role='tab']"));
        function select(tab, focus) {
            tabs.forEach(function (t) {
                var on = t === tab;
                t.setAttribute("aria-selected", on ? "true" : "false");
                t.tabIndex = on ? 0 : -1;
                var panel = document.getElementById(t.getAttribute("aria-controls"));
                if (panel) panel.hidden = !on;
            });
            if (focus) tab.focus();
            if (list.classList.contains("era-tabs") && typeof tab.scrollIntoView === "function") {
                var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
                tab.scrollIntoView({ block: "nearest", inline: "nearest", behavior: reduce ? "auto" : "smooth" });
            }
        }
        list._selectTab = select;
        tabs.forEach(function (tab, i) {
            tab.addEventListener("click", function () { select(tab, false); });
            tab.addEventListener("keydown", function (e) {
                var visible = tabs.filter(function (t) { return !t.hidden; });
                var idx = visible.indexOf(tab);
                var n = null;
                if (e.key === "ArrowRight" || e.key === "ArrowDown") n = visible[(idx + 1) % visible.length];
                if (e.key === "ArrowLeft" || e.key === "ArrowUp") n = visible[(idx - 1 + visible.length) % visible.length];
                if (e.key === "Home") n = visible[0];
                if (e.key === "End") n = visible[visible.length - 1];
                if (n) { e.preventDefault(); select(n, true); }
            });
        });
    });

    // Reading lens mode bar
    var LENS_HINTS = {
        full: "Showing all 5 layers",
        scripture: "Scripture essays & Greek lexicon",
        novel: "Bob Chance’s year & art plates",
        practice: "Monday Morning Field Log"
    };
    var lensHint = document.getElementById("lens-hint");
    var modeBtns = Array.prototype.slice.call(document.querySelectorAll("[data-set-mode]"));
    var firstChapter = document.getElementById("signal-in-the-noise");
    modeBtns.forEach(function (btn) {
        btn.addEventListener("click", function () {
            var mode = btn.getAttribute("data-set-mode") || "full";
            document.body.setAttribute("data-mode", mode);
            modeBtns.forEach(function (b) {
                var active = b === btn;
                b.classList.toggle("is-active", active);
                b.setAttribute("aria-pressed", active ? "true" : "false");
            });
            if (lensHint && LENS_HINTS[mode]) {
                lensHint.textContent = LENS_HINTS[mode];
            }
            if (mode !== "full" && firstChapter && window.scrollY < firstChapter.offsetTop - 160) {
                var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
                firstChapter.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
            }
        });
    });

    // 27-Book Canon Genre Filters
    var filterBtns = Array.prototype.slice.call(document.querySelectorAll("[data-genre-filter]"));
    var canonSvg = document.getElementById("canon-svg");
    var eraTabsList = document.querySelector(".era-tabs");
    if (filterBtns.length && eraTabsList) {
        var bookTabs = Array.prototype.slice.call(eraTabsList.querySelectorAll("[role='tab']"));
        var svgPts = canonSvg ? Array.prototype.slice.call(canonSvg.querySelectorAll(".pt")) : [];
        filterBtns.forEach(function (btn) {
            btn.addEventListener("click", function () {
                var genre = btn.getAttribute("data-genre-filter");
                filterBtns.forEach(function (b) {
                    var on = b === btn;
                    b.classList.toggle("is-active", on);
                    b.setAttribute("aria-pressed", on ? "true" : "false");
                });
                svgPts.forEach(function (pt) {
                    var match = genre === "All" || pt.getAttribute("data-genre") === genre;
                    pt.classList.toggle("is-dim", !match);
                });
                var firstVisible = null;
                var selectedStillVisible = false;
                bookTabs.forEach(function (t) {
                    var match = genre === "All" || t.getAttribute("data-genre") === genre;
                    t.hidden = !match;
                    if (match && !firstVisible) firstVisible = t;
                    if (match && t.getAttribute("aria-selected") === "true") selectedStillVisible = true;
                });
                if (!selectedStillVisible && firstVisible && eraTabsList._selectTab) {
                    eraTabsList._selectTab(firstVisible, false);
                }
            });
        });
    }

    // Checkable Monday Morning Field Log (persisted in localStorage)
    var practiceInputs = Array.prototype.slice.call(document.querySelectorAll("input[data-practice-id]"));
    var chapterBadges = Array.prototype.slice.call(document.querySelectorAll("[data-chapter-badge]"));
    var progressBadge = document.getElementById("practice-progress");
    var totalChapters = document.querySelectorAll("section.chapter").length || 17;
    if (practiceInputs.length) {
        var PKEY = "ordinary-kingdom-practices-v1";
        var saved = {};
        try { saved = JSON.parse(window.localStorage.getItem(PKEY) || "{}") || {}; } catch (err) { saved = {}; }
        function refreshPractice() {
            var practicedChapters = {};
            var perChapter = {};
            practiceInputs.forEach(function (inp) {
                var id = inp.getAttribute("data-practice-id");
                var ch = inp.getAttribute("data-practice-chapter");
                if (ch) {
                    if (!perChapter[ch]) perChapter[ch] = { done: 0, total: 0 };
                    perChapter[ch].total += 1;
                    if (inp.checked) {
                        perChapter[ch].done += 1;
                        practicedChapters[ch] = true;
                    }
                }
                saved[id] = inp.checked ? 1 : 0;
            });
            chapterBadges.forEach(function (badge) {
                var ch = badge.getAttribute("data-chapter-badge");
                var st = perChapter[ch];
                if (st) {
                    badge.textContent = st.done + " / " + st.total + " done";
                    badge.classList.toggle("is-complete", st.total > 0 && st.done === st.total);
                }
            });
            try { window.localStorage.setItem(PKEY, JSON.stringify(saved)); } catch (err) { /* ignore */ }
            if (progressBadge) {
                var count = Object.keys(practicedChapters).length;
                progressBadge.textContent = count + " / " + totalChapters + " chapters practiced";
                progressBadge.classList.toggle("has-progress", count > 0);
            }
        }
        practiceInputs.forEach(function (inp) {
            var id = inp.getAttribute("data-practice-id");
            if (saved[id]) inp.checked = true;
            inp.addEventListener("change", refreshPractice);
        });
        refreshPractice();
    }

    // One-click Suno prompt & lyrics copy
    document.querySelectorAll("[data-copy-suno]").forEach(function (btn) {
        btn.addEventListener("click", function () {
            var card = btn.closest("[data-suno-card]");
            if (!card) return;
            var titleEl = card.querySelector("[data-suno-title]");
            var styleEl = card.querySelector("[data-suno-style]");
            var lyricsEl = card.querySelector("[data-suno-lyrics]");
            var payload = [
                titleEl ? "Title: " + titleEl.textContent.trim() : "",
                styleEl ? "Style: " + styleEl.textContent.trim() : "",
                "",
                lyricsEl ? lyricsEl.innerText.trim() : ""
            ].filter(Boolean).join("\n");

            function markCopied() {
                var orig = btn.textContent;
                btn.textContent = "Copied to clipboard ✓";
                btn.classList.add("is-copied");
                window.setTimeout(function () {
                    btn.textContent = orig;
                    btn.classList.remove("is-copied");
                }, 2200);
            }

            if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
                navigator.clipboard.writeText(payload).then(markCopied).catch(function () {
                    markCopied();
                });
            } else {
                var ta = document.createElement("textarea");
                ta.value = payload;
                ta.style.position = "fixed";
                ta.style.opacity = "0";
                document.body.appendChild(ta);
                ta.select();
                try { document.execCommand("copy"); } catch (e) { /* ignore */ }
                document.body.removeChild(ta);
                markCopied();
            }
        });
    });

    // Motion toggle
    var motion = document.querySelector(".motion-toggle");
    if (motion) {
        var KEY = "ordinary-kingdom-motion-paused";
        var stored = null;
        try { stored = window.localStorage.getItem(KEY); } catch (err) { stored = null; }
        var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        function setPaused(p) {
            document.body.classList.toggle("motion-paused", p);
            motion.setAttribute("aria-pressed", p ? "true" : "false");
            motion.textContent = p ? "Play motion" : "Pause motion";
        }
        setPaused(stored === "1" || (stored === null && reduced));
        motion.addEventListener("click", function () {
            var p = !document.body.classList.contains("motion-paused");
            setPaused(p);
            try { window.localStorage.setItem(KEY, p ? "1" : "0"); } catch (err) { /* ignore */ }
        });
    }

    // Lightbox
    var dialog = document.getElementById("lightbox");
    if (dialog && typeof dialog.showModal === "function") {
        var dImg = dialog.querySelector("img");
        var dCap = dialog.querySelector(".lightbox-caption");
        var opener = null;
        document.querySelectorAll(".art-open").forEach(function (btn) {
            btn.addEventListener("click", function () {
                var img = btn.querySelector("img");
                opener = btn;
                dImg.src = img.currentSrc || img.src;
                dImg.alt = img.alt;
                if (dCap) dCap.textContent = btn.getAttribute("data-caption") || img.alt;
                dialog.showModal();
            });
        });
        dialog.querySelector(".lightbox-close").addEventListener("click", function () { dialog.close(); });
        if (!("closedBy" in HTMLDialogElement.prototype)) {
            dialog.addEventListener("click", function (event) {
                if (event.target !== dialog) return;
                var r = dialog.getBoundingClientRect();
                var inside = r.top <= event.clientY && event.clientY <= r.top + r.height &&
                             r.left <= event.clientX && event.clientX <= r.left + r.width;
                if (!inside) dialog.close();
            });
        }
        dialog.addEventListener("close", function () { if (opener) opener.focus(); });
    }
})();
