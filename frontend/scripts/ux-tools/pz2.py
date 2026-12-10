def edit(fn, pairs):
    raw=open(fn,"rb").read().decode(); crlf="\r\n" in raw; t=raw.replace("\r\n","\n")
    for a,b in pairs:
        assert t.count(a)==1,(fn,a[:70],t.count(a)); t=t.replace(a,b)
    open(fn,"wb").write((t.replace("\n","\r\n") if crlf else t).encode())
js=[("""        atlasEl.replaceChildren(scene, tools, U.el("aside", { class: "at-card" }, head, page));""",
"""        // zoom: the buttons, the + and - keys, Ctrl and the wheel or a trackpad pinch, and two fingers
        const zoomBar = U.el("div", { class: "at-zoom", role: "group", "aria-label": "Zoom the map" },
            U.el("button", { type: "button", "aria-label": "Zoom In", title: "Zoom In (+)", text: "+", onclick: () => at.view.zoomBy(1.5) }),
            U.el("button", { type: "button", "aria-label": "Zoom Out", title: "Zoom Out (-)", text: "\u2212", onclick: () => at.view.zoomBy(1 / 1.5) }),
            U.el("button", { type: "button", "aria-label": "Whole Map", title: "Whole Map", onclick: () => at.view.fit() }, icon("map")));
        atlasEl.replaceChildren(scene, tools, zoomBar, U.el("aside", { class: "at-card" }, head, page));"""),
("""        else if (e.key === "w" || e.key === "W") whereAmI();
        else return;""","""        else if (e.key === "w" || e.key === "W") whereAmI();
        else if (e.key === "+" || e.key === "=") at.view.zoomBy(1.5);
        else if (e.key === "-" || e.key === "_") at.view.zoomBy(1 / 1.5);
        else return;"""),
("// keys in the Atlas: the arrows step along the journey, Enter travels, W is Where Am I, Escape or M goes back to","// keys in the Atlas: the arrows step along the journey, Enter travels, W is Where Am I, + and - zoom, Escape or M goes back to")]
edit("web/js/campaign.js",js)
import re
ts=[(a.replace("onclick: () => at.view.zoomBy","onclick: () => at!.view!.zoomBy") ,b) for a,b in js]
