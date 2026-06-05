import { useState, useRef, useEffect } from "react";

// نظام ملفات وهمي للمحاكي
interface File {
  name: string;
  type: "file" | "dir";
  content?: string;
  children?: File[];
}

const fileSystem: Record<string, File> = {
  "/": {
    name: "/",
    type: "dir",
    children: [
      { name: "home", type: "dir", children: [] },
      { name: "etc", type: "dir", children: [] },
      { name: "var", type: "dir", children: [] },
      { name: "tmp", type: "dir", children: [] },
      { name: "usr", type: "dir", children: [] }
    ]
  },
  "/home": {
    name: "home",
    type: "dir",
    children: [
      { name: "user", type: "dir", children: [
        { name: "Desktop", type: "dir", children: [] },
        { name: "Documents", type: "dir", children: [] },
        { name: "Downloads", type: "dir", children: [] },
        { name: "nmap_scan.txt", type: "file", content: "PORT     STATE    SERVICE\n22/tcp   open     ssh\n80/tcp   open     http\n443/tcp  open     https" }
      ] }
    ]
  }
};

let currentPath = "/home/user";
let commandHistory: string[] = [];
let historyIndex = -1;

// نقاط المستخدم
let userPoints = parseInt(localStorage.getItem("terminal_points") || "0");

const savePoints = () => {
  localStorage.setItem("terminal_points", userPoints.toString());
};

const addPoints = (amount: number) => {
  userPoints += amount;
  savePoints();
  return userPoints;
};

// دالة الحصول على الملف أو المجلد
const getNodeAtPath = (path: string): File | null => {
  if (path === "/") return fileSystem["/"];
  const parts = path.split("/").filter(p => p);
  let current: any = fileSystem["/"];
  for (const part of parts) {
    if (current.type === "dir" && current.children) {
      const found = current.children.find((c: File) => c.name === part);
      if (!found) return null;
      current = found;
    } else {
      return null;
    }
  }
  return current;
};

