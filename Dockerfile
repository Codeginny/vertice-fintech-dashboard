# Imagen para publicar la demo (Coolify u otro servidor con Docker). Funciona en ARM y x86.
# Sin DATABASE_URL usa PGlite embebido en .data/ y carga los datos de demostración solos.
FROM node:22-slim
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build
ENV NODE_ENV=production PORT=3000
EXPOSE 3000
CMD ["npx", "next", "start", "-p", "3000"]
