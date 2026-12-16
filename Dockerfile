FROM public.ecr.aws/docker/library/node:22-bookworm-slim
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev --no-audit --no-fund
ARG SOURCE_COMMIT
ENV NODE_ENV=production PORT=3000 SOURCE_COMMIT=${SOURCE_COMMIT}
LABEL org.opencontainers.image.revision="${SOURCE_COMMIT}"
COPY . .
RUN node -e 'const fs = require("node:fs"); const path = require("node:path"); const revision = process.env.SOURCE_COMMIT; if (!/^[0-9a-f]{40}$/i.test(revision || "")) { console.error("SOURCE_COMMIT must be a full 40-character Git SHA"); process.exit(1); } fs.mkdirSync(".build", { recursive: true }); fs.writeFileSync(path.join(".build", "release.json"), JSON.stringify({ revision: revision.toLowerCase() }) + "\n", { flag: "wx", mode: 0o644 });'
USER node
EXPOSE 3000
HEALTHCHECK --interval=15s --timeout=5s --start-period=30s CMD node -e "fetch('http://127.0.0.1:'+process.env.PORT+'/health/ready',{signal:AbortSignal.timeout(4000)}).then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["sh", "-c", "node scripts/check-release-readiness.js && exec node index.js"]