// دالة تنفيذ الأوامر
const executeCommand = (cmd: string): { output: string; points: number } => {
  const trimmed = cmd.trim();
  if (trimmed === "") return { output: "", points: 0 };
  
  let output = "";
  let earnedPoints = 0;
  
  const parts = trimmed.split(" ");
  const mainCmd = parts[0];
  const args = parts.slice(1);
  
  // ========== أوامر الملفات ==========
  if (mainCmd === "ls") {
    const current = getNodeAtPath(currentPath);
    if (current && current.type === "dir" && current.children) {
      output = current.children.map(c => c.type === "dir" ? `📁 ${c.name}` : `📄 ${c.name}`).join("\n") || "(empty)";
      earnedPoints = 5;
    } else {
      output = "ls: cannot access directory";
    }
  }
  
  else if (mainCmd === "pwd") {
    output = currentPath;
    earnedPoints = 3;
  }
  
  else if (mainCmd === "cd") {
    const target = args[0] || "/";
    if (target === "..") {
      const newPath = currentPath.split("/").slice(0, -1).join("/") || "/";
      currentPath = newPath;
      output = "";
      earnedPoints = 5;
    } else if (target === "~" || target === "/home/user") {
      currentPath = "/home/user";
      output = "";
      earnedPoints = 5;
    } else {
      const newPath = currentPath === "/" ? `/${target}` : `${currentPath}/${target}`;
      const targetNode = getNodeAtPath(newPath);
      if (targetNode && targetNode.type === "dir") {
        currentPath = newPath;
        output = "";
        earnedPoints = 5;
      } else {
        output = `bash: cd: ${target}: No such file or directory`;
      }
    }
  }
  
  else if (mainCmd === "cat") {
    const fileName = args[0];
    if (fileName) {
      const filePath = currentPath === "/" ? `/${fileName}` : `${currentPath}/${fileName}`;
      const file = getNodeAtPath(filePath);
      if (file && file.type === "file") {
        output = file.content || "(empty file)";
        earnedPoints = 10;
      } else {
        output = `cat: ${fileName}: No such file`;
      }
    } else {
      output = "cat: missing file operand";
    }
  }
  
  else if (mainCmd === "mkdir") {
    const dirName = args[0];
    if (dirName) {
      const current = getNodeAtPath(currentPath);
      if (current && current.type === "dir" && current.children) {
        if (!current.children.find(c => c.name === dirName)) {
          current.children.push({ name: dirName, type: "dir", children: [] });
          output = `📁 Created directory: ${dirName}`;
          earnedPoints = 15;
        } else {
          output = `mkdir: cannot create directory '${dirName}': File exists`;
        }
      }
    } else {
      output = "mkdir: missing operand";
    }
  }
  
  else if (mainCmd === "touch") {
    const fileName = args[0];
    if (fileName) {
      const current = getNodeAtPath(currentPath);
      if (current && current.type === "dir" && current.children) {
        if (!current.children.find(c => c.name === fileName)) {
          current.children.push({ name: fileName, type: "file", content: "" });
          output = `📄 Created file: ${fileName}`;
          earnedPoints = 10;
        } else {
          output = `File '${fileName}' already exists`;
        }
      }
    }
  }
  
  else if (mainCmd === "rm") {
    const target = args[0];
    if (target && target !== "-rf" && target !== "-r") {
      const current = getNodeAtPath(currentPath);
      if (current && current.type === "dir" && current.children) {
        const index = current.children.findIndex(c => c.name === target);
        if (index !== -1) {
          current.children.splice(index, 1);
          output = `🗑️ Removed: ${target}`;
          earnedPoints = 15;
        } else {
          output = `rm: cannot remove '${target}': No such file or directory`;
        }
      }
    } else if (target === "-rf" || target === "-r") {
      const dirToRemove = args[1];
      if (dirToRemove) {
        const current = getNodeAtPath(currentPath);
        if (current && current.type === "dir" && current.children) {
          const index = current.children.findIndex(c => c.name === dirToRemove);
          if (index !== -1) {
            current.children.splice(index, 1);
            output = `🗑️ Removed directory: ${dirToRemove}`;
            earnedPoints = 20;
          } else {
            output = `rm: cannot remove '${dirToRemove}': No such file or directory`;
          }
        }
      }
    }
  }
  
  else if (mainCmd === "echo") {
    output = args.join(" ");
    earnedPoints = 3;
  }
  
  else if (mainCmd === "grep") {
    output = "🔍 Grep simulation: pattern found in file (demo output)";
    earnedPoints = 10;
  }
  
  else if (mainCmd === "chmod") {
    output = `🔐 Changed permissions of ${args[1] || "file"} to ${args[0] || "755"}`;
    earnedPoints = 15;
  }
  
  // ========== أوامر النظام ==========
  else if (mainCmd === "whoami") {
    output = "user";
    earnedPoints = 3;
  }
  
  else if (mainCmd === "uname") {
    output = args.includes("-a") ? "Linux kali 6.1.0-kali5-amd64 #1 SMP PREEMPT_DYNAMIC" : "Linux";
    earnedPoints = 3;
  }
  
  else if (mainCmd === "ifconfig") {
    output = `eth0: flags=4163<UP,BROADCAST,RUNNING,MULTICAST>  mtu 1500
        inet 192.168.1.100  netmask 255.255.255.0  broadcast 192.168.1.255
        inet6 fe80::a00:27ff:fe4e:66a1  prefixlen 64  scopeid 0x20
        ether 08:00:27:4e:66:a1  txqueuelen 1000  (Ethernet)
        RX packets 1234  bytes 1234567 (1.2 MB)
        TX packets 567  bytes 567890 (567.8 KB)

lo: flags=73<UP,LOOPBACK,RUNNING>  mtu 65536
        inet 127.0.0.1  netmask 255.0.0.0
        loopback  txqueuelen 1000  (Local Loopback)`;
    earnedPoints = 10;
  }
  
  else if (mainCmd === "ping") {
    const target = args[0] || "google.com";
    output = `PING ${target} (142.250.185.46) 56(84) bytes of data.
64 bytes from ${target} (142.250.185.46): icmp_seq=1 ttl=117 time=15.2 ms
64 bytes from ${target} (142.250.185.46): icmp_seq=2 ttl=117 time=14.8 ms
64 bytes from ${target} (142.250.185.46): icmp_seq=3 ttl=117 time=15.1 ms

--- ${target} ping statistics ---
3 packets transmitted, 3 received, 0% packet loss, time 2003ms
rtt min/avg/max/mdev = 14.8/15.033/15.2/0.173 ms`;
    earnedPoints = 10;
  }
  
  else if (mainCmd === "netstat") {
    output = `Active Internet connections (w/o servers)
Proto Recv-Q Send-Q Local Address           Foreign Address         State      
tcp        0      0 192.168.1.100:22         192.168.1.50:54321      ESTABLISHED
tcp        0      0 192.168.1.100:443        192.168.1.30:12345      TIME_WAIT  
tcp        0      0 192.168.1.100:80         192.168.1.20:54322      ESTABLISHED
udp        0      0 192.168.1.100:53         0.0.0.0:*                           `;
    earnedPoints = 10;
  }
  
  else if (mainCmd === "ps") {
    output = `  PID TTY          TIME CMD
 1234 pts/0    00:00:00 bash
 2345 pts/0    00:00:00 ps
 3456 pts/0    00:00:01 python3
 4567 pts/0    00:00:00 nmap`;
    earnedPoints = 5;
  }
  
  else if (mainCmd === "kill") {
    const pid = args[0];
    output = `✅ Process ${pid || "1234"} terminated successfully`;
    earnedPoints = 10;
  }
  
  else if (mainCmd === "sudo") {
    output = `[sudo] password for user: \n✅ Command '${args.join(" ")}' executed with root privileges`;
    earnedPoints = 15;
  }
  
  else if (mainCmd === "apt") {
    if (args[0] === "update") {
      output = `Hit:1 http://kali.download/kali kali-rolling InRelease
Reading package lists... Done`;
      earnedPoints = 15;
    } else if (args[0] === "install") {
      output = `Reading package lists... Done
Building dependency tree... Done
The following NEW packages will be installed:
  ${args[1] || "package"}
0 upgraded, 1 newly installed, 0 to remove and 0 not upgraded.
Need to get 1,234 kB of archives.
After this operation, 5,678 kB of additional disk space will be used.
Do you want to continue? [Y/n] y
(Simulated installation completed)`;
      earnedPoints = 20;
    } else {
      output = "Usage: apt update | install <package>";
    }
  }
  
  else if (mainCmd === "python3") {
    output = `Python 3.11.4 (main, Jun 13 2023, 12:45:12) 
[GCC 12.2.0] on linux
Type "help", "copyright", "credits" or "license" for more information.
>>> (Python interactive mode simulated)`;
    earnedPoints = 10;
  }
  
  // ========== أدوات كالي لينكس ==========
  else if (mainCmd === "nmap") {
    if (args.includes("-h") || args.includes("--help")) {
      output = `Nmap 7.94 usage: nmap [Scan Type(s)] [Options] {target specification}
  -sS : TCP SYN scan
  -sT : TCP connect scan
  -sU : UDP scan
  -sV : Version detection
  -O  : OS detection
  -p  : Port range (e.g., -p 1-1000)
  -A  : Aggressive scan
  example: nmap -sV scanme.nmap.org`;
      earnedPoints = 15;
    } else {
      const target = args.pop() || "localhost";
      output = `Starting Nmap 7.94 at ${new Date().toLocaleTimeString()}
Nmap scan report for ${target}
Host is up (0.0012s latency).
Not shown: 995 closed ports
PORT     STATE    SERVICE    VERSION
22/tcp   open     ssh        OpenSSH 8.9p1
80/tcp   open     http       Apache httpd 2.4.52
443/tcp  open     https      Apache httpd 2.4.52
3306/tcp open     mysql      MySQL 8.0.31
8080/tcp open     http-proxy
OS detected: Linux 5.15

Nmap done: 1 IP address (1 host up) scanned in 2.34 seconds`;
      earnedPoints = 25;
    }
  }
  
  else if (mainCmd === "hydra") {
    output = `Hydra v9.5 (c) 2024 by van Hauser/THC
[DATA] attacking ssh://192.168.1.100:22/
[STATUS] 256.00 tries/min, 256 tries in 00:01h
[22][ssh] host: 192.168.1.100   login: root   password: toor
1 of 1 target successfully completed, 1 valid password found`;
    earnedPoints = 30;
  }
  
  else if (mainCmd === "sqlmap") {
    output = `        ___
       __H__
 ___ ___[']_____ ___ ___  {1.8.4#stable}
|_ -| . [)]     | .'| . |
|___|_  ["]_|_|_|__,|  _|
      |_|V...       |_|   https://sqlmap.org

[*] starting @ ${new Date().toLocaleTimeString()}

[01:23:45] [INFO] testing connection to the target URL
[01:23:46] [INFO] checking if the target is vulnerable
[01:23:47] [INFO] target is vulnerable
[01:23:48] [INFO] retrieved: admin
[01:23:49] [INFO] retrieved: 5f4dcc3b5aa765d61d8327deb882cf99

Database: test_db
Table: users
[1 entry]
+----+----------+----------+
| id | username | password |
+----+----------+----------+
| 1  | admin    | 12345    |
+----+----------+----------+

[*] ending @ ${new Date().toLocaleTimeString()}`;
    earnedPoints = 35;
  }
  
  else if (mainCmd === "msfconsole") {
    output = `                                                  
   =[ metasploit v6.3.4-dev                          ]
+ -- --=[ 2377 exploits - 1224 auxiliary - 416 post       ]
+ -- --=[ 1380 payloads - 46 encoders - 11 nops            ]
+ -- --=[ 9 evasion                                       ]

Metasploit tip: Use 'help' to see all commands
msf6 > use exploit/multi/handler
msf6 exploit(multi/handler) > set PAYLOAD linux/x64/meterpreter/reverse_tcp
PAYLOAD => linux/x64/meterpreter/reverse_tcp
msf6 exploit(multi/handler) > set LHOST 192.168.1.100
LHOST => 192.168.1.100
msf6 exploit(multi/handler) > exploit

[*] Started reverse TCP handler on 192.168.1.100:4444
[*] Sending stage (3045348 bytes) to 192.168.1.50
[*] Meterpreter session 1 opened

meterpreter > getuid
Server username: root
meterpreter > sysinfo
Computer    : victim-pc
OS          : Ubuntu 22.04
Arch        : x64
Meterpreter : x64/linux

meterpreter >`;
    earnedPoints = 50;
  }
  
  else if (mainCmd === "aircrack-ng") {
    output = `                                Aircrack-ng 1.7
  
  [00:00:00] 2/2 testers (100%) done

  Reading packets, please wait...
  Opening dump.cap
  Read 12345 packets.

  # BSSID              ESSID                     Encryption
  1  AA:BB:CC:DD:EE:FF  MyWiFi                    WPA (1 handshake)
  
  Choosing first network as target.

  [00:00:01] Trying 12345678 wordlist...
  KEY FOUND! [ password123 ]

  Querying ...
  Current password: password123`;
    earnedPoints = 40;
  }
  
  else if (mainCmd === "john") {
    output = `Created directory: /home/user/.john
Loaded 1 password hash (MD5 [MD5 32/64])
Press 'q' or Ctrl-C to abort, almost any other key for status
0g 0:00:00:07 0.00% (ETA: 00:00:57) 0g/s 12345Kp/s 12345Kc/s 12345KC/s 123456..qwerty
password123 (admin)
1g 0:00:00:12 100% 0.08333g/s 12345Kp/s 12345KC/s 12345KC/s (admin)
Use the "--show" option to display all of the cracked passwords reliably
Session completed.`;
    earnedPoints = 30;
  }
  
  else if (mainCmd === "wireshark") {
    output = `** (wireshark:1234): WARNING **: Running wireshark as user with high privileges
Capturing on 'eth0'
1   0.000000 192.168.1.100 → 142.250.185.46 TCP 74 22 → 443 [SYN] Seq=0 Win=64240
2   0.015234 142.250.185.46 → 192.168.1.100 TCP 74 443 → 22 [SYN, ACK] Seq=0 Ack=1
3   0.015456 192.168.1.100 → 142.250.185.46 TCP 66 22 → 443 [ACK] Seq=1 Ack=1
4   0.021678 192.168.1.100 → 142.250.185.46 HTTP 198 GET / HTTP/1.1
5   0.045678 142.250.185.46 → 192.168.1.100 HTTP 1456 HTTP/1.1 200 OK
^C5 packets captured`;
    earnedPoints = 20;
  }
  
  // ========== أوامر إضافية ==========
  else if (mainCmd === "clear" || mainCmd === "cls") {
    return { output: "CLEAR", points: 0 };
  }
  
  else if (mainCmd === "history") {
    output = commandHistory.map((c, i) => `  ${i + 1}  ${c}`).join("\n") || "  (empty history)";
    earnedPoints = 3;
  }
  
  else if (mainCmd === "help") {
    output = `الأوامر المتاحة في محاكي كالي لينكس:

📁 إدارة الملفات:
  ls, cd, pwd, mkdir, rm, touch, cat, echo, grep, chmod

🖥️ معلومات النظام:
  whoami, uname, ifconfig, ping, netstat, ps, kill, sudo

📦 إدارة الحزم:
  apt update, apt install <package>

🐍 البرمجة:
  python3, echo

🔐 أدوات كالي لينكس:
  nmap, hydra, sqlmap, msfconsole, aircrack-ng, john, wireshark

📜 أوامر عامة:
  clear, history, help, points, challenge

🏆 الأوامر الخاصة:
  points - عرض نقاطك
  challenge - تحديات يومية للحصول على نقاط

💡 نصيحة: ابدأ بـ 'help' ثم جرب 'ls' و 'pwd' و 'cd'`;
    earnedPoints = 10;
  }
  
  else if (mainCmd === "points") {
    output = `🏆 نقاطك الحالية: ${userPoints}
📊 المستوى: ${Math.floor(userPoints / 100) + 1}
🎯 النقاط للمستوى التالي: ${100 - (userPoints % 100)}
📈 إجمالي الأوامر المنفذة: ${commandHistory.length}`;
    earnedPoints = 5;
  }
  
  else if (mainCmd === "challenge") {
    const challenges = [
      "استخدم 'ls' لرؤية الملفات في المجلد الحالي",
      "انتقل إلى مجلد 'Documents' باستخدام 'cd'",
      "أنشئ ملف جديد باسم 'test.txt' باستخدام 'touch'",
      "استخدم 'nmap -sV localhost' لفحص الإصدارات",
      "اكتب 'whoami' لمعرفة اسم المستخدم"
    ];
    const randomChallenge = challenges[Math.floor(Math.random() * challenges.length)];
    output = `🔐 التحدي اليومي:
${randomChallenge}

🏆 المكافأة: +25 نقطة عند الإكمال`;
    earnedPoints = 15;
  }
  
  else {
    output = `bash: ${mainCmd}: command not found
📌 اكتب 'help' لرؤية جميع الأوامر المتاحة`;
  }
  
  // إضافة النقاط
  if (earnedPoints > 0) {
    addPoints(earnedPoints);
    output += `\n\n✨ +${earnedPoints} نقطة! (إجمالي: ${userPoints + earnedPoints})`;
  }
  
  return { output, points: earnedPoints };
};

