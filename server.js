const http = require("http");
const fs = require("fs");
const path = require("path");

const HOST = "127.0.0.1";
const START_PORT = Number(process.env.PORT) || 8080;
const ROOT = __dirname;

const MIME_TYPES = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".ico": "image/x-icon",
  ".jpeg": "image/jpeg",
  ".jpg": "image/jpeg",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml"
};

const server = http.createServer((req, res) => {
  const urlPath = (req.url || "/").split("?")[0];
  const relativePath = urlPath === "/" ? "index.html" : decodeURIComponent(urlPath.slice(1));
  const filePath = path.normalize(path.join(ROOT, relativePath));

  if (!filePath.startsWith(ROOT)) {
    res.writeHead(403, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Forbidden");
    return;
  }

  fs.readFile(filePath, (error, content) => {
    if (error) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Not found");
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || "application/octet-stream";
    res.writeHead(200, { "Content-Type": contentType });
    res.end(content);
  });
});
let currentPort = START_PORT;

function listen(port) {
  currentPort = port;
  server.listen(port, HOST, () => {
    console.log(`Demo server ready at http://${HOST}:${port}`);
  });
}

server.on("error", (error) => {
  if (error && error.code === "EADDRINUSE") {
    const nextPort = currentPort + 1;
    console.warn(`Port ${currentPort} is busy, trying ${nextPort}...`);
    setTimeout(() => listen(nextPort), 120);
    return;
  }

  throw error;
});

listen(START_PORT);
