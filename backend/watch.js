const fs = require("fs");
const path = require("path");
const { spawn } = require("child_process");

const watchDir = __dirname;
const watchedExtensions = new Set([".js", ".json", ".env"]);

let serverProcess;
let restartTimer;

function shouldRestart(filename) {
  if (!filename) return false;

  const baseName = path.basename(filename);
  const extName = path.extname(filename);

  return (
    watchedExtensions.has(extName) ||
    baseName === ".env" ||
    baseName === "package-lock.json"
  );
}

function startServer() {
  serverProcess = spawn("node", ["index.js"], {
    cwd: watchDir,
    stdio: "inherit",
  });

  serverProcess.on("exit", (code, signal) => {
    if (signal !== "SIGTERM" && signal !== "SIGINT" && code !== 0) {
      console.log(`Server exited with code ${code}`);
    }
  });
}

function restartServer(filename) {
  clearTimeout(restartTimer);

  restartTimer = setTimeout(() => {
    console.log(`Restarting server because ${filename} changed...`);

    if (serverProcess) {
      serverProcess.kill("SIGTERM");
      serverProcess.once("exit", startServer);
      return;
    }

    startServer();
  }, 150);
}

startServer();

fs.watch(watchDir, (eventType, filename) => {
  if (eventType === "change" && shouldRestart(filename)) {
    restartServer(filename);
  }
});

process.on("SIGINT", () => {
  if (serverProcess) {
    serverProcess.kill("SIGINT");
  }
  process.exit(0);
});

