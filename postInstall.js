#!/usr/bin/env node

/*
 * Copyright (c) 2026.  atagon GmbH.  All rights reserved.
 *
 * This file is part of the atagon codebase and may not be copied,
 *  distributed, or modified without explicit written permission from
 * atagon GmbH. https://www.atagon.com
 *
 *
 */

import {ensureBinary} from "./downloadBinary.js";

try {
    await ensureBinary();
} catch (error) {
    // Do not break `npm install` when the download fails. The binary is
    // downloaded automatically again the next time local mode is started.
    console.log("[kogi] Could not download the app during install. It will be retried when local mode starts.");
    console.log(error);
}
