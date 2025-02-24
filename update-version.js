const fs = require("fs");

function updateVersion() {
  fs.readFile("version.json", (err, content) => {
    if (err) throw err;
    const version = JSON.parse(content);
    version.revision += 1; // Increment the revision number
    fs.writeFile("version.json", JSON.stringify(version), (err) => {
      if (err) throw err;
      console.log(`Updated version to ${version.major}.${version.minor}.${version.revision}`);
    });
  });
}

updateVersion();
