// Runs every tests/*.test.js, one small node process at a time. node tests/run.js
const fs = require("fs");
const path = require("path");
const { spawnSync } = require("child_process");
const files = fs.readdirSync(__dirname).filter((f) => f.endsWith(".test.js")).sort();
let bad = 0;
for (const f of files) {
  const r = spawnSync(process.execPath, [path.join(__dirname, f)], { encoding: "utf8" });
  process.stdout.write(r.stdout || "");
  process.stderr.write(r.stderr || "");
  if (r.status !== 0) bad++;
}
console.log(bad ? `${bad} of ${files.length} test files FAILED` : `all ${files.length} test files passed`);
process.exitCode = bad ? 1 : 0;
