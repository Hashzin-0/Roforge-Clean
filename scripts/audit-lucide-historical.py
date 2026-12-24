"""Compare checked-out Roforge SVG ranges with a pinned official Lucide tree.

Dependencies: CairoSVG 2.8.2, Pillow, system Cairo. Run from the Roforge root;
provide a local Lucide checkout, and an output path. Never fetch or run upstream
code. The comparison is an audit sample, not a count of catalog-ready icons.
"""
import argparse
import base64
import collections
import gzip
import hashlib
import io
import json
import pathlib
import re
import struct
import subprocess
import urllib.parse
import xml.etree.ElementTree as ET
import zipfile
import zlib

import cairosvg
from PIL import Image

EXPECTED_LUCIDE = "b13ca521ef61ef05e1ec08b9535d45e082168c6d"
BASE_ROFORGE = "ad8d5ed303d1dec4a7dee527a5557904f9982678"
SHARDS = ("iconify-svg-icons-014.json.gz", "iconify-svg.json.gz")
ARCHIVES = ("vaults/doom/archives/iconify-svg/icons-014.zip",
            "vaults/doom/archives/iconify-svg/icons-015.zip")
GEOMETRY = {"svg", "g", "path", "line", "polyline", "polygon", "circle", "ellipse", "rect"}
ATTRIBUTES = {"width", "height", "viewBox", "fill", "stroke", "stroke-width",
              "stroke-linecap", "stroke-linejoin", "fill-rule", "clip-rule",
              "d", "x", "y", "x1", "y1", "x2", "y2", "cx", "cy", "r", "rx", "ry",
              "points", "transform", "class", "opacity", "fill-opacity", "stroke-opacity"}
VALUE = re.compile(r"[A-Za-z0-9 .,+#()\-]*\Z")

def sha(data):
    return hashlib.sha256(data).hexdigest()

def safe_image(svg):
    if len(svg) > 16384 or b"<!" in svg:
        raise ValueError("SVG sem tamanho ou sintaxe permitida")
    root = ET.fromstring(svg)
    if root.tag != "{http://www.w3.org/2000/svg}svg":
        raise ValueError("Namespace SVG inesperado")
    if any(str(el.tag).removeprefix("{http://www.w3.org/2000/svg}") not in GEOMETRY
           or any(k not in ATTRIBUTES or not VALUE.fullmatch(v) or "url(" in v.lower()
                  for k, v in el.attrib.items())
           or (el.text and el.text.strip()) or (el.tail and el.tail.strip())
           for el in root.iter()):
        raise ValueError("SVG não declarativo ou fora da lista permitida")
    # Render only the checked static shapes. Lucide artwork is monochrome.
    png = cairosvg.svg2png(bytestring=svg, output_width=48, output_height=48)
    with Image.open(io.BytesIO(png)) as im:
        rgba = im.convert("RGBA")
        alpha = rgba.getchannel("A").tobytes()
    if not any(alpha):
        raise ValueError("Render sem geometria visível")
    return alpha

def read_range(row, icon, packed, files, members):
    filename, offset, compressed, size, method = row[7:12]
    if method not in {0, 8} or size > 16384 or not (0 <= offset < offset+compressed <= len(packed[filename])):
        raise ValueError("Faixa ou método inválido")
    p = packed[filename]; zi = members[filename]["lucide/"+icon+".svg"]
    pos = zi.header_offset
    if p[pos:pos+4] != b"PK\x03\x04":
        raise ValueError("Offset do membro inválido")
    filename_len, extras_len = struct.unpack_from("<HH", p, pos+26)
    if (offset, compressed, size, method) != (pos+30+filename_len+extras_len, zi.compress_size, zi.file_size, zi.compress_type):
        raise ValueError("Índice diverge do ZIP")
    raw = p[offset:offset+compressed]
    if method == 8:
        de = zlib.decompressobj(-15); raw = de.decompress(raw, size+1)
        if not de.eof or de.unused_data:
            raise ValueError("Deflate fora da faixa")
    if len(raw) != size or sha(raw) != base64.b64decode(row[0], validate=True).hex():
        raise ValueError("Integridade do SVG diverge do índice")
    if files[filename].read(zi) != raw:
        raise ValueError("Byte de ZIP diverge da faixa")
    return raw

