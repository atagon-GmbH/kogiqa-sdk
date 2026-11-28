# kogiQA javascript SDK

---
[![npm version](https://img.shields.io/npm/v/kogi.svg)](https://www.npmjs.com/package/kogi)
[![npm downloads](https://img.shields.io/npm/dt/kogi.svg)](https://www.npmjs.com/package/kogi)
[![license](https://img.shields.io/npm/l/kogi.svg)](https://www.npmjs.com/package/kogi)

### [👉 kogiQA Docs](https://kogiqa.com/docs/sdks/javascript/api-reference)



## 📦 Installation
```bash
npm install kogi
```

---

## 🖥️ Launch the desktop client

```bash
npx kogi
```

Downloads the kogiQA desktop client (if needed) and opens it.

---

## 🔐 Authentication

To use kogi, you need an API access token from your account.
You can find or generate this token in the 'Access' settings in the kogi Desktop client.

---

## 🚀 Quick Start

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

---

## 🧪 Supported Browsers

| Browser | Supported |
|---------|-----------|
| Local   | ✅         |
| Chrome  | ✅         |
| Firefox | ✅         |
| Safari  | ✅         |

> Default browser is `chrome`.

---

## 📚 API Reference

### `Browser.start(accessToken, browserType?, sessionName?, sessionId?, backendURL?)`

Starts a new browser session.

```js
const browser = await Browser.start("your_token", "firefox", "Test Login Flow");
```

#### Parameters:

- `accessToken`: Your API access token.
- `browserType`: One of `'chrome' | 'firefox' | 'edge' | 'safari'| 'local'`. Defaults to `"chrome"`.
- `sessionName`: Optional name for the session.
- `sessionId`: Optional custom session ID.
- `backendURL`: Optional custom backend URL.

---

### `navigate(url)`

Navigates to a given URL.

```js
await browser.navigate("https://www.atagon.com");
```

> 💡 **Local Development Tip**: If you navigate to a server running on your local machine while using a cloud session, we
> automatically open a tunnel for the port specified in the URL. If you need additional ports (for example, for a backend
> API), you can use `exposePorts()` to make them accessible.


---

### `click(label, position?)`

Clicks on an element by its your description.

```js
await browser.click("Save", "top-left");
```

#### Positions:

Supports multiple formats including:

- `"top left"`, `"center"`, `"bottom right"`
- `"oben links"`, `"unten mitte"` (German)
- `"arriba izquierda"`, `"abajo centro"` (Spanish)
- `"haut gauche"`, `"bas centre"` (French)

---

### `type(label, text, position?)`

Types text into an input field based on your description.

```js
await browser.type("Name", "Max McMan", "topLeft");
```

Please refer to the documentation for the full API reference. [API Reference](https://kogiqa.com/sdks/javascript/api-reference)

---
Made with ❤️ by [atagon GmbH](https://www.atagon.com) © 2026
