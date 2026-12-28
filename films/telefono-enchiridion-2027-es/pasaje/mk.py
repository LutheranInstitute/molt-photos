import json, hashlib, zipfile, sys
ok = sys.argv[1] == "ok"
pol = "Pocas líneas, una dificultad\n".encode()
root = {"schema":"osw.ae/0.2","version":"0.2.0","id":"ae://enchiridion/pasaje-1","kind":"project",
 "files":[{"path":"policy/enchiridion.md","bytes": len(pol) if ok else str(len(pol)),"media_type":"text/markdown","sha256":hashlib.sha256(pol).hexdigest()}],
 "purpose":"Enchiridion 2027 · pasaje 1","principal":{"ref":"pc://principal/yael"},"scope":["inspect"],"publication":"review","grants_authority":False}
out = "pasaje-ok.æ" if ok else "pasaje-30.æ"
with zipfile.ZipFile(out,"w",zipfile.ZIP_DEFLATED) as z:
    z.writestr("root.json", json.dumps(root, ensure_ascii=False, indent=1).encode())
    z.writestr("policy/enchiridion.md", pol)
print(out, len(pol), json.dumps(root["files"][0]))
