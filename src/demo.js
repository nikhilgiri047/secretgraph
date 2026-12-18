export const demoFiles = [
  {
    path: '.env.development',
    content: `# development env
APP_NAME=secretgraph-demo
PORT=3000
DATABASE_URL=postgres://app:PLACEHOLDER_DB@localhost:5432/appdb
REDIS_URL=redis://:PLACEHOLDER_REDIS@localhost:6379
JWT_SECRET=dev-jwt-secret-not-strong
STRIPE_KEY=PLACEHOLDER_STRIPE_KEY
OPENAI_API_KEY=sk-proj-placeholderABCDEFGHIJklmnopqrstuvwxyz
AWS_ACCESS_KEY_ID=AKIAIOSFODNN7EXAMPLE
AWS_SECRET_ACCESS_KEY=wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY
GITHUB_TOKEN=ghp_placeholderabcdefghijklmnopqrstuvwxyz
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
DATABASE_URL=postgres://app:PLACEHOLDER_Pr0d$ecureP@ss!@db.prod.internal:5432/appdb
REDIS_URL=redis://:prodredis99@redis.prod.internal:6379
JWT_SECRET=prod-jwt-very-strong-secret-9f8a7b6c5d4e3f2a1b0c
STRIPE_KEY=PLACEHOLDER_STRIPE_KEY
OPENAI_API_KEY=sk-proj-placeholderABCDEFGHIJklmnopqrstuvwxyzABCDEFGHIJ
AWS_ACCESS_KEY_ID=AKIAIOSFODNN7EXAMPLE
AWS_SECRET_ACCESS_KEY=wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY
GITHUB_TOKEN=ghp_placeholderabcdefghijklmnopqrstuvwxyz
SENTRY_DSN=https://abc123@o456.ingest.sentry.io/PLACEHOLDER
`
  },
  {
    path: 'docker-compose.yml',
    content: `version: "3.9"\nservices:\n  api:\n    image: demo/api:1.0\n    environment:\n      - DATABASE_URL=\${DATABASE_URL}\n      - JWT_SECRET=\${JWT_SECRET}\n      - STRIPE_KEY=\${STRIPE_KEY}\n    secrets:\n      - db_password\n  worker:\n    image: demo/worker:1.0\n    environment:\n      DATABASE_URL: \${DATABASE_URL}\n      OPENAI_API_KEY: \${OPENAI_API_KEY}\nsecrets:\n  db_password:\n    file: ./secrets/db_password.txt\n`
  },
  {
    path: 'k8s/deployment.yaml',
    content: `apiVersion: apps/v1\nkind: Deployment\nmetadata:\n  name: api\nspec:\n  replicas: 1\n  selector:\n    matchLabels:\n      app: api\n  template:\n    metadata:\n      labels: { app: api }\n    spec:\n      containers:\n      - name: api\n        image: api:latest\n        env:\n        - name: DATABASE_URL\n          valueFrom:\n            configMapKeyRef:\n              name: api-config\n              key: DATABASE_URL\n        - name: JWT_SECRET\n          valueFrom:\n            configMapKeyRef:\n              name: api-config\n              key: JWT_SECRET\n        - name: STRIPE_KEY\n          valueFrom:\n            configMapKeyRef:\n              name: api-config\n              key: STRIPE_KEY\n`
  },
  {
    path: 'github/actions/deploy.yml',
    content: `name: Deploy\non:\n  push:\n    branches: [ main ]\njobs:\n  deploy:\n    runs-on: ubuntu-latest\n    env:\n      DATABASE_URL: \${DATABASE_URL}\n      JWT_SECRET: \${JWT_SECRET}\n      STRIPE_KEY: \${STRIPE_KEY}\n      OPENAI_API_KEY: \${OPENAI_API_KEY}\n      AWS_ACCESS_KEY_ID: \${AWS_ACCESS_KEY_ID}\n      AWS_SECRET_ACCESS_KEY: \${AWS_SECRET_ACCESS_KEY}\n      GITHUB_TOKEN: \${GITHUB_TOKEN}\n      SLACK_WEBHOOK: \${SLACK_WEBHOOK}\n    steps:\n      - uses: actions/checkout@v4\n      - name: Deploy\n        run: echo "Deploying..."`
  }
];
