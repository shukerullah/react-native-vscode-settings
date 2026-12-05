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

// Installed and recommended for every project.
const CORE_EXTENSIONS = [
  "dbaeumer.vscode-eslint", // ESLint
  "esbenp.prettier-vscode", // Prettier
  "usernamehw.errorlens", // Error Lens
  "yoavbls.pretty-ts-errors", // Pretty TypeScript Errors
];

// Plus one for the kind of project, detected from package.json.
const PROJECT_EXTENSIONS = {
  expo: "expo.vscode-expo-tools", // Expo Tools
  "react-native": "msjsdiag.vscode-react-native", // React Native Tools
};

const PROJECT_LABELS = {
  expo: "Expo",
  "react-native": "React Native (without Expo)",
  unknown: "no expo or react-native dependency found",
};

// Editor commands tried in order when --editor is not given.
const EDITOR_COMMANDS = ["code", "code-insiders", "cursor", "codium"];

// Arrays whose entries are combined with the user's instead of left alone.
const UNION_ARRAYS = new Set(["recommendations"]);

const SETTINGS_TEMPLATE = path.join(__dirname, ".vscode", "settings.json");
const FALLBACK_SUFFIX = ".react-native-vscode-settings.json";

const HELP = `Usage: npx react-native-vscode-settings [options]

Run it from the root folder of a React Native or Expo project. It adds
.vscode/settings.json and .vscode/extensions.json, keeping anything you
already have, and installs the recommended extensions.

Options:
  --skip-extensions   Only write the .vscode files; install nothing.
  --editor <command>  Editor command to install extensions with, such as
                      cursor or codium. Default: the first one found of
                      ${EDITOR_COMMANDS.join(", ")}.
  -h, --help          Show this help.`;

class UnreadableJsonError extends Error {}

// ---------------------------------------------------------------------------
// Arguments
// ---------------------------------------------------------------------------

function parseArgs(argv) {
  const options = { skipExtensions: false, editor: null, help: false };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--skip-extensions") {
      options.skipExtensions = true;
    } else if (arg === "--help" || arg === "-h") {
      options.help = true;
    } else if (arg === "--editor") {
      options.editor = argv[++i] ?? "";
    } else if (arg.startsWith("--editor=")) {
      options.editor = arg.slice("--editor=".length);
    } else {
      throw new Error(`Unknown option: ${arg}`);
    }
  }

  // The name goes into a shell command, so allow plain command names only.
  if (options.editor !== null && !/^[\w.-]+$/.test(options.editor)) {
    throw new Error(
      "--editor needs the name of an editor command, such as cursor or codium."
    );
  }

  return options;
}

// ---------------------------------------------------------------------------
// Project
// ---------------------------------------------------------------------------

const isPlainObject = (value) =>
  value !== null && typeof value === "object" && !Array.isArray(value);

const hasOwn = (object, key) =>
  Object.prototype.hasOwnProperty.call(object, key);

// "expo", "react-native", "unknown", or null when there is no package.json.
function detectProject(dir) {
  const file = path.join(dir, "package.json");
  if (!fs.existsSync(file)) return null;

  let pkg;
  try {
    pkg = JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    return "unknown";
  }

  const deps = { ...pkg.dependencies, ...pkg.devDependencies };
  if (hasOwn(deps, "expo")) return "expo";
  if (hasOwn(deps, "react-native")) return "react-native";
  return "unknown";
}

function extensionsFor(project) {
  return [...CORE_EXTENSIONS, PROJECT_EXTENSIONS[project]].filter(Boolean);
}

// ---------------------------------------------------------------------------
// Merging
// ---------------------------------------------------------------------------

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

// Merge `sourceText` into `targetText` without changing anything the target
// already has. Throws UnreadableJsonError when the target cannot be parsed.
function mergeJsonc(targetText, sourceText) {
  const source = parseJsonc(sourceText);
  if (source.errors.length > 0 || !isPlainObject(source.value)) {
    throw new Error("The bundled settings are not valid JSON.");
  }

  const target = parseJsonc(targetText);
  if (target.errors.length > 0) {
    throw new UnreadableJsonError(
      `could not parse it: ${printParseErrorCode(target.errors[0].error)}`
    );
  }
  if (!isPlainObject(target.value)) {
    throw new UnreadableJsonError("it is not a JSON object");
  }

  const added = [];
  const text = addMissing(
    targetText,
    source.value,
    target.value,
    [],
    detectFormatting(targetText),
    added
  );
  return { text, added };
}

// ---------------------------------------------------------------------------
// Writing .vscode
// ---------------------------------------------------------------------------

