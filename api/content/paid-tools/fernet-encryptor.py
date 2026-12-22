from cryptography.fernet import Fernet

key = Fernet.generate_key()
f = Fernet(key)

if __name__ == "__main__":
    token = f.encrypt(input("النص: ").encode())
    print("المفتاح:", key.decode())
    print("المشفّر:", token.decode())
    print("بعد فك التشفير:", f.decrypt(token).decode())