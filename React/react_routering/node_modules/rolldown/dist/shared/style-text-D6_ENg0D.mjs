import { styleText as styleText$1 } from "node:util";
// src/utils/style-text.ts
/**
* Cross-platform styleText utility that works in both Node.js and browser environments
* In Node.js, it uses the native `styleText` from `node:util`
* In browser, it provides empty styling functions for compatibility
*/
function styleText(...args) {
	{
		const [format, text, options] = args;
		if (Array.isArray(format)) return format.reduceRight((styled, item) => styleText$1(item, styled, options), text);
		return styleText$1(format, text, options);
	}
}
export { styleText as t };