// Returns false when the file was left alone because it could not be read.
function writeConfig(targetFile, sourceText, cwd) {
  const name = path.relative(cwd, targetFile);
  const targetText = fs.existsSync(targetFile)
    ? fs.readFileSync(targetFile, "utf8")
    : "";

  if (targetText.trim() === "") {
    fs.writeFileSync(targetFile, sourceText, "utf8");
    console.log(`  created   ${name}`);
    return true;
  }

  let result;
  try {
    result = mergeJsonc(targetText, sourceText);
  } catch (error) {
    if (!(error instanceof UnreadableJsonError)) throw error;
    const fallback = targetFile.replace(/\.json$/, "") + FALLBACK_SUFFIX;
    fs.writeFileSync(fallback, sourceText, "utf8");
    console.warn(
      `  skipped   ${name} (${error.message}). Left it untouched; ` +
        `our version is in ${path.relative(cwd, fallback)}`
    );
    return false;
  }

  if (result.added.length === 0) {
    console.log(`  unchanged ${name} (already has every setting)`);
    return true;
  }

  fs.writeFileSync(targetFile, result.text, "utf8");
  console.log(
    `  merged    ${name} (added ${result.added.length}, kept your values):`
  );
  result.added.forEach((label) => console.log(`              + ${label}`));
  return true;
}

function writeConfigs(cwd, extensions) {
  console.log("\nWriting .vscode settings...");

  const dir = path.join(cwd, ".vscode");
  if (fs.existsSync(dir) && !fs.statSync(dir).isDirectory()) {
    console.warn("  skipped   .vscode exists but is not a folder.");
    return false;
  }
  fs.mkdirSync(dir, { recursive: true });

  const files = [
    ["settings.json", fs.readFileSync(SETTINGS_TEMPLATE, "utf8")],
    [
      "extensions.json",
      `${JSON.stringify({ recommendations: extensions }, null, 2)}\n`,
    ],
  ];

  let ok = true;
  for (const [file, sourceText] of files) {
    try {
      ok = writeConfig(path.join(dir, file), sourceText, cwd) && ok;
    } catch (error) {
      ok = false;
      console.warn(`  failed    ${path.join(".vscode", file)}: ${error.message}`);
    }
  }
  return ok;
}

// ---------------------------------------------------------------------------
// Extensions
// ---------------------------------------------------------------------------

function commandExists(command) {
  try {
    execSync(`${command} --version`, { stdio: "ignore", timeout: 60000 });
    return true;
  } catch {
    return false;
  }
}

function findEditorCli(preferred, exists = commandExists) {
  if (preferred) return exists(preferred) ? preferred : null;
  return EDITOR_COMMANDS.find((command) => exists(command)) || null;
}

// Returns false when something went wrong. That is only a warning: the
// .vscode files are the main result, and the editor offers to install
// recommended extensions when the project is opened.
function installExtensions(extensions, options) {
  if (options.skipExtensions) {
    console.log("\nSkipping extension install (--skip-extensions).");
    return true;
  }

  const cli = findEditorCli(options.editor);
  if (!cli) {
    const reason = options.editor
      ? `Could not run \`${options.editor}\`. Check that the command is on your PATH.`
      : `No editor command found (tried ${EDITOR_COMMANDS.join(", ")}).\n` +
        "To add VS Code's command, open the Command Palette and run\n" +
        "\"Shell Command: Install 'code' command in PATH\", then restart your\n" +
        "terminal. For another editor, pass --editor <command>.";
    console.warn(
      `\n${reason}\nNo extensions were installed; your editor will offer to ` +
        "install the recommended ones when you open the project."
    );
    return false;
  }

  console.log(`\nInstalling ${extensions.length} extensions with \`${cli}\`...`);

  const failures = [];
  for (const id of extensions) {
    try {
      execSync(`${cli} --install-extension ${id}`, { stdio: "inherit" });
    } catch {
      failures.push(id);
    }
  }

  if (failures.length > 0) {
    console.warn(
      `\n${failures.length} extension(s) failed to install:\n` +
        failures.map((id) => `  - ${id}`).join("\n")
    );
    return false;
  }
  return true;
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

function main(argv, cwd) {
  let options;
  try {
    options = parseArgs(argv);
  } catch (error) {
    console.error(`${error.message}\n\n${HELP}`);
    return 1;
  }

  if (options.help) {
    console.log(HELP);
    return 0;
  }

  const project = detectProject(cwd);
  if (project === null) {
    console.error(
      "No package.json in this folder. Run this from the root folder of " +
        "your React Native project."
    );
    return 1;
  }

  console.log(`Project: ${PROJECT_LABELS[project]}`);
  if (project === "unknown") console.log("Adding the core setup only.");

  const extensions = extensionsFor(project);
  const configOk = writeConfigs(cwd, extensions);
  const installOk = installExtensions(extensions, options);

  console.log(
    configOk && installOk ? "\nDone." : "\nDone, with warnings (see above)."
  );
  return configOk ? 0 : 1;
}

if (require.main === module) {
  process.exitCode = main(process.argv.slice(2), process.cwd());
}

module.exports = {
  CORE_EXTENSIONS,
  PROJECT_EXTENSIONS,
  EDITOR_COMMANDS,
  parseArgs,
  detectProject,
  extensionsFor,
  mergeJsonc,
  findEditorCli,
  main,
};
