FROM node:22-alpine

WORKDIR /workspace

RUN corepack enable

COPY . .
RUN pnpm install --frozen-lockfile

ARG VITE_API_BASE_URL=http://127.0.0.1:8000/api
ENV VITE_API_BASE_URL=${VITE_API_BASE_URL}

EXPOSE 5173

CMD ["pnpm", "--filter", "@todo/web", "dev"]
