module.exports = {
  apps: [
    {
      name: "kb-rag-backend",
      cwd: "./backend",
      interpreter: "none",
      script: "uv",
      args: "run python main.py",
      env: {
        BACKEND_PORT: "13423",
        FRONTEND_URL: "http://localhost:13204",
        CHROMA_PERSIST_DIR: "../data/chromadb",
      },
      max_restarts: 5,
      restart_delay: 3000,
      log_date_format: "YYYY-MM-DD HH:mm:ss",
    },
    {
      name: "kb-rag-frontend",
      cwd: "./frontend",
      interpreter: "none",
      script: "bun",
      args: "run dev",
      env: {
        VITE_API_URL: "http://localhost:13423",
      },
      max_restarts: 5,
      restart_delay: 3000,
      log_date_format: "YYYY-MM-DD HH:mm:ss",
    },
  ],
};
