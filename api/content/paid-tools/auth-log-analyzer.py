import re, collections, sys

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
        print(ip, n)