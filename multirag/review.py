"""Generate an offline editorial catalog with no reader or provider data."""

from html import escape as e

from common import bridge, node
from extension import expand


def render():
    people, groups = expand(bridge("catalog"))
    original = node("openings.cjs")
    if set(original) != {p["id"] for p in people if "batch" not in p}:
        raise ValueError("Openings do not match the library")
    out = [
        r"""<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
<title>Onward · Historical episode catalog</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#f6f4ed;color:#203c34;font:16px/1.55 system-ui,sans-serif}
header,main{width:min(1250px,94%);margin:auto}
header{padding:54px 0 25px;border-bottom:1px solid #c7cfc4}
.brand,.meta{letter-spacing:.16em;text-transform:uppercase;font:600 12px/1.6 system-ui,sans-serif}
.brand{color:#316052}.brand b{display:inline-block;margin:0 12px;font-size:16px;color:#a45935}
h1,h2{font:normal 52px/1.1 Georgia,serif;letter-spacing:-.025em;margin:16px 0}
h1{font-size:clamp(36px,6vw,68px)}h2{font-size:29px;margin:12px 0 4px}
header p{max-width:800px;margin:.6em 0;color:#455c52}
#filters{display:flex;flex-wrap:wrap;align-items:end;gap:12px;margin:24px 0 16px}
label{font-size:13px;font-weight:600;flex:1}input,select{display:block;width:100%;min-width:180px;background:#fffdf7;color:#203c34;border:1px solid #a7b5a9;border-radius:7px;padding:12px;font:inherit;font-weight:400;font-size:15px;margin-top:6px}
:focus-visible{outline:3px solid #b07d45;outline-offset:3px}
button{background:#254d41;color:white;padding:14px 21px;border:0;border-radius:7px;font-size:15px;cursor:pointer}
output{display:block;margin-bottom:18px;color:#48675b;font-size:14px}section{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,340px),1fr));gap:16px;padding-bottom:42px}
article{background:#fffdf8;border:1px solid #dadfd4;border-radius:12px;padding:23px;overflow-wrap:anywhere}
.meta{font-size:11px;letter-spacing:.08em;color:#496859}.draft .meta{color:#8c4229}
small{color:#587269;font-size:14px}article p{font:18px/1.55 Georgia,serif;color:#253d34}
summary{cursor:pointer;font-size:13px;font-weight:650}details{font-size:14px;color:#49665c;border-top:1px solid #dbe0d5;padding-top:12px}
details div{margin:7px 0 0}article[hidden]{display:none}
</style><header><div class="brand">Onward <b>✳</b> Editorial research</div><h1>300 historical lives</h1>
<p>Explore 63 openings from the existing library and 237 short episode drafts. Each preview is up to 300 characters. The new drafts and their references await verification. None of the new profiles is approved for delivery.</p></header>
<main><div id="filters"><label>Search<input type="search" placeholder="Name or episode" id="search"></label>
<label>Collection<select id="group"><option value="">All emotional categories</option>"""
    ]
    for g in groups:
        out.append(f'<option value="{g["id"]}">{e(g["name"])}</option>')
    out.append("""</select></label><label>Material<select id="kind"><option value="">All profiles</option>
<option value="existing">Existing openings (63)</option><option value="draft">Unverified drafts (237)</option>
</select></label><button type="button" id="reset">Reset</button></div>
<output aria-live="polite" id="count">300 of 300 profiles</output><section>""")
    for p in sorted(people, key=lambda s: s["name"].casefold()):
        key = p["id"]
        names = [g for g in groups if key in g["stages"]]
        age = str(p["ageMin"]) if p["ageMin"] == p["ageMax"] else f"{p['ageMin']}–{p['ageMax']}"
        if key in original:
            status = "existing"
            label = "Existing opening"
            preview = " ".join(original[key]["opening"].split())
            if len(preview) > 300:
                preview = preview[:299].rsplit(" ", 1)[0].rstrip(".,;:!—") + "…"
            sources = original[key]["sources"]
            caption = "Library citations"
        else:
            status = "draft"
            label = "Unverified draft"
            preview = p["episode"]
            sources = [p["source_lead"]]
            caption = "Source lead to verify"
        if len(preview) > 300 or not sources:
            raise ValueError("Incomplete profile")
        out.append(f'''<article class="{status}" data-groups="{" ".join(g["id"] for g in names)}">
 <div class="meta">{label} · Age {age}</div><h2>{e(p["name"])}</h2>
 <small>{" · ".join(e(g["name"]) for g in names)}</small><p>{e(preview)}</p>
 <details><summary>{caption}</summary>{"".join("<div>" + e(s) + "</div>" for s in sources)}</details></article>''')
    out.append(r"""</section></main><script>
const field=document.getElementById('search'),group=document.getElementById('group'),kind=document.getElementById('kind'),cards=[...document.querySelectorAll('article')];
const normalize=s=>s.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const labels=cards.map(card=>normalize(card.querySelector('h2').textContent+' '+card.querySelector('p').textContent));
function filter(){let n=0;const query=normalize(field.value.trim());cards.forEach((card,i)=>{card.hidden=Boolean((kind.value&&!card.classList.contains(kind.value))||(group.value&&!card.dataset.groups.split(' ').includes(group.value))||!labels[i].includes(query));if(!card.hidden)n++});document.getElementById('count').textContent=n+' of 300 profiles'}
for(const node of [field,group,kind])node.addEventListener('input',filter);
document.getElementById('reset').addEventListener('click',()=>{field.value=group.value=kind.value='';filter();field.focus()});
</script></html>""")
    return "\n".join(out)


if __name__ == "__main__":
    print(render(), end="")
