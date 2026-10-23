#!/usr/bin/env node
export declare function isBinaryUpToDate(): boolean;
declare function downloadBinary(): Promise<void>;
export declare function ensureBinary(): Promise<void>;
export default downloadBinary;
