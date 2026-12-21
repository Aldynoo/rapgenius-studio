const { app, BrowserWindow, dialog, ipcMain } = require("electron");
const fs = require("fs");
const http = require("http");
const path = require("path");

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".wav": "audio/wav",
  ".mp3": "audio/mpeg",
};

function siteDir() {
  return path.join(__dirname, "..", "out");
}

function serve(root) {
  return http.createServer((req, res) => {
    const urlPath = decodeURIComponent((req.url || "/").split("?")[0]);
    const relative = urlPath.replace(/^\/+/, "");
    let file = path.normalize(path.join(root, relative));
    if (!file.startsWith(root)) {
      res.writeHead(403);
      res.end();
      return;
    }
    if (urlPath.endsWith("/") || !path.extname(file)) {
      file = path.join(file, "index.html");
    }
    fs.readFile(file, (error, data) => {
      if (error) {
        res.writeHead(404);
        res.end("Not found");
        return;
      }
      res.writeHead(200, {
        "Content-Type": TYPES[path.extname(file)] || "application/octet-stream",
      });
      res.end(data);
    });
  });
}

function openWindow(port) {
  const window = new BrowserWindow({
    width: 1280,
    height: 840,
    minWidth: 900,
    minHeight: 640,
    title: "RapGenius Studio",
    autoHideMenuBar: true,
    backgroundColor: "#0b0d10",
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
  window.loadURL(`http://127.0.0.1:${port}/`);
  return window;
}

function filesFromPayload(files) {
  const out = {};
  for (const [name, value] of Object.entries(files || {})) {
    if (typeof value === "string") out[name] = value;
    else out[name] = Buffer.from(value);
  }
  return out;
}

async function writeStudio(folder, files) {
  const audioDir = path.join(folder, "audio");
  await fs.promises.rm(audioDir, { recursive: true, force: true });
  for (const [rel, data] of Object.entries(files)) {
    const parts = rel.split("/").filter(Boolean);
    if (parts.some((part) => part === "." || part === "..")) {
      throw new Error("Invalid save path");
    }
    const dest = path.join(folder, ...parts);
    const inside = path.relative(path.resolve(folder), path.resolve(dest));
    if (inside.startsWith("..") || path.isAbsolute(inside)) {
      throw new Error("Invalid save path");
    }
    await fs.promises.mkdir(path.dirname(dest), { recursive: true });
    await fs.promises.writeFile(dest, data);
  }
}

ipcMain.handle("save-studio", async (event, folder, files) => {
  const win = BrowserWindow.fromWebContents(event.sender);
  let target = folder;
  if (!target) {
    const picked = await dialog.showOpenDialog(win, {
      title: "Choose where to save RapGenius Studio",
      properties: ["openDirectory", "createDirectory"],
    });
    if (picked.canceled || !picked.filePaths[0]) return null;
    target = picked.filePaths[0];
  }
  await writeStudio(target, filesFromPayload(files));
  return { folder: target };
});

ipcMain.handle("open-studio", async (event) => {
  const win = BrowserWindow.fromWebContents(event.sender);
  const picked = await dialog.showOpenDialog(win, {
    title: "Open a RapGenius Studio folder",
    properties: ["openDirectory"],
  });
  if (picked.canceled || !picked.filePaths[0]) return null;
  const folder = picked.filePaths[0];
  const jsonPath = path.join(folder, "studio.json");
  if (!fs.existsSync(jsonPath)) {
    throw new Error("That folder has no RapGenius save (studio.json).");
  }
  const files = { "studio.json": await fs.promises.readFile(jsonPath, "utf8") };
  const audioDir = path.join(folder, "audio");
  if (fs.existsSync(audioDir)) {
    const walk = async (dir, prefix) => {
      const entries = await fs.promises.readdir(dir, { withFileTypes: true });
      for (const entry of entries) {
        const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) await walk(full, rel);
        else files[`audio/${rel}`] = await fs.promises.readFile(full);
      }
    };
    await walk(audioDir, "");
  }
  return { folder, files };
});

app.whenReady().then(() => {
  const root = siteDir();
  const server = serve(root);
  server.listen(0, "127.0.0.1", () => {
    const address = server.address();
    openWindow(typeof address === "object" && address ? address.port : 0);
  });
});

app.on("window-all-closed", () => {
  app.quit();
});
