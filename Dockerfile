FROM node:22-alpine
WORKDIR /app
COPY package.json ./
COPY src ./src
COPY static ./static
EXPOSE 8170
CMD ["node", "src/cli.js", "serve", "--port", "8170", "--host", "0.0.0.0"]
