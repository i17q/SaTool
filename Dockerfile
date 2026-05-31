# استخدم صورة Node.js رسمية
FROM node:18-alpine

# إنشاء مجلد العمل
WORKDIR /app

# نسخ ملفات package.json و package-lock.json
COPY package*.json ./

# تثبيت الاعتماديات
RUN npm install

# نسخ باقي الملفات
COPY . .

# بناء المشروع
RUN npm run build

# تحديد المنفذ
EXPOSE 3002

# تشغيل الخادم
CMD ["node", "server.cjs"]