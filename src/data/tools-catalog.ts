// Tool catalog: categories and the extra built-in tools shown on /tools.
// Code samples are short educational Python snippets that use the standard library where possible.

export interface CatalogTool {
  id: number; slug: string; name: string; nameEn: string;
  description: string; descriptionEn: string;
  icon: string; category: string; categoryName: string; categoryNameEn: string;
  isPremium: boolean; pointsCost: number; code: string;
}

export const toolCategories = [
  { id: "all", nameAr: "الكل", nameEn: "All", icon: "Globe" },
  { id: "recon", nameAr: "المسح والاستطلاع", nameEn: "Scanning & Recon", icon: "Search" },
  { id: "network", nameAr: "الشبكات", nameEn: "Networks", icon: "Wifi" },
  { id: "web", nameAr: "أمن الويب", nameEn: "Web Security", icon: "Globe" },
  { id: "defense", nameAr: "الدفاع والحماية", nameEn: "Defense", icon: "Shield" },
  { id: "crypto", nameAr: "التشفير والهاش", nameEn: "Crypto & Hashing", icon: "Lock" },
  { id: "password", nameAr: "كلمات المرور", nameEn: "Passwords", icon: "Key" },
  { id: "forensics", nameAr: "التحليل والتحقيق الرقمي", nameEn: "Analysis & Forensics", icon: "Database" },
  { id: "osint", nameAr: "جمع المعلومات OSINT", nameEn: "OSINT", icon: "Users" },
  { id: "dev", nameAr: "التطوير", nameEn: "Development", icon: "Code" },
  { id: "premium", nameAr: "المميزة", nameEn: "Premium", icon: "TrendingUp" },
];

const CAT: Record<string, [string, string, string]> = {
  recon: ["المسح والاستطلاع", "Scanning & Recon", "Search"], network: ["الشبكات", "Networks", "Wifi"],
  web: ["أمن الويب", "Web Security", "Globe"], defense: ["الدفاع والحماية", "Defense", "Shield"],
  crypto: ["التشفير والهاش", "Crypto & Hashing", "Lock"], password: ["كلمات المرور", "Passwords", "Key"],
  forensics: ["التحليل والتحقيق الرقمي", "Analysis & Forensics", "Database"], osint: ["جمع المعلومات OSINT", "OSINT", "Users"],
  dev: ["التطوير", "Development", "Code"],
};

// Categories for the original 8 tools (ids kept so purchases and usage counters stay valid).
export const LEGACY_CATEGORY: Record<number, string> = { 1: "osint", 2: "recon", 3: "network", 4: "web", 5: "password", 6: "dev", 7: "recon", 8: "crypto" };

type Row = [number, string, string, string, string, string, string, number, string];
const T = ([id, slug, name, nameEn, description, descriptionEn, category, pointsCost, code]: Row): CatalogTool => ({
  id, slug, name, nameEn, description, descriptionEn, category,
  categoryName: CAT[category][0], categoryNameEn: CAT[category][1], icon: CAT[category][2],
  isPremium: pointsCost > 0, pointsCost, code,
});

