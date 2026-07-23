FROM mcr.microsoft.com/playwright:v1.54.1-jammy

WORKDIR /workspace

COPY package*.json ./
RUN npm ci

COPY . .

ENV CI=true

CMD ["npm", "run", "test"]
