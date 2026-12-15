// Built-in tools shown on /tools. Pure data: the server reads the same list to scan them before purchase.
export const defaultTools: any[] = [
  { 
    id: 1, 
    name: "بحث IP", 
    nameEn: "IP Lookup",
    description: "اعرف معلومات أي عنوان IP",
    descriptionEn: "Get information about any IP address",
    icon: "Globe", 
    category: "networks",
    categoryName: "شبكات",
    categoryNameEn: "Networks",
    isPremium: false, 
    slug: "ip-lookup", 
    pointsCost: 0, 
    code: `import requests\n\ndef get_ip_info(ip):\n    try:\n        response = requests.get(f'http://ip-api.com/json/{ip}')\n        data = response.json()\n        return {\n            "IP": ip,\n            "الدولة": data.get('country'),\n            "المدينة": data.get('city'),\n            "مزود الخدمة": data.get('isp')\n        }\n    except:\n        return {"error": "حدث خطأ"}` 
  },
  { 
    id: 2, 
    name: "فحص DNS", 
    nameEn: "DNS Lookup",
    description: "استعلم عن سجلات DNS",
    descriptionEn: "Query DNS records",
    icon: "Activity", 
    category: "networks",
    categoryName: "شبكات",
    categoryNameEn: "Networks",
    isPremium: false, 
    slug: "dns-lookup", 
    pointsCost: 0, 
    code: `import dns.resolver\n\ndef dns_lookup(domain, record_type='A'):\n    try:\n        answers = dns.resolver.resolve(domain, record_type)\n        return [str(rdata) for rdata in answers]\n    except:\n        return ["لم يتم العثور على سجلات"]` 
  },
  { 
    id: 3, 
    name: "اختبار Ping", 
    nameEn: "Ping Test",
    description: "اختبر سرعة الاستجابة",
    descriptionEn: "Test response speed",
    icon: "Zap", 
    category: "networks",
    categoryName: "شبكات",
    categoryNameEn: "Networks",
    isPremium: false, 
    slug: "ping", 
    pointsCost: 0, 
    code: `import subprocess\nimport platform\n\ndef ping_host(host):\n    param = '-n' if platform.system().lower() == 'windows' else '-c'\n    command = ['ping', param, '4', host]\n    result = subprocess.run(command, capture_output=True, text=True)\n    return result.stdout` 
  },
  { 
    id: 4, 
    name: "HTTP Headers", 
    nameEn: "HTTP Headers",
    description: "اعرض ترويسات HTTP",
    descriptionEn: "View HTTP headers",
    icon: "Globe", 
    category: "development",
    categoryName: "تطوير",
    categoryNameEn: "Development",
    isPremium: false, 
    slug: "http-headers", 
    pointsCost: 0, 
    code: `import requests\n\ndef get_headers(url):\n    try:\n        response = requests.get(url, timeout=10)\n        return dict(response.headers)\n    except:\n        return {"error": "حدث خطأ"}` 
  },
  { 
    id: 5, 
    name: "مولد كلمة مرور", 
    nameEn: "Password Generator",
    description: "أنشئ كلمات مرور قوية",
    descriptionEn: "Generate strong passwords",
    icon: "Lock", 
    category: "encryption",
    categoryName: "تشفير",
    categoryNameEn: "Encryption",
    isPremium: false, 
    slug: "password-gen", 
    pointsCost: 0, 
    code: `import random\nimport string\n\ndef generate_password(length=16):\n    chars = string.ascii_letters + string.digits + "!@#$%^&*"\n    return ''.join(random.choice(chars) for _ in range(length))` 
  },
  { 
    id: 6, 
    name: "محرر JSON", 
    nameEn: "JSON Editor",
    description: "تحقق من صحة JSON ونسّقه",
    descriptionEn: "Validate and format JSON",
    icon: "Terminal", 
    category: "development",
    categoryName: "تطوير",
    categoryNameEn: "Development",
    isPremium: false, 
    slug: "json-editor", 
    pointsCost: 0, 
    code: `import json\n\ndef format_json(json_string):\n    try:\n        parsed = json.loads(json_string)\n        return json.dumps(parsed, indent=2, ensure_ascii=False)\n    except json.JSONDecodeError as e:\n        return f"خطأ: {e}"` 
  },
  { 
    id: 7,
    name: "فحص منافذ الجهاز المحلي",
    nameEn: "Localhost Port Checker",
    description: "تعرّف على المنافذ المفتوحة على جهازك المحلي فقط",
    descriptionEn: "Learn about open ports on your own local device only",
    icon: "Shield",
    category: "security",
    categoryName: "أمان",
    categoryNameEn: "Security",
    isPremium: true,
    slug: "port-scanner",
    pointsCost: 50,
    code: `import socket

# This learning example checks localhost only, never a remote host.
HOST = "127.0.0.1"

def check_local_ports(start_port=1, end_port=1024):
    if not (1 <= start_port <= end_port <= 1024):
        raise ValueError("Use a port range between 1 and 1024.")
    open_ports = []
    for port in range(start_port, end_port + 1):
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as sock:
            sock.settimeout(0.25)
            if sock.connect_ex((HOST, port)) == 0:
                open_ports.append(port)
    return open_ports

if __name__ == "__main__":
    print("Open localhost ports:", check_local_ports())` 
  },
  { 
    id: 8, 
    name: "تشفير الملفات", 
    nameEn: "File Encryptor",
    description: "تشفير وفك تشفير الملفات بـ AES",
    descriptionEn: "Encrypt and decrypt files with AES",
    icon: "Key", 
    category: "encryption",
    categoryName: "تشفير",
    categoryNameEn: "Encryption",
    isPremium: true, 
    slug: "file-encryptor", 
    pointsCost: 75, 
    code: `from Crypto.Cipher import AES\nimport base64\n\ndef encrypt_file(data, key):\n    cipher = AES.new(key.encode(), AES.MODE_EAX)\n    ciphertext, tag = cipher.encrypt_and_digest(data.encode())\n    return base64.b64encode(cipher.nonce + ciphertext).decode()` 
  },
];