export default function TerminalTrainer({ tool = "kali" }: { tool?: string }) {
  const [commands, setCommands] = useState<{ input: string; output: string }[]>([]);
  const [input, setInput] = useState("");
  const terminalEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    userPoints = parseInt(localStorage.getItem("terminal_points") || "0");
    setCommands([{
      input: "system",
      output: `🔒 ${tool.toUpperCase()} Terminal Simulator - Kali Linux Edition

📌 نظام ملفات وهمي متكامل
📌 أكثر من 30 أمراً مدعوماً
📌 نظام نقاط وتحديات
📌 محاكاة واقعية لأدوات كالي لينكس

${"=".repeat(50)}
💡 اكتب 'help' لبدء المغامرة!
💡 اكتب 'points' لمعرفة نقاطك الحالية
💡 اكتب 'challenge' للحصول على تحديات يومية

${"=".repeat(50)}
`
    }]);
    if (inputRef.current) {
      inputRef.current.focus();
    }
  }, [tool]);

  useEffect(() => {
    terminalEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [commands]);

  const handleExecute = () => {
    if (!input.trim()) return;
    
    commandHistory.push(input);
    const { output, points } = executeCommand(input);
    
    if (output === "CLEAR") {
      setCommands([]);
    } else {
      setCommands(prev => [...prev, { input, output }]);
    }
    
    setInput("");
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleExecute();
    } else if (e.key === "ArrowUp") {
      if (historyIndex < commandHistory.length - 1) {
        historyIndex++;
        setInput(commandHistory[commandHistory.length - 1 - historyIndex]);
      }
    } else if (e.key === "ArrowDown") {
      if (historyIndex > 0) {
        historyIndex--;
        setInput(commandHistory[commandHistory.length - 1 - historyIndex]);
      } else if (historyIndex === 0) {
        historyIndex = -1;
        setInput("");
      }
    }
  };

  return (
    <div className="bg-black rounded-xl overflow-hidden border border-green-500/30 shadow-lg">
      <div className="bg-gray-900 px-4 py-2 border-b border-green-500/30 flex items-center gap-2">
        <div className="w-3 h-3 rounded-full bg-red-500"></div>
        <div className="w-3 h-3 rounded-full bg-yellow-500"></div>
        <div className="w-3 h-3 rounded-full bg-green-500"></div>
        <span className="text-xs text-gray-400 ml-2">user@kali:~/{tool}</span>
        <span className="text-xs text-green-400 ml-auto">🏆 {userPoints} نقطة</span>
      </div>
      
      <div className="p-4 font-mono text-sm h-96 overflow-y-auto">
        {commands.map((cmd, idx) => (
          <div key={idx} className="mb-3">
            {cmd.input !== "system" && (
              <div className="text-green-400">
                user@kali:~$ <span className="text-white">{cmd.input}</span>
              </div>
            )}
            <div className="text-gray-300 whitespace-pre-wrap mt-1">
              {cmd.output}
            </div>
          </div>
        ))}
        
        <div className="flex items-center gap-2 mt-2">
          <span className="text-green-400">user@kali:~$</span>
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyPress={handleKeyPress}
            className="flex-1 bg-transparent outline-none text-white font-mono"
            placeholder="اكتب أمراً... (مثال: help, ls, nmap -h)"
            autoFocus
          />
        </div>
        
        <div ref={terminalEndRef} />
      </div>
      
      <div className="bg-gray-900 px-4 py-2 text-xs text-gray-500 border-t border-green-500/30">
        💡 نصيحة: اكتب 'help' لجميع الأوامر | 'challenge' لتحديات يومية | ⬆️ ⬇️ للتنقل في تاريخ الأوامر
      </div>
    </div>
  );
}