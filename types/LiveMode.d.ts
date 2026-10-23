declare function stopLiveMode(child: any): void;
export declare function startLiveMode(port: any): Promise<import("child_process").ChildProcessByStdio<null, null, null>>;
export { stopLiveMode };
export default startLiveMode;
