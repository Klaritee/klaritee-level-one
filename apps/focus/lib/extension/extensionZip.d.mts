export declare const EXTENSION_FILES: readonly string[];
export declare const DEFAULT_EXTENSION_ORIGIN: string;
export declare function normaliseOrigin(value: string): string;
export declare function buildExtensionZip(options: { extensionDir: string; origin: string }): Promise<Buffer>;
