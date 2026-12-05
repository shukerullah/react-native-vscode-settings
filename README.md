# React Native VSCode Settings

[Visual Studio Code](https://code.visualstudio.com/) is a code editor redefined and optimized for building and debugging modern web and cloud applications. Visual Studio Code is free and available on your favorite platform - Linux, Mac OSX, and Windows.

This package sets up `Visual Studio Code` for `react-native` with one command: it installs essential extensions and adds recommended workspace settings to your project.

## Run react-native-vscode-settings

Run it from the root folder of your React Native project:

```shell
npx react-native-vscode-settings
```

It does two things:

1. **Installs the extensions** listed below with the `code` command.
2. **Adds the `.vscode` settings** (`settings.json` and `extensions.json`) to your project:
   - If a file does not exist yet, it is created.
   - If it exists, only the missing settings are added. **Your existing values and comments are kept**, and running it again changes nothing.
   - If an existing file cannot be parsed, it is left untouched and our version is written next to it as `settings.react-native-vscode-settings.json`, so you can copy what you need.

To only add the settings without installing extensions:

```shell
npx react-native-vscode-settings --skip-extensions
```

> **Note:**
>
> - The `code` command must be in your PATH. See [Launching from the Command Line](#launching-from-the-command-line). If it is missing, the settings are still added and the extensions are skipped.
> - If one extension fails to install, the others still install and the failures are listed at the end.
> - The extension list is in [`postinstall.js`](postinstall.js).

## Essential Extensions

- [React Native Tools](https://marketplace.visualstudio.com/items?itemName=msjsdiag.vscode-react-native)
- [Code Spell Checker](https://marketplace.visualstudio.com/items?itemName=streetsidesoftware.code-spell-checker)
- [Color Highlight](https://marketplace.visualstudio.com/items?itemName=naumovs.color-highlight)
- [ESLint](https://marketplace.visualstudio.com/items?itemName=dbaeumer.vscode-eslint)
- [GitLens — Git supercharged](https://marketplace.visualstudio.com/items?itemName=eamodio.gitlens)
- [Import Cost](https://marketplace.visualstudio.com/items?itemName=wix.vscode-import-cost)
- [Lorem ipsum](https://marketplace.visualstudio.com/items?itemName=Tyriar.lorem-ipsum)
- [markdownlint](https://marketplace.visualstudio.com/items?itemName=DavidAnson.vscode-markdownlint)
- [Output Colorizer](https://marketplace.visualstudio.com/items?itemName=IBM.output-colorizer)
- [Path Intellisense](https://marketplace.visualstudio.com/items?itemName=christian-kohler.path-intellisense)
- [Peep](https://marketplace.visualstudio.com/items?itemName=nwallace.peep)
- [Prettier - Code formatter](https://marketplace.visualstudio.com/items?itemName=esbenp.prettier-vscode)
- [React-Native/React/Redux snippets for es6/es7](https://marketplace.visualstudio.com/items?itemName=EQuimper.react-native-react-redux)
- [TODO Highlight](https://marketplace.visualstudio.com/items?itemName=wayou.vscode-todo-highlight)
- [vscode-icons](https://marketplace.visualstudio.com/items?itemName=vscode-icons-team.vscode-icons)

Earlier versions also installed Auto Close Tag, Auto Complete Tag, Auto Rename Tag, Babel JavaScript, Document This, Git Blame and Indenticator. VS Code now does what they did (or GitLens does), so they were dropped. The settings below turn on the built-in equivalents.

## Settings

These are the settings added to `.vscode/settings.json`. To see or change them by hand:

- On Windows or Linux, click File > Preferences > Settings or press **CTRL** + **,**
- On a Mac, click Code > Settings > Settings or press **⌘** + **,**

```json
{
  // The number of spaces in a tab.
  "editor.tabSize": 2,
  // Specifies workbench icon theme.
  "workbench.iconTheme": "vscode-icons",
  // Format a file on save.
  "editor.formatOnSave": true,
  // Set Prettier default as formatter
  "editor.defaultFormatter": "esbenp.prettier-vscode",
  "[javascript]": {
    "editor.defaultFormatter": "esbenp.prettier-vscode"
  },
  "[javascriptreact]": {
    "editor.defaultFormatter": "esbenp.prettier-vscode"
  },
  "[typescript]": {
    "editor.defaultFormatter": "esbenp.prettier-vscode"
  },
  "[typescriptreact]": {
    "editor.defaultFormatter": "esbenp.prettier-vscode"
  },
  // Rename the matching JSX/HTML tag while you edit one (built-in Auto Rename Tag).
  "editor.linkedEditing": true,
  // Color matching brackets and highlight the active bracket pair guide.
  "editor.bracketPairColorization.enabled": true,
  "editor.guides.bracketPairs": "active",
  // Controls how the editor should render whitespace characters.
  "editor.renderWhitespace": "boundary",
  // Quickly toggle between hiding and showing folders and files. (For Peep)
  // To quickly hide/show files execute the Peep Toggle in Command Palette.
  "files.exclude": {
    ".*": false,
    "ios/": false,
    "*.lo*": false,
    "LICENSE": false,
    "android/": false,
    "__tests__": false,
    "node_modules/": false
  }
}
```

`.vscode/extensions.json` recommends React Native Tools, ESLint and Prettier, so teammates who open the project are prompted to install them.

## Launching from the Command Line

You can also run VS Code from the terminal by typing `code` after adding it to the path:

- Launch VS Code.
- Open the Command Palette (**⇧** + **⌘** + **P**)/(**CTRL** + **SHIFT** + **P**) and type `shell command` to find the Shell Command: Install `code` command in PATH command.
  ![shell-command](https://user-images.githubusercontent.com/963765/34649812-016b6834-f3d8-11e7-9ba9-c262bebf2837.png)
- Restart the terminal for the new `$PATH` value to take effect.

On Windows, the VS Code installer adds `code` to the PATH by default.

Use the command `code /path/to/file/or/directory/you/want/to/open` to open your file or `code .` to open the current directory in `VS Code`.

## Contributions

Contribute to this project by opening a pull request, providing suggestions, giving feedback, reporting issues, making a donation or any type of contribution will be very much appreciated.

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
