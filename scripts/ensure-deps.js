const fs = require("fs");
const { execSync } = require("child_process");

if (!fs.existsSync("node_modules/next/package.json")) {
  console.log("[RapGenius] Dependencies missing — running npm install…");
  execSync("npm install", { stdio: "inherit" });
}
