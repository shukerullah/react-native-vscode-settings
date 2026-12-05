# React Native VSCode Settings

One command to set up [Visual Studio Code](https://code.visualstudio.com/) for a React Native or Expo project. It works with Cursor and VSCodium too.

It installs a small set of extensions that matter for React Native work, and adds shared workspace settings so the whole team formats and lints code the same way.

## Usage

Run it from the root folder of your project:

```shell
npx react-native-vscode-settings@latest
```

`@latest` makes sure npx doesn't reuse an older cached copy.

It does three things:

1. **Detects the project type** from `package.json`: Expo, or React Native without Expo.
2. **Writes `.vscode/settings.json` and `.vscode/extensions.json`.** A missing file is created. An existing file only gets the settings it doesn't have yet: **your values and comments are kept**, and running it again changes nothing. If an existing file can't be parsed, it is left untouched and our version is written next to it (for example `settings.react-native-vscode-settings.json`).
3. **Installs the extensions** with your editor's command-line tool. If that fails or no editor command is found, the settings are still written, and your editor will offer to install the recommended extensions when you open the project.

## Extensions

| Extension | Installed for | Why |
| --- | --- | --- |
| [ESLint](https://marketplace.visualstudio.com/items?itemName=dbaeumer.vscode-eslint) | Every project | The React Native and Expo templates ship an ESLint config |
| [Prettier](https://marketplace.visualstudio.com/items?itemName=esbenp.prettier-vscode) | Every project | Formats code with the project's Prettier config |
| [Error Lens](https://marketplace.visualstudio.com/items?itemName=usernamehw.errorlens) | Every project | Shows ESLint and TypeScript errors next to the code |
| [Pretty TypeScript Errors](https://marketplace.visualstudio.com/items?itemName=yoavbls.pretty-ts-errors) | Every project | Makes TypeScript errors readable; TypeScript is the default in both templates |
| [Expo Tools](https://marketplace.visualstudio.com/items?itemName=expo.vscode-expo-tools) | Expo projects | Expo's own extension: completion for `app.json` and `eas.json`, debugging |
| [React Native Tools](https://marketplace.visualstudio.com/items?itemName=msjsdiag.vscode-react-native) | React Native without Expo | Microsoft's extension: run, debug and inspect React Native apps |

All six are actively maintained and available on both the VS Code Marketplace and Open VSX, which Cursor and VSCodium use.

> **Note:** the VS Code Marketplace still serves React Native Tools 1.13.0 (March 2024). Newer versions are published as `.vsix` files on its [GitHub releases page](https://github.com/microsoft/vscode-react-native/releases).

## Settings

[`.vscode/settings.json`](.vscode/settings.json) contains only settings that affect the team's code or React Native performance:

- **Prettier formats on save.** It is set as the default formatter and also for JavaScript, TypeScript, JSX/TSX and JSON individually, so a formatter someone picked for one language in their own settings doesn't override it.
- **ESLint fixes on save** (`source.fixAll.eslint`).
- **Two-space indentation**, as in the React Native and Expo templates.
- **Linked editing**: renaming a JSX opening tag renames its closing tag too.
- **The editor doesn't watch CocoaPods and native build output** (`ios/Pods`, `ios/build`, `android/build`, `android/.gradle`, `.expo` and similar). Thousands of generated files change during every native build.

## Options

| Option | What it does |
| --- | --- |
| `--skip-extensions` | Only write the `.vscode` files; install nothing |
| `--editor <command>` | Install extensions with this editor command, such as `cursor` or `codium` |
| `-h`, `--help` | Show the help |

Without `--editor`, it uses the first command it finds of `code`, `code-insiders`, `cursor` and `codium`. Any other VS Code-based editor works with `--editor`, as long as its command supports `--install-extension`.

If `code` isn't found, open VS Code, run **Shell Command: Install 'code' command in PATH** from the Command Palette (**Ctrl** + **Shift** + **P**, or **⇧** + **⌘** + **P** on a Mac), and restart your terminal. On Windows, the VS Code installer adds `code` to the PATH by default.

## Upgrading from 1.x

Version 2.0 installs 5 extensions instead of up to 22, and writes fewer settings. It never uninstalls or deletes anything, so you may want to clean up by hand:

- **Extensions that 1.x installed and 2.0 no longer does:** Auto Close Tag, Auto Complete Tag, Auto Rename Tag, Babel JavaScript, Code Spell Checker, Color Highlight, Document This, Git Blame, GitLens, Import Cost, Indenticator, Lorem ipsum, markdownlint, Output Colorizer, Path Intellisense, Peep, React-Native/React/Redux snippets, TODO Highlight and vscode-icons. Keep the ones you use; uninstall the rest from the Extensions view.
- **Settings that 1.x wrote and 2.0 no longer does:** `workbench.iconTheme`, `editor.renderWhitespace`, `editor.bracketPairColorization.enabled`, `editor.guides.bracketPairs`, and the `files.exclude` block used by Peep. Delete them from `.vscode/settings.json` if you don't want them.

## Contributions

Contribute to this project by opening a pull request, providing suggestions, giving feedback, reporting issues, making a donation or any type of contribution will be very much appreciated.

To work on it: `npm install`, then `npm test`. Try changes with `node cli.js --skip-extensions` in a test project.

### Follow me on Twitter: [@shukerullah](https://twitter.com/shukerullah)

### Support this Project

Your support helps keep this project going!

- **PayPal**: If you'd like to make a donation via PayPal: <a href="https://www.paypal.com/donate/?hosted_button_id=EB34RUGMCEGVA" target="_blank">
  <img src="https://www.paypalobjects.com/en_US/i/btn/btn_donate_LG.gif" alt="Donate on PayPal" style="height: 15px !important">
  </a>

- **Buy Me a Coffee**: Alternatively, you can also support this project by buying me a coffee!

  <a href="https://www.buymeacoffee.com/shukerullah" target="_blank">
    <img src="https://www.buymeacoffee.com/assets/img/custom_images/orange_img.png" alt="Buy Me A Coffee" style="height: 41px !important;width: 174px !important;box-shadow: 0px 3px 2px 0px rgba(190, 190, 190, 0.5) !important;-webkit-box-shadow: 0px 3px 2px 0px rgba(190, 190, 190, 0.5) !important;">
  </a>
