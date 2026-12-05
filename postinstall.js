#!/usr/bin/env node

"use strict";

const { execSync } = require("child_process");
const fs = require("fs");
const path = require("path");
const {
  parse,
  modify,
  applyEdits,
  printParseErrorCode,
} = require("jsonc-parser");

const EXTENSIONS = [
  "msjsdiag.vscode-react-native",
  "streetsidesoftware.code-spell-checker",
  "naumovs.color-highlight",
  "dbaeumer.vscode-eslint",
  "eamodio.gitlens",
  "wix.vscode-import-cost",
  "Tyriar.lorem-ipsum",
  "DavidAnson.vscode-markdownlint",
  "IBM.output-colorizer",
  "christian-kohler.path-intellisense",
  "nwallace.peep",
  "esbenp.prettier-vscode",
  "EQuimper.react-native-react-redux",
  "wayou.vscode-todo-highlight",
  "vscode-icons-team.vscode-icons",
];

// Arrays whose entries are combined with the user's instead of left alone.
const UNION_ARRAYS = new Set(["recommendations"]);

const SOURCE_DIR = path.join(__dirname, ".vscode");
const TARGET_DIR = path.join(process.cwd(), ".vscode");
const FALLBACK_SUFFIX = ".react-native-vscode-settings.json";

const skipExtensions = process.argv.slice(2).includes("--skip-extensions");

let failed = false;

// ---------------------------------------------------------------------------
// Extensions
// ---------------------------------------------------------------------------

function hasCodeCli() {
  try {
    execSync("code --version", { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
}

function installExtensions() {
  if (skipExtensions) {
    console.log("Skipping extension install (--skip-extensions).");
    return;
  }

  if (!hasCodeCli()) {
    failed = true;
    console.warn(
      [
        "Could not find the `code` command, so no extensions were installed.",
        "Add it to your PATH: open VS Code, run the Command Palette",
        "(Ctrl+Shift+P / Cmd+Shift+P), choose",
        '"Shell Command: Install \'code\' command in PATH", then restart your terminal.',
        "Settings will still be copied.",
      ].join("\n")
    );
    return;
  }

  console.log(`Installing ${EXTENSIONS.length} VS Code extensions...`);

  const failures = [];
  for (const id of EXTENSIONS) {
    try {
      execSync(`code --install-extension ${id}`, { stdio: "inherit" });
    } catch {
      failures.push(id);
    }
  }

  if (failures.length > 0) {
    failed = true;
    console.warn(
      `\n${failures.length} extension(s) failed to install:\n` +
        failures.map((id) => `  - ${id}`).join("\n")
    );
  } else {
    console.log("All extensions installed.");
  }
}

// ---------------------------------------------------------------------------
// Settings
// ---------------------------------------------------------------------------

const isPlainObject = (value) =>
  value !== null && typeof value === "object" && !Array.isArray(value);

const hasOwn = (object, key) =>
  Object.prototype.hasOwnProperty.call(object, key);

function parseJsonc(text) {
  const errors = [];
  const value = parse(text, errors, { allowTrailingComma: true });
  return { value, errors };
}

// Match the indentation and line endings already used in the user's file.
function detectFormatting(text) {
  const match = text.match(/^([ \t]+)\S/m);
  const indent = match ? match[1] : "  ";
  const usesTabs = indent.includes("\t");
  return {
    insertSpaces: !usesTabs,
    tabSize: usesTabs ? 1 : indent.length,
    eol: text.includes("\r\n") ? "\r\n" : "\n",
  };
}

// Add keys from `source` that are missing in `target`. Values the user already
// has are never changed. Returns the edited text.
function addMissing(text, source, target, keyPath, formattingOptions, added) {
  for (const [key, sourceValue] of Object.entries(source)) {
    const childPath = [...keyPath, key];
    const label = childPath.join(" > ");

    if (!hasOwn(target, key)) {
      text = applyEdits(
        text,
        modify(text, childPath, sourceValue, { formattingOptions })
      );
      added.push(label);
      continue;
    }

    const targetValue = target[key];

    if (isPlainObject(sourceValue) && isPlainObject(targetValue)) {
      text = addMissing(
        text,
        sourceValue,
        targetValue,
        childPath,
        formattingOptions,
        added
      );
    } else if (
      UNION_ARRAYS.has(childPath.join(".")) &&
      Array.isArray(sourceValue) &&
      Array.isArray(targetValue)
    ) {
      const existing = new Set(targetValue.map((v) => JSON.stringify(v)));
      for (const item of sourceValue) {
        if (existing.has(JSON.stringify(item))) continue;
        text = applyEdits(
          text,
          modify(text, [...childPath, -1], item, { formattingOptions })
        );
        added.push(`${label} > ${JSON.stringify(item)}`);
      }
    }
  }
  return text;
}

function mergeFile(sourceFile, targetFile) {
  const name = path.relative(process.cwd(), targetFile);
  const sourceText = fs.readFileSync(sourceFile, "utf8");

  const targetText = fs.existsSync(targetFile)
    ? fs.readFileSync(targetFile, "utf8")
    : "";

  if (targetText.trim() === "") {
    fs.writeFileSync(targetFile, sourceText, "utf8");
    console.log(`  created   ${name}`);
    return;
  }

  const source = parseJsonc(sourceText).value;
  const target = parseJsonc(targetText);

  if (target.errors.length > 0 || !isPlainObject(target.value)) {
    failed = true;
    const fallback = targetFile.replace(/\.json$/, "") + FALLBACK_SUFFIX;
    fs.writeFileSync(fallback, sourceText, "utf8");
    const reason = target.errors.length
      ? printParseErrorCode(target.errors[0].error)
      : "not a JSON object";
    console.warn(
      `  skipped   ${name} (could not parse it: ${reason}). ` +
        `Left it untouched; our version is in ${path.relative(
          process.cwd(),
          fallback
        )}`
    );
    return;
  }

  const added = [];
  const merged = addMissing(
    targetText,
    source,
    target.value,
    [],
    detectFormatting(targetText),
    added
  );

  if (added.length === 0) {
    console.log(`  unchanged ${name} (already has every setting)`);
    return;
  }

  fs.writeFileSync(targetFile, merged, "utf8");
  console.log(`  merged    ${name} (added ${added.length}, kept your values):`);
  added.forEach((label) => console.log(`              + ${label}`));
}

function copySettings() {
  console.log("\nCopying VS Code settings...");

  if (fs.existsSync(TARGET_DIR) && !fs.statSync(TARGET_DIR).isDirectory()) {
    failed = true;
    console.warn(`  skipped   ${TARGET_DIR} exists but is not a folder.`);
    return;
  }
  fs.mkdirSync(TARGET_DIR, { recursive: true });

  const files = fs
    .readdirSync(SOURCE_DIR)
    .filter((file) => file.endsWith(".json"));

  for (const file of files) {
    try {
      mergeFile(path.join(SOURCE_DIR, file), path.join(TARGET_DIR, file));
    } catch (error) {
      failed = true;
      console.warn(`  failed    .vscode/${file}: ${error.message}`);
    }
  }
}

installExtensions();
copySettings();

console.log(failed ? "\nDone, with warnings (see above)." : "\nDone.");
process.exitCode = failed ? 1 : 0;
