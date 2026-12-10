import re
def load(fn):
    raw=open(fn,"rb").read().decode(); return raw, "\r\n" in raw, raw.replace("\r\n","\n")
def save(fn,t,crlf): open(fn,"wb").write((t.replace("\n","\r\n") if crlf else t).encode())
for fn in ["web/js/campaign.js","frontend/src/campaign/campaign.ts"]:
    raw,crlf,t=load(fn)
    def rep(a,b):
        global t
        assert t.count(a)==1,(fn,a[:60],t.count(a)); t=t.replace(a,b)
    rep('if (prize) body.append(U.el("p", { class: "eb-small" }, icon("bolt")','if (prize) body.append(U.el("p", { class: "eb-small sec-abil" }, icon("bolt")')
    rep('if (rec) body.append(U.el("p", { class: "eb-small" }, icon("check")','if (rec) body.append(U.el("p", { class: "eb-small sec-stats" }, icon("check")')
    rep('body.append(U.el("p", { class: "eb-small" }, icon("hero")','body.append(U.el("p", { class: "eb-small sec-abil" }, icon("hero")')
    i=t.index("        // a boss's page on a wide screen: two columns side by side")
    j=t.index('        document.documentElement.classList.toggle("cm-spread", spread);\n')+len('        document.documentElement.classList.toggle("cm-spread", spread);\n')
    ts = fn.endswith(".ts")
    new='''        // a boss's page: a header that stays put, then its Story, Moves, Abilities and Stats
        if (boss) groupBossPage(body);
'''
    t=t[:i]+new+t[j:]
    # replace fitPage with groupBossPage
    a=t.index("    // what doesn't fit even in two columns is drawn a little smaller\n    function fitPage() {")
    b=t.index('    if (typeof ResizeObserver !== "undefined") new ResizeObserver(() => fitPage()).observe(pageEl);\n')+len('    if (typeof ResizeObserver !== "undefined") new ResizeObserver(() => fitPage()).observe(pageEl);\n')
    typ=": HTMLElement" if ts else ""
    fn_src='''    // A boss's page is sorted into sections under a header that stays at the top while the page scrolls
    function groupBossPage(body%s) {
        const head = U.el("header", { class: "dk-head" });
        const secs = { story: ["Story"], moves: ["Moves"], abil: ["Abilities"], stats: ["Stats"] };
        const parts = Object.fromEntries(Object.entries(secs).map(([k, [name]]) => [k, U.el("section", { class: "dk-sec", "data-sec": k }, U.el("h3", { class: "dk-sub", text: name }))]));
        let review = false;
        for (const node of [...body.children]) {
            if (node.matches(".dk-folio, .dk-kicker, .dk-title")) head.append(node);
            else if (node.matches(".dk-facts, .eb-goals, .sec-stats")) parts.stats.append(node);
            else if (node.matches(".sec-abil")) parts.abil.append(node);
            else if (node.matches(".dk-sub")) { if (node.textContent === "Boss Review") { review = true; parts.moves.append(node); } }   // ("Its Moves" is the section's own heading)
            else if (node.matches(".dk-move-grid, .dk-move-what") || (review && node.matches(".eb-prose"))) parts.moves.append(node);
            else parts.story.append(node);
        }
        body.replaceChildren(head, ...Object.values(parts).filter(p => p.children.length > 1));
    }
'''%typ
    t=t[:a]+fn_src+t[b:]
    rep("        fitPage();\n","")
    save(fn,t,crlf)
