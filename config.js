/*
 * Copyright (c) 2026.  atagon GmbH.  All rights reserved.
 *
 * This file is part of the atagon codebase and may not be copied,
 *  distributed, or modified without explicit written permission from
 * atagon GmbH. https://www.atagon.com
 *
 *
 */

import fs from "fs";
import os from "os";
import path from "path";

export const appVersion = "0.5.1240";
export const baseURL = "https://github.com/atagon-GmbH/kogiqa-sdk/releases/download";

export const baseDirname = path.join(os.homedir(), ".kogiqa-sdk");
export const extractedPath = path.join(baseDirname, "kogiqa-extracted");
export const installedVersionFile = path.join(baseDirname, "installed-version.txt");

if (!fs.existsSync(baseDirname)) {
    fs.mkdirSync(baseDirname, {recursive: true});
}
