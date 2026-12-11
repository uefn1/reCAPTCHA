const path = require("path");
module.exports = {
  mode: "production",
  target: "webworker",
  entry: "./src/argon2id-worker.js",
  output: {
    path: __dirname,
    filename: "argon2id-worker.bundle.js",
    clean: false
  },
  module: {
    rules: [{ test: /\.wasm$/, type: "javascript/auto", use: "wasm-loader" }]
  },
  performance: { hints: "warning" },
  optimization: { minimize: true }
};