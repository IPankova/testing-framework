FROM mcr.microsoft.com/playwright:v1.61.1-jammy

WORKDIR /workspace

COPY package*.json ./
RUN npm ci

COPY . .

ENV CI=true

CMD ["npm", "run", "test"]
