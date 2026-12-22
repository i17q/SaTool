import socket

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
    print("Open localhost ports:", check_local_ports())