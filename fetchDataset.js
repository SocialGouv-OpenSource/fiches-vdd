const ora = require("ora");
const fetch = require("node-fetch");
const unzip = require("unzipper");

const fetchDataset = async (name, url, entryCallback) => {
  const downloadSpinner = ora(
    `Downloading "${name}" fiches from ${url}`
  ).start();

  const response = await fetch(url);
  if (!response.ok) {
    downloadSpinner.fail(`Download of "${name}" files failed`);
    throw new Error(
      `Dataset "${name}" download failed: HTTP ${response.status} ${response.statusText} from ${url}`
    );
  }
  const dataStream = response.body;

  let count = 0;

  // A non-zip body (e.g. an HTML maintenance page served with HTTP 200) makes
  // unzipper emit an error; promise() rejects with it.
  return dataStream
    .pipe(unzip.Parse())
    .on("entry", function (entry) {
      if (entry.path.match(/^[FRN]\d+\.xml/)) {
        entryCallback(entry, downloadSpinner);
        count += 1;
      } else {
        entry.autodrain();
      }
    })
    .on("finish", () => {
      downloadSpinner.succeed(`Download of ${count} files "${name}" succeeded`);
    })
    .on("error", () => {
      downloadSpinner.fail(
        `Download of "${name}" files failed (not a valid zip archive)`
      );
    })
    .promise();
};

module.exports = fetchDataset;
