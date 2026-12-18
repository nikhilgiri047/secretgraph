export const demoFiles = [
  {
    path: '.env.development',
    content: `# development env
APP_NAME=secretgraph-demo
PORT=3000
DATABASE_URL=postgres://app:devpass123@localhost:5432/appdb
REDIS_URL=redis://:devredis@localhost:6379
JWT_SECRET=dev-jwt-secret-not-strong
STRIPE_KEY=PLACEHOLDER_STRIPE_KEY
OPENAI_API_KEY=sk-proj-abcdefghijklmnopqrstuvwxyz0123456789ABCDEFGHIJ
AWS_ACCESS_KEY_ID=AKIAIOSFODNN7EXAMPLE
AWS_SECRET_ACCESS_KEY=wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY
GITHUB_TOKEN=ghp_abcdefghijklmnopqrstuvwxyz0123456789
SLACK_WEBHOOK=PLACEHOLDER_SLACK_WEBHOOK
# referenced but never defined:
CACHE_TTL=\${CACHE_TTL_SECONDS}
`
  },
  {
    path: '.env.production',
    content: `# production env
APP_NAME=secretgraph-demo
PORT=3000
DATABASE_URL=postgres://app:Pr0d$ecureP@ss!@db.prod.internal:5432/appdb
REDIS_URL=redis://:prodredis99@redis.prod.internal:6379
JWT_SECRET=prod-jwt-very-strong-secret-9f8a7b6c5d4e3f2a1b0c
STRIPE_KEY=PLACEHOLDER_STRIPE_KEY
OPENAI_API_KEY=sk-proj-abcdefghijklmnopqrstuvwxyz0123456789ABCDEFGHIJ
AWS_ACCESS_KEY_ID=AKIAIOSFODNN7EXAMPLE
AWS_SECRET_ACCESS_KEY=wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY
GITHUB_TOKEN=ghp_abcdefghijklmnopqrstuvwxyz0123456789
SLACK_WEBHOOK=PLACEHOLDER_SLACK_WEBHOOK
SENTRY_DSN=https://abc123@o456.ingest.sentry.io/789
`
  },
  {
    path: 'docker-compose.yml',
    content: `version: "3.9"
services:
  api:
    image: demo/api:1.0
    environment:
      - DATABASE_URL=\${DATABASE_URL}
      - JWT_SECRET=\${JWT_SECRET}
      - STRIPE_KEY=\${STRIPE_KEY}
    secrets:
      - db_password
  worker:
    image: demo/worker:1.0
    environment:
      DATABASE_URL: \${DATABASE_URL}
      OPENAI_API_KEY: \${OPENAI_API_KEY}
secrets:
  db_password:
    file: ./secrets/db_password.txt
`
  },
  {
    path: 'k8s/deployment.yaml',
    content: `apiVersion: apps/v1
kind: Deployment
metadata:
  name: api-server
spec:
  template:
    spec:
      containers:
        - name: api
          env:
            - name: DATABASE_URL
              valueFrom:
                secretKeyRef:
                  name: app-secrets
                  key: database_url
            - name: JWT_SECRET
              valueFrom:
                secretKeyRef:
                  name: app-secrets
                  key: jwt_secret
`
  },
  {
    path: '.github/workflows/ci.yml',
    content: `name: CI
on: [push]
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - run: npm test
        env:
          STRIPE_KEY: \${{ secrets.STRIPE_KEY }}
          OPENAI_API_KEY: \${{ secrets.OPENAI_API_KEY }}
  deploy:
    runs-on: ubuntu-latest
    needs: build
    steps:
      - run: ./deploy.sh
        env:
          AWS_ACCESS_KEY_ID: \${{ secrets.AWS_ACCESS_KEY_ID }}
`
  },
  {
    path: 'infra/main.tfvars',
    content: `aws_region = "us-east-1"
db_password = "T3rraform$ecret!"
api_token = "tf-api-token-9876543210abcdef"
`
  },
  {
    path: 'config.example.json',
    content: `{
  "database": { "url": "postgres://app:devpass123@localhost:5432/appdb" },
  "jwtSecret": "dev-jwt-secret-not-strong",
  "stripeKey": "PLACEHOLDER_STRIPE_KEY"
}`
  }
];

export const demoHar = null;
