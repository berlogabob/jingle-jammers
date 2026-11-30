const fs = require("fs");
const png = fs.readFileSync("assets/sprites.png");
const b64 = png.toString("base64");
let html = fs.readFileSync("index.html", "utf8");
const re = /const SPRITE_B64 = "data:image\/png;base64,[^"]*";/;
if (!re.test(html)) { console.error("NO MATCH for SPRITE_B64 line"); process.exit(1); }
const newline = 'const SPRITE_B64 = "data:image/png;base64,' + b64 + '";';
html = html.replace(re, newline);
fs.writeFileSync("index.html", html);
console.log("new SPRITE_B64 length:", newline.length);
console.log("index.html new size:", fs.readFileSync("index.html").length);
