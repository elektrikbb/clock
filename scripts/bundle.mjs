import { readFileSync as read, writeFileSync } from "node:fs";
let html = read("dist/index.html", "utf8")
  .replace(
    /<script .*?src="([^"]+)"><\/script>/,
    (_, src) =>
      '<script type="module">' +
      read("dist" + src, "utf8").replaceAll("</script>", "<\\/script>") +
      "</script>",
  )
  .replace(
    /<link .*?href="([^"]+)">/,
    (_, src) =>
      "<style>" +
      read("dist" + src, "utf8").replace(
        /url\((\/assets\/[^)]+)\)/g,
        (_, f) =>
          "url(data:font/woff2;base64," +
          read("dist" + f).toString("base64") +
          ")",
      ) +
      "</style>",
  );
for (const target of ["Orbit.html", "index.html"]) writeFileSync(
  target,
  html.replace('<html lang="en">', '<html lang="en"><meta charset="utf-8">'),
);