const rows: Row[] = [
[101, "whois-lookup", "استعلام WHOIS", "WHOIS Lookup", "اعرف مالك النطاق وتواريخ التسجيل", "Find domain owner and registration dates", "osint", 0, String.raw`import socket

def whois(domain, server="whois.iana.org"):
    with socket.create_connection((server, 43), timeout=10) as s:
        s.sendall((domain + "\r\n").encode())
        data = b""
        while chunk := s.recv(4096):
            data += chunk
    return data.decode(errors="ignore")

if __name__ == "__main__":
    d = input("النطاق: ")
    first = whois(d)
    refer = [l.split(":")[1].strip() for l in first.splitlines() if l.lower().startswith("refer:")]
    print(whois(d, refer[0]) if refer else first)`],
[102, "subnet-calculator", "حاسبة الشبكات الفرعية", "Subnet Calculator", "احسب نطاق العناوين وعدد الأجهزة", "Compute address range and host count", "network", 0, String.raw`import ipaddress

def info(cidr):
    n = ipaddress.ip_network(cidr, strict=False)
    return {
        "الشبكة": str(n.network_address),
        "البث": str(n.broadcast_address),
        "القناع": str(n.netmask),
        "عدد العناوين": n.num_addresses,
    }

if __name__ == "__main__":
    for k, v in info(input("CIDR (192.168.1.0/24): ")).items():
        print(k, ":", v)`],
[103, "traceroute", "تتبع المسار Traceroute", "Traceroute", "اعرض القفزات بين جهازك والهدف", "Show the hops between you and a target", "network", 0, String.raw`import subprocess, platform

def trace(host):
    cmd = ["tracert", host] if platform.system().lower() == "windows" else ["traceroute", "-m", "20", host]
    return subprocess.run(cmd, capture_output=True, text=True).stdout

if __name__ == "__main__":
    print(trace(input("العنوان: ")))`],
[104, "security-headers-audit", "تدقيق ترويسات الأمان", "Security Headers Audit", "افحص موقعك وتأكد من وجود ترويسات الحماية الأساسية", "Check your site for the key security headers", "web", 0, String.raw`import requests

WANTED = ["Strict-Transport-Security", "Content-Security-Policy", "X-Content-Type-Options",
          "X-Frame-Options", "Referrer-Policy", "Permissions-Policy"]

def audit(url):
    h = requests.get(url, timeout=10).headers
    return {name: ("موجود" if name in h else "مفقود") for name in WANTED}

if __name__ == "__main__":
    for k, v in audit(input("الرابط: ")).items():
        print(k, ":", v)`],
[105, "ssl-cert-checker", "فاحص شهادة SSL", "SSL Certificate Checker", "اعرف صلاحية شهادة الموقع وتاريخ انتهائها", "See a site's certificate validity and expiry", "web", 0, String.raw`import ssl, socket

def cert_info(host, port=443):
    ctx = ssl.create_default_context()
    with socket.create_connection((host, port), timeout=10) as sock:
        with ctx.wrap_socket(sock, server_hostname=host) as s:
            return s.getpeercert()

if __name__ == "__main__":
    c = cert_info(input("النطاق: "))
    print("الجهة المصدرة:", dict(x[0] for x in c["issuer"]).get("organizationName"))
    print("ينتهي في:", c["notAfter"])`],
[106, "cookie-flags-checker", "فاحص أعلام الكوكيز", "Cookie Flags Checker", "تحقق أن الكوكيز تستخدم Secure و HttpOnly و SameSite", "Check cookies use Secure, HttpOnly and SameSite", "web", 0, String.raw`import requests

def check(url):
    r = requests.get(url, timeout=10)
    for c in r.raw.headers.getlist("Set-Cookie"):
        low = c.lower()
        print(c.split("=")[0], "| Secure:", "secure" in low, "| HttpOnly:", "httponly" in low, "| SameSite:", "samesite" in low)

if __name__ == "__main__":
    check(input("الرابط: "))`],
[107, "password-strength", "مقيّم قوة كلمة المرور", "Password Strength Checker", "قيّم كلمة المرور وحدد نقاط ضعفها", "Rate a password and find its weaknesses", "password", 0, String.raw`import string, math

def score(pw):
    pool = 0
    pool += 26 if any(c.islower() for c in pw) else 0
    pool += 26 if any(c.isupper() for c in pw) else 0
    pool += 10 if any(c.isdigit() for c in pw) else 0
    pool += 32 if any(c in string.punctuation for c in pw) else 0
    bits = len(pw) * math.log2(pool) if pool else 0
    return round(bits), "قوية" if bits >= 70 else "متوسطة" if bits >= 45 else "ضعيفة"

if __name__ == "__main__":
    print(score(input("كلمة المرور: ")))`],
[108, "passphrase-generator", "مولد عبارة مرور", "Passphrase Generator", "أنشئ عبارة مرور سهلة الحفظ وقوية", "Create a memorable but strong passphrase", "password", 0, String.raw`import secrets

WORDS = ["river", "stone", "cloud", "tiger", "maple", "ocean", "ember", "lunar", "pixel", "cedar",
         "orbit", "frost", "amber", "delta", "zebra", "coral", "storm", "quill", "raven", "solar"]

def passphrase(n=5, sep="-"):
    return sep.join(secrets.choice(WORDS) for _ in range(n)) + sep + str(secrets.randbelow(100))

if __name__ == "__main__":
    print(passphrase())`],
[109, "breach-check", "فحص تسريب كلمة المرور", "Password Breach Check", "اعرف إن ظهرت كلمة مرورك في تسريبات دون إرسالها كاملة (k-anonymity)", "Check if a password appeared in breaches without sending it (k-anonymity)", "defense", 0, String.raw`import hashlib, requests

def times_pwned(password):
    sha1 = hashlib.sha1(password.encode()).hexdigest().upper()
    prefix, suffix = sha1[:5], sha1[5:]
    r = requests.get("https://api.pwnedpasswords.com/range/" + prefix, timeout=10)
    for line in r.text.splitlines():
        h, count = line.split(":")
        if h == suffix:
            return int(count)
    return 0

if __name__ == "__main__":
    n = times_pwned(input("كلمة المرور: "))
    print("ظهرت", n, "مرة في تسريبات" if n else "لم تظهر في تسريبات معروفة")`],
[110, "file-integrity-monitor", "مراقب سلامة الملفات", "File Integrity Monitor", "سجّل بصمات ملفاتك واكتشف أي تعديل لاحق", "Record file fingerprints and detect later changes", "defense", 25, String.raw`import hashlib, json, os, sys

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
            if p not in now: print("محذوف:", p)`],
[111, "auth-log-analyzer", "محلل سجلات الدخول", "Auth Log Analyzer", "اكتشف العناوين التي فشلت في تسجيل الدخول مرات كثيرة عبر SSH", "Find IPs with many failed SSH logins", "defense", 25, String.raw`import re, collections, sys

PATTERN = re.compile(r"Failed password .* from (\d+\.\d+\.\d+\.\d+)")

def top_failures(path, limit=10):
    counts = collections.Counter()
    for line in open(path, errors="ignore"):
        m = PATTERN.search(line)
        if m:
            counts[m.group(1)] += 1
    return counts.most_common(limit)

if __name__ == "__main__":
    for ip, n in top_failures(sys.argv[1] if len(sys.argv) > 1 else "/var/log/auth.log"):
        print(ip, n)`],
[112, "phishing-url-heuristics", "كاشف الروابط المشبوهة", "Suspicious URL Checker", "قيّم الرابط بحثاً عن علامات التصيّد الشائعة", "Score a URL for common phishing signs", "defense", 0, String.raw`from urllib.parse import urlparse
import re

def check(url):
    u = urlparse(url if "//" in url else "//" + url)
    host, flags = u.hostname or "", []
    if re.fullmatch(r"\d+\.\d+\.\d+\.\d+", host): flags.append("عنوان IP بدل اسم نطاق")
    if "@" in url: flags.append("يحتوي @")
    if host.count(".") >= 4: flags.append("نطاقات فرعية كثيرة")
    if host.startswith("xn--") or "xn--" in host: flags.append("نطاق Punycode")
    if len(url) > 100: flags.append("رابط طويل جداً")
    if u.scheme == "http": flags.append("بدون HTTPS")
    return flags or ["لا علامات واضحة (لا يعني أنه آمن)"]

if __name__ == "__main__":
    print(check(input("الرابط: ")))`],
[113, "hash-generator", "مولد الهاش", "Hash Generator", "احسب MD5 و SHA-1 و SHA-256 لأي نص", "Compute MD5, SHA-1 and SHA-256 of any text", "crypto", 0, String.raw`import hashlib

def hashes(text):
    data = text.encode()
    return {n: hashlib.new(n, data).hexdigest() for n in ("md5", "sha1", "sha256", "sha512")}

if __name__ == "__main__":
    for k, v in hashes(input("النص: ")).items():
        print(k, v)`],
[114, "base64-codec", "ترميز Base64", "Base64 Encoder/Decoder", "ترميز وفك ترميز Base64 بسرعة", "Quickly encode and decode Base64", "crypto", 0, String.raw`import base64

def enc(s): return base64.b64encode(s.encode()).decode()
def dec(s): return base64.b64decode(s).decode(errors="replace")

if __name__ == "__main__":
    mode = input("(e)ncode أو (d)ecode: ")
    text = input("النص: ")
    print(enc(text) if mode.startswith("e") else dec(text))`],
[115, "jwt-decoder", "قارئ JWT", "JWT Decoder", "اقرأ محتوى توكن JWT لفهم بياناته (دون التحقق من التوقيع)", "Read a JWT's contents (does not verify the signature)", "web", 0, String.raw`import base64, json

def part(p):
    return json.loads(base64.urlsafe_b64decode(p + "=" * (-len(p) % 4)))

def decode(token):
    h, p, _ = token.split(".")
    return part(h), part(p)

if __name__ == "__main__":
    header, payload = decode(input("JWT: ").strip())
    print(json.dumps(header, indent=2)); print(json.dumps(payload, indent=2))`],
[116, "fernet-encryptor", "تشفير النصوص Fernet", "Text Encryptor (Fernet)", "شفّر وفك تشفير النصوص بمفتاح متماثل", "Encrypt and decrypt text with a symmetric key", "crypto", 25, String.raw`from cryptography.fernet import Fernet

key = Fernet.generate_key()
f = Fernet(key)

if __name__ == "__main__":
    token = f.encrypt(input("النص: ").encode())
    print("المفتاح:", key.decode())
    print("المشفّر:", token.decode())
    print("بعد فك التشفير:", f.decrypt(token).decode())`],
[117, "hash-type-identifier", "معرّف نوع الهاش", "Hash Type Identifier", "خمّن نوع الهاش من طوله وشكله", "Guess a hash type from its length and format", "forensics", 0, String.raw`import re

TYPES = {32: "MD5 / NTLM", 40: "SHA-1", 56: "SHA-224", 64: "SHA-256", 96: "SHA-384", 128: "SHA-512"}

def identify(h):
    h = h.strip()
    if h.startswith(("$2a$", "$2b$", "$2y$")): return "bcrypt"
    if h.startswith("$6$"): return "SHA-512 crypt"
    if re.fullmatch(r"[0-9a-fA-F]+", h): return TYPES.get(len(h), "غير معروف")
    return "غير معروف"

if __name__ == "__main__":
    print(identify(input("الهاش: ")))`],
[118, "strings-extractor", "مستخرج النصوص من الملفات", "Strings Extractor", "استخرج النصوص المقروءة من أي ملف ثنائي", "Extract readable strings from any binary file", "forensics", 0, String.raw`import re, sys

def strings(path, min_len=6):
    data = open(path, "rb").read()
    return [m.group().decode() for m in re.finditer(rb"[ -~]{%d,}" % min_len, data)]

if __name__ == "__main__":
    for s in strings(sys.argv[1]):
        print(s)`],
[119, "file-type-detector", "كاشف نوع الملف الحقيقي", "True File Type Detector", "اعرف نوع الملف من توقيعه لا من امتداده", "Identify a file by its signature, not its extension", "forensics", 0, String.raw`import sys

MAGIC = {b"\x89PNG": "PNG", b"\xff\xd8\xff": "JPEG", b"%PDF": "PDF", b"PK\x03\x04": "ZIP/Office",
         b"MZ": "Windows EXE", b"\x7fELF": "Linux ELF", b"GIF8": "GIF", b"Rar!": "RAR"}

def detect(path):
    head = open(path, "rb").read(8)
    for sig, name in MAGIC.items():
        if head.startswith(sig):
            return name
    return "غير معروف"

if __name__ == "__main__":
    print(detect(sys.argv[1]))`],
[120, "email-mx-check", "فحص بريد النطاق MX", "Email Domain MX Check", "تحقق أن نطاق البريد يستقبل رسائل فعلاً", "Check that an email domain can receive mail", "osint", 0, String.raw`import dns.resolver

def mx(domain):
    try:
        return sorted((r.preference, str(r.exchange)) for r in dns.resolver.resolve(domain, "MX"))
    except Exception:
        return []

if __name__ == "__main__":
    email = input("البريد: ")
    records = mx(email.split("@")[-1])
    print(records or "لا توجد سجلات MX")`],
[121, "regex-tester", "مجرّب التعابير النمطية", "Regex Tester", "جرّب Regex على نص واعرض كل التطابقات", "Try a regex on text and list all matches", "dev", 0, String.raw`import re

if __name__ == "__main__":
    pattern = input("النمط: ")
    text = input("النص: ")
    for m in re.finditer(pattern, text):
        print(m.start(), m.end(), m.group())`],
[122, "timestamp-converter", "محوّل الطوابع الزمنية", "Timestamp Converter", "حوّل Unix timestamp إلى تاريخ والعكس", "Convert Unix timestamps to dates and back", "dev", 0, String.raw`from datetime import datetime, timezone

if __name__ == "__main__":
    v = input("timestamp أو تاريخ YYYY-MM-DD: ")
    if v.isdigit():
        print(datetime.fromtimestamp(int(v), timezone.utc).isoformat())
    else:
        print(int(datetime.fromisoformat(v).replace(tzinfo=timezone.utc).timestamp()))`],
[123, "url-codec", "ترميز الروابط", "URL Encoder/Decoder", "ترميز وفك ترميز أجزاء الروابط", "Encode and decode URL components", "dev", 0, String.raw`from urllib.parse import quote, unquote

if __name__ == "__main__":
    mode = input("(e)ncode أو (d)ecode: ")
    t = input("النص: ")
    print(quote(t, safe="") if mode.startswith("e") else unquote(t))`],
];

export const catalogTools: CatalogTool[] = rows.map(T);
