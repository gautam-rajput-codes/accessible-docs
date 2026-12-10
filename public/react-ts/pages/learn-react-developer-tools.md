# React Developer Tools

> **In this page:**
> * How to install and use React Developer Tools in your browser
> * How to connect React DevTools to Safari and other browsers
> * How to inspect React Native mobile apps

> **Note:** Use React Developer Tools to inspect React components, edit props and state, and find performance issues.

## Browser extension

The easiest way to debug websites built with React is to install the React Developer Tools browser extension. It is available for these popular browsers:

* [Install for **Chrome**](https://chrome.google.com/webstore/detail/react-developer-tools/fmkadmapgofadopljbjfkapdkoienihi?hl=en)
* [Install for **Firefox**](https://addons.mozilla.org/en-US/firefox/addon/react-devtools/)
* [Install for **Edge**](https://microsoftedge.microsoft.com/addons/detail/react-developer-tools/gpphkfbcpidddadnkolkpfckpihlkkil)

When you visit a website built with React, you will see the **Components** and **Profiler** panels in your browser's developer tools.

![React Developer Tools extension](/images/docs/react-devtools-extension.png)

### Safari and other browsers

For other browsers like Safari, install the [`react-devtools`](https://www.npmjs.com/package/react-devtools) npm package:

```bash
# Yarn
yarn global add react-devtools

# Npm
npm install -g react-devtools
```

Next, open the developer tools from your terminal:

```bash
react-devtools
```

Then, connect your website by adding this `<script>` tag to the beginning of your website's `<head>`:

```html
<html>
  <head>
    <script src="http://localhost:8097"></script>
```

Reload your website in your browser to view it inside the developer tools.

![React Developer Tools standalone](/images/docs/react-devtools-standalone.png)

## Mobile (React Native)

To inspect apps built with [React Native](https://reactnative.dev/), use [React Native DevTools](https://reactnative.dev/docs/react-native-devtools). This built-in debugger integrates React Developer Tools.

All features work just like the browser extension. You can highlight and select native elements easily.

[Learn more about debugging in React Native.](https://reactnative.dev/docs/debugging)

> **Note:** For versions of React Native earlier than 0.76, use the standalone build of React DevTools by following the Safari and other browsers guide above.
