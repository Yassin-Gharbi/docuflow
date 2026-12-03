# Image de DocuFlow. Elle est construite par GitHub Actions :
# pas besoin d'avoir Docker sur votre machine.

# 1. Partir d'une image qui contient déjà Node 22
FROM node:22-alpine

# 2. Travailler dans le dossier /app du conteneur
WORKDIR /app

# 3. Installer les dépendances d'abord (Docker garde cette étape en cache tant que package*.json ne change pas)
COPY package.json package-lock.json ./
RUN npm ci

# 4. Copier le code
COPY tsconfig.json ./
COPY src ./src

# 5. Démarrer l'application sur le port 3000
ENV PORT=3000
EXPOSE 3000
CMD ["npx", "tsx", "src/server.ts"]
