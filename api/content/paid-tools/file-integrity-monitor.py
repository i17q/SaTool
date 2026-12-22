import hashlib, json, os, sys

def sha256(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()

def snapshot(folder):
    return {os.path.join(r, f): sha256(os.path.join(r, f)) for r, _, fs in os.walk(folder) for f in fs}

if __name__ == "__main__":
    folder, db = sys.argv[1], "baseline.json"
    now = snapshot(folder)
    if not os.path.exists(db):
        json.dump(now, open(db, "w")); print("تم حفظ البصمات الأساسية")
    else:
        old = json.load(open(db))
        for p in now:
            if p not in old: print("جديد:", p)
            elif old[p] != now[p]: print("تغيّر:", p)
        for p in old:
            if p not in now: print("محذوف:", p)