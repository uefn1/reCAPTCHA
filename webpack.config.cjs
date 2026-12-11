const path = require("path");
module.exports = {
  mode: "production",
  target: "webworker",
  entry: "./src/argon2-worker.js",
  output: {
    path: __dirname,
    filename: "worker-argon2.bundle.js",
    clean: false
  },
  module: {
    rules: [{ test: /\.wasm$/, type: "javascript/auto", use: "wasm-loader" }]
  },
  performance: { hints: "warning" },
  optimization: { minimize: true }
};