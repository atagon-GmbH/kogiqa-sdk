# kogiQA JavaScript SDK

[![npm version](https://img.shields.io/npm/v/kogi.svg)](https://www.npmjs.com/package/kogi)
[![npm downloads](https://img.shields.io/npm/dt/kogi.svg)](https://www.npmjs.com/package/kogi)
[![license](https://img.shields.io/npm/l/kogi.svg)](https://www.npmjs.com/package/kogi)

### [kogiQA docs](https://kogiqa.com/docs/sdks/javascript/api-reference)

Requires [Node.js 20](https://nodejs.org/) or newer.

## Installation

```bash
npm install kogi
```

The package is published as [`kogi` on npm](https://www.npmjs.com/package/kogi).

## Launch the desktop client

```bash
npx kogi
```

Downloads the kogiQA desktop client if needed and opens it.

## Authentication

To use kogi you need an API access token from your account. You can find or generate one in the **API Keys**
settings of the kogi desktop client.

## Quick start

```javascript
import {Browser} from "kogi";

(async () => {
    const browser = await Browser.start("! YOUR_ACCESS_TOKEN !", "chrome", "My Test Session");

    await browser.navigate("https://example.com");
    await browser.click("Login");
    await browser.type("Username", "john_doe");
    await browser.type("Password", "secret123");
    await browser.click("Submit");

    await browser.hasText("Welcome");

    await browser.close();
})();
```

## Supported browsers

| Browser | Supported |
|---------|-----------|
| Local   | ✅         |
| Chrome  | ✅         |
| Edge    | ✅         |
| Firefox | ✅         |
| Safari  | ✅         |

> The default browser is `chrome`.

## API reference

### `Browser.start(accessToken, browserType?, sessionName?, sessionId?, backendURL?)`

Starts a new browser session.

```js
const browser = await Browser.start("your_token", "firefox", "Test Login Flow");
```

#### Parameters

- `accessToken`: your API access token.
- `browserType`: one of `'chrome' | 'firefox' | 'edge' | 'safari' | 'local'`. Defaults to `"chrome"`.
- `sessionName`: optional name for the session.
- `sessionId`: optional custom session ID.
- `backendURL`: optional custom backend URL.

### `navigate(url)`

Navigates to a URL.

```js
await browser.navigate("https://www.atagon.com");
```

> **Local development tip:** if you navigate to a server on your local machine during a cloud session, we
> automatically open a tunnel for the port in the URL. If you need more ports, for example for a backend
> API, use `exposePorts()` to make them accessible.

### `click(label, position?)`

Clicks an element by your description.

```js
await browser.click("Save", "top-left");
```

#### Positions

Several formats are supported, including:

- `"top left"`, `"center"`, `"bottom right"`
- `"oben links"`, `"unten mitte"` (German)
- `"arriba izquierda"`, `"abajo centro"` (Spanish)
- `"haut gauche"`, `"bas centre"` (French)

### `type(label, text, position?)`

Types text into an input field by your description.

```js
await browser.type("Name", "Max McMan", "topLeft");
```

See the full API reference in the [documentation](https://kogiqa.com/sdks/javascript/api-reference).

---

Made by [atagon GmbH](https://www.atagon.com) © 2026