def audit(lucide):
    subset_paths = ["assets/individual/index.json",
                    *(f"assets/individual/{name}" for name in SHARDS), *ARCHIVES]
    if subprocess.run(["git", "diff", "--quiet", BASE_ROFORGE, "--", *subset_paths],
                      check=False).returncode:
        raise ValueError("Shards ou arquivos divergentes da base Roforge auditada")
    if subprocess.check_output(["git", "-C", str(lucide), "rev-parse", "HEAD"], text=True).strip() != EXPECTED_LUCIDE:
        raise ValueError("Checkout Lucide diferente da fonte auditada")
    if subprocess.check_output(["git", "-C", str(lucide), "status", "--porcelain", "--", "icons", "LICENSE"], text=True).strip():
        raise ValueError("Checkout Lucide contém alterações nos ícones ou na licença")
    license_bytes = (lucide/"LICENSE").read_bytes()
    mit = set(re.search(r"The following Lucide icons are derived from the Feather project:\n\n([^\n]+)",
                        license_bytes.decode()).group(1).split(", "))
    src = pathlib.Path("assets/individual")
    indices = {n:(c,h) for n,c,h in json.loads((src/"index.json").read_text())}
    data, by_shard = [], {}
    for shard in SHARDS:
        packed_shard = (src/shard).read_bytes()
        rows = json.loads(gzip.decompress(packed_shard))
        if indices[shard] != (len(rows),sha(packed_shard)):
            raise ValueError("Hash/tamanho de shard divergente")
        subset = [r for r in rows if r[-1] == "lucide"]
        data.extend(subset); by_shard[shard] = {"rows":len(subset),"sha256":sha(packed_shard)}
    packed = {p:pathlib.Path(p).read_bytes() for p in ARCHIVES}
    archives = {p:zipfile.ZipFile(io.BytesIO(v)) for p,v in packed.items()}
    members = {p:{z.filename:z for z in f.infolist()} for p,f in archives.items()}
    if any(len(members[p]) != len(archives[p].infolist()) for p in ARCHIVES):
        raise ValueError("ZIP com caminhos de membros repetidos")
    rows, names, digests, counts, alpha_groups = [], set(), set(), collections.Counter(), {}
    for row in sorted(data,key=lambda item:item[6]):
        name=urllib.parse.urlparse(row[6]).path.rstrip("/").rsplit("/",1)[-1]
        if not re.fullmatch(r"[a-z0-9-]+", name) or name in names or row[0] in digests:
            raise ValueError("Nome ou digest duplicado")
        names.add(name);digests.add(row[0]); raw=read_range(row,name,packed,archives,members)
        svg_sha=sha(raw); source = lucide/"icons"/(name+".svg")
        try:
            a = safe_image(raw)
        except (ET.ParseError, ValueError):
            counts["unsupportedHistoricalSvg"]+=1
            rows.append({"name":name,"sha256":svg_sha,"result":"unsupported-historical-svg"})
            continue
        render_hash = sha(a)
        alpha_groups.setdefault(render_hash,[]).append(name)
        current_mit = name in mit
        if not source.is_file():
            result, u_png = "not-in-current-tree", None
        else:
            try:
                u_png = safe_image(source.read_bytes())
            except (ET.ParseError, ValueError):
                u_png = None
            result = "same-mask" if a == u_png else "different-mask" if u_png else "unsupported-upstream-svg"
        counts[result] += 1
        if current_mit:
            counts["historicalLabelIscNameOnFeatherList"] += int(row[5] == "ISC")
            counts["featherListSameMask"] += int(result == "same-mask")
        rows.append({"name":name,"sha256":svg_sha,"result":result,"renderAlphaSha256":render_hash,
                     "historicalLicenseLabel":row[5],"listedAsFeatherDerived":current_mit,
                     "upstreamAlphaSha256":sha(u_png) if u_png else None})
    for a in archives.values(): a.close()
    dupes = [g for g in alpha_groups.values() if len(g)>1]
    return {
        "schemaVersion":1,"roforgeCommit":BASE_ROFORGE,"lucideCommit":EXPECTED_LUCIDE,
        "licenseUrl":f"https://github.com/lucide-icons/lucide/blob/{EXPECTED_LUCIDE}/LICENSE",
        "licenseSha256":sha(license_bytes),"renderer":"CairoSVG 2.8.2 rendered to 48×48 alpha; names matched literally",
        "historicalRows":len(data),"uniqueRasterMasks":len(alpha_groups),
        "sameMaskDuplicateNameGroups":dupes,"shards":by_shard,
        "archives":{p:{"bytes":len(b),"sha256":sha(b)} for p,b in packed.items()},
        "results":dict(counts),"rows":rows
    }

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--lucide", type=pathlib.Path, required=True)
    parser.add_argument("--out", type=pathlib.Path, required=True)
    args = parser.parse_args()
    result=audit(args.lucide)
    args.out.write_bytes(gzip.compress(json.dumps(result,ensure_ascii=False,separators=(",",":")).encode(),mtime=0))
    print({k:v for k,v in result.items() if k not in ("rows","sameMaskDuplicateNameGroups")})
