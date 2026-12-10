# Editor Setup

> **In this page:**
> - Learn about the most popular code editors for React and TypeScript.
> - Discover how to find and fix bugs early using code linters.
> - Learn how to format your code automatically when you save files.

A good code editor makes your code easier to read. It helps you write code faster and catches bugs as you type. If you are new to setting up an editor, or want to improve your current one, follow these recommendations.

## Your Editor

[VS Code](https://code.visualstudio.com/) is one of the most popular code editors today. It has a huge store of extensions and connects easily with tools like GitHub. You can add most features listed on this page to VS Code as extensions.

Other popular editors in the React community include:

* [WebStorm](https://www.jetbrains.com/webstorm/): An editor built specifically for JavaScript and TypeScript.
* [Sublime Text](https://www.sublimetext.com/): A fast editor with built-in JSX, TypeScript, and autocomplete support.
* [Vim](https://www.vim.org/): A highly customizable keyboard-driven editor found on most UNIX and macOS systems.

## Recommended Editor Features

Some editors include these features by default. Others require you to install plugins or extensions. Check your editor's documentation to see what support is available.

### Linting

A code linter scans your code as you write. It finds mistakes early and helps you fix them. [ESLint](https://eslint.org/) is a popular linter for JavaScript and TypeScript.

* [Install ESLint with the recommended configuration for React](https://www.npmjs.com/package/eslint-config-react-app) (make sure you have [Node installed](https://nodejs.org/en/download/current/)).
* [Install the official ESLint extension for VS Code](https://marketplace.visualstudio.com/items?itemName=dbaeumer.vscode-eslint).

> **Note:** Make sure you enable all rules from [`eslint-plugin-react-hooks`](https://www.npmjs.com/package/eslint-plugin-react-hooks). These rules catch severe bugs early. The recommended [`eslint-config-react-app`](https://www.npmjs.com/package/eslint-config-react-app) preset includes them automatically.

### Formatting

When you share code with others, you want to avoid arguments about [tabs versus spaces](https://www.google.com/search?q=tabs+vs+spaces). [Prettier](https://prettier.io/) solves this by reformatting your code to match a consistent set of rules. Prettier turns all tabs into spaces and fixes your indentation and quotes automatically.

The best setup runs Prettier every time you save your file.

To install the [Prettier extension in VS Code](https://marketplace.visualstudio.com/items?itemName=esbenp.prettier-vscode):

1. Open VS Code.
2. Open Quick Open by pressing `Ctrl+P` (or `Cmd+P` on Mac).
3. Paste `ext install esbenp.prettier-vscode`.
4. Press Enter.

#### Formatting on Save

You can configure VS Code to format your code automatically every time you save:

1. Press `Ctrl+Shift+P` (or `Cmd+Shift+P` on Mac) in VS Code.
2. Type "settings".
3. Press Enter.
4. Type "format on save" in the search bar.
5. Make sure the "Format On Save" option is checked.

> **Note:** ESLint and Prettier can sometimes conflict if both try to handle formatting rules. We recommend using [`eslint-config-prettier`](https://github.com/prettier/eslint-config-prettier) to turn off all formatting rules in ESLint. This ensures ESLint is used *only* to catch logical errors, while Prettier handles code style. For continuous integration, use [`prettier --check`](https://prettier.io/docs/en/cli.html#--check) to verify formatting before merging pull requests.
