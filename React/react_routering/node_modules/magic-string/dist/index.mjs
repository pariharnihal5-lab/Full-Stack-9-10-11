import { encode, encodeRangeMappings } from "@jridgewell/sourcemap-codec";
// src/BitSet.ts
var BitSet = class BitSet {
	constructor(arg) {
		this.bits = arg instanceof BitSet ? arg.bits.slice() : [];
	}
	add(n) {
		this.bits[n >> 5] |= 1 << (n & 31);
	}
	has(n) {
		return !!(this.bits[n >> 5] & 1 << (n & 31));
	}
	forEach(fn) {
		const bits = this.bits;
		for (let w = 0; w < bits.length; w++) {
			let word = bits[w];
			while (word) {
				const lowest = word & -word;
				fn((w << 5) + 31 - Math.clz32(lowest));
				word ^= lowest;
			}
		}
	}
};
// src/Chunk.ts
var Chunk = class Chunk {
	constructor(start, end, content, source = null) {
		this.start = start;
		this.end = end;
		this._source = source;
		if (source !== null) {
			this._original = "";
			this._content = "";
		} else {
			this._original = content;
			this._content = content;
		}
		this.intro = "";
		this.outro = "";
		this.storeName = false;
		this.edited = false;
		this.replacesUntil = -1;
		this.replacedFrom = -1;
		this.previous = null;
		this.next = null;
	}
	get original() {
		return this._source !== null ? this._source.slice(this.start, this.end) : this._original;
	}
	get content() {
		return this.edited || this._source === null ? this._content : this._source.slice(this.start, this.end);
	}
	set content(value) {
		this._content = value;
	}
	/** @internal */
	get contentLength() {
		return this.edited || this._source === null ? this._content.length : this.end - this.start;
	}
	appendLeft(content) {
		this.outro += content;
	}
	appendRight(content) {
		this.intro = this.intro + content;
	}
	clone(sourceOverride) {
		const source = sourceOverride !== void 0 ? sourceOverride : this._source;
		const chunk = source !== null ? new Chunk(this.start, this.end, "", source) : new Chunk(this.start, this.end, this._original);
		chunk.intro = this.intro;
		chunk.outro = this.outro;
		chunk._content = this._content;
		chunk.storeName = this.storeName;
		chunk.edited = this.edited;
		chunk.replacesUntil = this.replacesUntil;
		chunk.replacedFrom = this.replacedFrom;
		return chunk;
	}
	contains(index) {
		return this.start < index && index < this.end;
	}
	eachPrevious(fn) {
		fn(this);
		let chunk = this.previous;
		while (chunk) {
			fn(chunk);
			chunk = chunk.previous;
		}
	}
	edit(content, storeName, contentOnly) {
		this._content = content;
		if (!contentOnly) {
			this.intro = "";
			this.outro = "";
		}
		this.storeName = storeName;
		this.edited = true;
		return this;
	}
	prependLeft(content) {
		this.outro = content + this.outro;
	}
	prependRight(content) {
		this.intro = content + this.intro;
	}
	reset() {
		this.intro = "";
		this.outro = "";
		this.replacesUntil = -1;
		this.replacedFrom = -1;
		if (this.edited) {
			this._content = this._source === null ? this._original : "";
			this.storeName = false;
			this.edited = false;
		}
	}
	split(index) {
		let newChunk;
		if (this._source !== null) newChunk = new Chunk(index, this.end, "", this._source);
		else {
			const sliceIndex = index - this.start;
			const originalBefore = this._original.slice(0, sliceIndex);
			const originalAfter = this._original.slice(sliceIndex);
			this._original = originalBefore;
			newChunk = new Chunk(index, this.end, originalAfter);
			if (!this.edited) this._content = originalBefore;
		}
		newChunk.outro = this.outro;
		this.outro = "";
		this.end = index;
		if (this.edited) {
			newChunk.edit("", false, true);
			newChunk.replacedFrom = this.replacedFrom;
		}
		newChunk.next = this.next;
		if (newChunk.next) newChunk.next.previous = newChunk;
		newChunk.previous = this;
		this.next = newChunk;
		return newChunk;
	}
	toString() {
		const content = this.edited || this._source === null ? this._content : this._source.slice(this.start, this.end);
		if (!this.intro.length && !this.outro.length) return content;
		return this.intro + content + this.outro;
	}
	trimEnd(rx) {
		this.outro = this.outro.replace(rx, "");
		if (this.outro.length) return true;
		const content = this.content;
		const trimmed = content.replace(rx, "");
		if (trimmed.length) {
			if (trimmed !== content) {
				if (this.edited) this.edit(trimmed, this.storeName, true);
				else this.split(this.start + trimmed.length).edit("", void 0, true);
			}
			return true;
		} else {
			this.edit("", void 0, true);
			this.intro = this.intro.replace(rx, "");
			if (this.intro.length) return true;
		}
	}
	trimStart(rx) {
		this.intro = this.intro.replace(rx, "");
		if (this.intro.length) return true;
		const content = this.content;
		const trimmed = content.replace(rx, "");
		if (trimmed.length) {
			if (trimmed !== content) {
				if (this.edited) this.edit(trimmed, this.storeName, true);
				else {
					this.split(this.end - trimmed.length);
					this.edit("", void 0, true);
				}
			}
			return true;
		} else {
			this.edit("", void 0, true);
			this.outro = this.outro.replace(rx, "");
			if (this.outro.length) return true;
		}
	}
};
// src/MagicStringError.ts
/**
* The single error type thrown by MagicString.
*
* Every message is prefixed with `[MagicString]` so its source is obvious at a
* glance, and is kept short and consistent in tone.
*/
var MagicStringError = class extends Error {
	name = "MagicStringError";
	constructor(message, options) {
		super(`[MagicString] ${message}`, options);
	}
};
// src/SourceMap.ts
function getBtoa() {
	/* v8 ignore next -- environment fallback, unreachable when `btoa` is present */
	if (typeof globalThis !== "undefined" && typeof globalThis.btoa === "function") return (str) => globalThis.btoa(unescape(encodeURIComponent(str)));
	const buffer = globalThis["Buffer"];
	if (buffer) return (str) => buffer.from(str, "utf-8").toString("base64");
	return () => {
		throw new MagicStringError("unsupported environment: `btoa` or `Buffer` is required");
	};
	/* v8 ignore stop */
}
const btoa = /* #__PURE__ */ getBtoa();
var SourceMap = class {
	constructor(properties) {
		this.version = 3;
		this.file = properties.file;
		this.sources = properties.sources;
		this.sourcesContent = properties.sourcesContent;
		this.names = properties.names;
		this.mappings = typeof properties.mappings === "string" ? properties.mappings : encode(properties.mappings);
		if (typeof properties.x_google_ignoreList !== "undefined") this.x_google_ignoreList = properties.x_google_ignoreList;
		if (typeof properties.debugId !== "undefined") this.debugId = properties.debugId;
		if (typeof properties.rangeMappings !== "undefined") {
			let shouldOutputRangeMapping = false;
			for (const line of properties.rangeMappings) if (line.length !== 0) {
				shouldOutputRangeMapping = true;
				break;
			}
			if (shouldOutputRangeMapping) this.rangeMappings = encodeRangeMappings(properties.rangeMappings);
		}
	}
	/**
	* Returns the equivalent of `JSON.stringify(map)`
	*/
	toString() {
		return JSON.stringify(this);
	}
	/**
	* Returns a DataURI containing the sourcemap. Useful for doing this sort of thing:
	* `generateMap(options?: SourceMapOptions): SourceMap;`
	*/
	toUrl() {
		return `data:application/json;charset=utf-8;base64,${btoa(this.toString())}`;
	}
};
const HALF_LEAF = 32;
const HALF_NODE = 32;
var BLeaf = class {
	isLeaf = true;
	keys;
	vals;
	next;
	prev;
	constructor(keys, vals) {
		this.keys = keys;
		this.vals = vals;
		this.next = null;
		this.prev = null;
	}
};
var BNode = class {
	isLeaf = false;
	keys;
	children;
	constructor(keys, children) {
		this.keys = keys;
		this.children = children;
	}
};
function searchLeaf(keys, len, index) {
	let lo = 0;
	let hi = len - 1;
	while (lo < hi) {
		const mid = lo + hi + 1 >> 1;
		if (keys[mid] <= index) lo = mid;
		else hi = mid - 1;
	}
	return lo;
}
function insertAt(arr, pos, value) {
	const len = arr.length;
	arr.push(value);
	for (let i = len; i > pos; i--) arr[i] = arr[i - 1];
	arr[pos] = value;
}
/**
* B+Tree indexing contiguous chunks covering `[0, originalLength)` by their
* original `start` offset. Replaces the dual `byStart`/`byEnd` Maps so both
* sequential and random-order edits/slices stay fast (O(1) cached sequential,
* O(log_64 K) worst-case) without maintaining two large hash tables.
*/
var ChunkIndex = class ChunkIndex {
	/** @internal */
	root;
	lastLeaf;
	lastIdx;
	originalLength;
	size;
	constructor(initialChunk) {
		const leaf = new BLeaf([initialChunk.start], [initialChunk]);
		this.root = leaf;
		this.lastLeaf = leaf;
		this.lastIdx = 0;
		this.originalLength = initialChunk.end;
		this.size = 1;
	}
	/**
	* Builds a `ChunkIndex` for an existing chunk list covering `[0, originalLength)`.
	* When `inOrder` is true (no `move()` has reordered the list), chunks are already
	* sorted by `start` and appended in O(N) amortized time.
	*/
	static fromChunks(firstChunk, originalLength, inOrder) {
		const index = new ChunkIndex(firstChunk);
		index.originalLength = originalLength;
		let prev = firstChunk;
		let chunk = firstChunk.next;
		if (inOrder) while (chunk) {
			index.insertAfterSplit(prev, chunk);
			prev = chunk;
			chunk = chunk.next;
		}
		else while (chunk) {
			index.insert(chunk);
			chunk = chunk.next;
		}
		return index;
	}
	/**
	* Returns the chunk whose original range contains `index` (`start <= index < end`),
	* or `undefined` when `index` is out of `[0, originalLength)`.
	*/
	findContaining(index) {
		if (index < 0 || index >= this.originalLength) return void 0;
		let leaf = this.lastLeaf;
		const vals = leaf.vals;
		const len = vals.length;
		const idx = this.lastIdx;
		const c = vals[idx];
		if (c.start <= index && index < c.end) return c;
		if (idx + 1 < len) {
			const c1 = vals[idx + 1];
			if (c1.start <= index && index < c1.end) {
				this.lastIdx = idx + 1;
				return c1;
			}
			if (idx + 2 < len) {
				const c2 = vals[idx + 2];
				if (c2.start <= index && index < c2.end) {
					this.lastIdx = idx + 2;
					return c2;
				}
			}
		}
		if (idx > 0) {
			const c0 = vals[idx - 1];
			if (c0.start <= index && index < c0.end) {
				this.lastIdx = idx - 1;
				return c0;
			}
		}
		if (index >= leaf.keys[0] && index < vals[len - 1].end) {
			const pos = searchLeaf(leaf.keys, len, index);
			this.lastIdx = pos;
			return vals[pos];
		}
		const nextLeaf = leaf.next;
		if (nextLeaf !== null && index >= nextLeaf.keys[0] && index < nextLeaf.vals[nextLeaf.vals.length - 1].end) {
			const pos = index < nextLeaf.vals[0].end ? 0 : searchLeaf(nextLeaf.keys, nextLeaf.keys.length, index);
			this.lastLeaf = nextLeaf;
			this.lastIdx = pos;
			return nextLeaf.vals[pos];
		}
		const prevLeaf = leaf.prev;
		if (prevLeaf !== null && index >= prevLeaf.keys[0] && index < prevLeaf.vals[prevLeaf.vals.length - 1].end) {
			const last = prevLeaf.keys.length - 1;
			const pos = index >= prevLeaf.keys[last] ? last : searchLeaf(prevLeaf.keys, prevLeaf.keys.length, index);
			this.lastLeaf = prevLeaf;
			this.lastIdx = pos;
			return prevLeaf.vals[pos];
		}
		let node = this.root;
		while (!node.isLeaf) {
			const keys = node.keys;
			let lo = 0;
			let hi = keys.length;
			while (lo < hi) {
				const mid = lo + hi >> 1;
				if (keys[mid] <= index) lo = mid + 1;
				else hi = mid;
			}
			node = node.children[lo];
		}
		leaf = node;
		const pos = searchLeaf(leaf.keys, leaf.keys.length, index);
		this.lastLeaf = leaf;
		this.lastIdx = pos;
		return leaf.vals[pos];
	}
	getByStart(index) {
		if (this.originalLength === 0) return index === 0 ? this.lastLeaf.vals[0] : void 0;
		const chunk = this.findContaining(index);
		return chunk !== void 0 && chunk.start === index ? chunk : void 0;
	}
	getByEnd(index) {
		if (this.originalLength === 0) return index === 0 ? this.lastLeaf.vals[0] : void 0;
		if (index <= 0 || index > this.originalLength) return void 0;
		const chunk = this.findContaining(index - 1);
		return chunk.end === index ? chunk : void 0;
	}
	/**
	* Inserts `newChunk` immediately after `chunk` following `chunk.split(newChunk.start)`.
	*/
	insertAfterSplit(chunk, newChunk) {
		const leaf = this.lastLeaf;
		const vals = leaf.vals;
		const len = vals.length;
		const idx = this.lastIdx;
		if (vals[idx] === chunk && len < 64) {
			const pos = idx + 1;
			if (pos === len) {
				leaf.keys.push(newChunk.start);
				vals.push(newChunk);
			} else {
				insertAt(leaf.keys, pos, newChunk.start);
				insertAt(vals, pos, newChunk);
			}
			this.size += 1;
			this.lastIdx = pos;
			return;
		}
		this.insert(newChunk);
	}
	insert(chunk) {
		const split = this.insertRec(this.root, chunk.start, chunk);
		if (split !== null) this.root = new BNode([split.sep], [this.root, split.right]);
		this.size += 1;
	}
	insertRec(node, key, val) {
		if (node.isLeaf) {
			const keys = node.keys;
			const vals = node.vals;
			const len = keys.length;
			let lo = 0;
			let hi = len;
			while (lo < hi) {
				const mid = lo + hi >> 1;
				if (keys[mid] < key) lo = mid + 1;
				else hi = mid;
			}
			if (lo === len) {
				keys.push(key);
				vals.push(val);
			} else {
				insertAt(keys, lo, key);
				insertAt(vals, lo, val);
			}
			if (keys.length <= 64) {
				this.lastLeaf = node;
				this.lastIdx = lo;
				return null;
			}
			const right = new BLeaf(keys.slice(HALF_LEAF), vals.slice(HALF_LEAF));
			keys.length = HALF_LEAF;
			vals.length = HALF_LEAF;
			right.next = node.next;
			if (right.next !== null) right.next.prev = right;
			right.prev = node;
			node.next = right;
			if (lo >= HALF_LEAF) {
				this.lastLeaf = right;
				this.lastIdx = lo - HALF_LEAF;
			} else {
				this.lastLeaf = node;
				this.lastIdx = lo;
			}
			return {
				sep: right.keys[0],
				right
			};
		}
		const keys = node.keys;
		let lo = 0;
		let hi = keys.length;
		while (lo < hi) {
			const mid = lo + hi >> 1;
			if (keys[mid] <= key) lo = mid + 1;
			else hi = mid;
		}
		const split = this.insertRec(node.children[lo], key, val);
		if (split === null) return null;
		if (lo === keys.length) {
			keys.push(split.sep);
			node.children.push(split.right);
		} else {
			insertAt(keys, lo, split.sep);
			insertAt(node.children, lo + 1, split.right);
		}
		if (keys.length <= 64) return null;
		const promote = keys[HALF_NODE];
		const right = new BNode(keys.slice(33), node.children.slice(33));
		keys.length = HALF_NODE;
		node.children.length = 33;
		return {
			sep: promote,
			right
		};
	}
};
// src/utils/getLocator.ts
const LINE_TERMINATOR = /\r\n?|[\n\u2028\u2029]/g;
/** The index at which each line of `source` starts. */
function getLineOffsets(source) {
	const lineOffsets = [0];
	if (!source.includes("\r") && !source.includes("\u2028") && !source.includes("\u2029")) {
		let index = source.indexOf("\n");
		while (index !== -1) {
			index += 1;
			lineOffsets.push(index);
			index = source.indexOf("\n", index);
		}
		return lineOffsets;
	}
	LINE_TERMINATOR.lastIndex = 0;
	while (LINE_TERMINATOR.test(source)) lineOffsets.push(LINE_TERMINATOR.lastIndex);
	return lineOffsets;
}
function getLocator(lineOffsets) {
	return function locate(index) {
		let i = 0;
		let j = lineOffsets.length;
		while (i < j) {
			const m = i + j >> 1;
			if (index < lineOffsets[m]) j = m;
			else i = m + 1;
		}
		const line = i - 1;
		return {
			line,
			column: index - lineOffsets[line]
		};
	};
}
// src/utils/getRelativePath.ts
function getRelativePath(from, to) {
	if (/^https?:\/\//i.test(to)) return to;
	const fromParts = from.split(/[/\\]/);
	const toParts = to.split(/[/\\]/);
	fromParts.pop();
	while (toParts.length > 1 && fromParts[0] === toParts[0]) {
		fromParts.shift();
		toParts.shift();
	}
	if (fromParts.length) {
		let i = fromParts.length;
		while (i--) fromParts[i] = "..";
	}
	return fromParts.concat(toParts).join("/");
}
// src/utils/guessIndent.ts
function guessIndent(code) {
	let tabbed = 0;
	let spaced = 0;
	let min = 1e400;
	const terminatorRx = /[\u2028\u2029]|\r(?!\n)/.test(code) ? /[\n\r\u2028\u2029]/g : null;
	let start = 0;
	while (true) {
		const char = code.charCodeAt(start);
		if (char === 9) tabbed++;
		else if (char === 32 && code.charCodeAt(start + 1) === 32) {
			spaced++;
			let end = start + 2;
			while (code.charCodeAt(end) === 32) end++;
			if (end - start < min) min = end - start;
		}
		let next;
		if (terminatorRx) {
			terminatorRx.lastIndex = start;
			next = terminatorRx.exec(code)?.index ?? -1;
		} else next = code.indexOf("\n", start);
		if (next === -1) break;
		start = next + 1;
	}
	if (tabbed === 0 && spaced === 0) return null;
	if (tabbed >= spaced) return "	";
	return " ".repeat(min);
}
// src/utils/isObject.ts
const toString = Object.prototype.toString;
function isObject(thing) {
	return toString.call(thing) === "[object Object]";
}
// src/utils/Mappings.ts
const LF = 10;
const CR = 13;
const WORD_CHAR_TABLE = /* #__PURE__ */ (() => {
	const table = /* @__PURE__ */ new Uint8Array(128);
	for (let c = 48; c <= 57; c++) table[c] = 1;
	for (let c = 65; c <= 90; c++) table[c] = 1;
	for (let c = 97; c <= 122; c++) table[c] = 1;
	table[95] = 1;
	return table;
})();
function locateInto(lineOffsets, index, out) {
	let i = 0;
	let j = lineOffsets.length;
	while (i < j) {
		const m = i + j >> 1;
		if (index < lineOffsets[m]) j = m;
		else i = m + 1;
	}
	const line = i - 1;
	out.line = line;
	out.column = index - lineOffsets[line];
	return out;
}
function lineContentEnd(original, nextLineStart, end) {
	const lineEnd = nextLineStart - (original.charCodeAt(nextLineStart - 1) === LF && original.charCodeAt(nextLineStart - 2) === CR ? 2 : 1);
	return lineEnd < end ? lineEnd : end;
}
var Mappings = class {
	constructor(hires, encoder = null) {
		this.hires = hires;
		this.generatedCodeLine = 0;
		this.generatedCodeColumn = 0;
		this.raw = [];
		this.rawSegments = this.raw[this.generatedCodeLine] = [];
		this.rawRangeMappingsIndices = [];
		this.rawRangeMappings = hires === "experimental-range" ? [this.rawRangeMappingsIndices] : void 0;
		this.encoder = encoder;
		this.lineSegmentCount = 0;
		this.lastUnmappedCount = 0;
		this.afterCR = false;
	}
	/** Whether `code` is the LF of a CRLF whose generated line already ended. */
	completesCRLF(code) {
		return this.afterCR && code === LF;
	}
	emitSegment(genColumn, sourceIndex, sourceLine, sourceColumn, nameIndex) {
		const encoder = this.encoder;
		if (encoder !== null) encoder.writeSegment(genColumn, sourceIndex, sourceLine, sourceColumn, nameIndex);
		else if (sourceIndex === -1) this.rawSegments.push([genColumn]);
		else if (nameIndex >= 0) this.rawSegments.push([
			genColumn,
			sourceIndex,
			sourceLine,
			sourceColumn,
			nameIndex
		]);
		else this.rawSegments.push([
			genColumn,
			sourceIndex,
			sourceLine,
			sourceColumn
		]);
		this.lineSegmentCount += 1;
	}
	nextLine() {
		if (this.encoder === null) {
			this.generatedCodeLine += 1;
			this.raw[this.generatedCodeLine] = this.rawSegments = [];
		} else {
			this.encoder.writeEndLine();
			this.generatedCodeLine += 1;
		}
		this.generatedCodeColumn = 0;
		this.lineSegmentCount = 0;
		this.lastUnmappedCount = 0;
		if (this.rawRangeMappings) this.rawRangeMappings[this.generatedCodeLine] = this.rawRangeMappingsIndices = [];
	}
	/**
	* Emits the mappings for one MagicString: its intro, every chunk (with the
	* chunk's own intro/outro) and its outro. `sourceIndex === -1` means the
	* string has no source of its own, so stop any preceding mapping before
	* advancing through its content.
	*/
	addMagicString(magicString, sourceIndex, nameIndex) {
		const { original } = magicString;
		const lineOffsets = magicString._getLineOffsets();
		const loc = {
			line: 0,
			column: 0
		};
		if (magicString.intro) this.advance(magicString.intro, sourceIndex === -1);
		for (let chunk = magicString._ensureChunks(); chunk; chunk = chunk.next) {
			if (chunk.intro.length) this.advance(chunk.intro, sourceIndex === -1);
			if (sourceIndex === -1) this.advance(chunk.content, true);
			else if (chunk.edited) {
				const name = chunk.storeName ? nameIndex.get(original.slice(chunk.start, chunk.replacesUntil)) : void 0;
				this.addEdit(sourceIndex, chunk.content, locateInto(lineOffsets, chunk.start, loc), name ?? -1);
			} else this.addUneditedChunk(sourceIndex, chunk, original, lineOffsets, locateInto(lineOffsets, chunk.start, loc), magicString.sourcemapLocations);
			if (chunk.outro.length) this.advance(chunk.outro, sourceIndex === -1);
		}
		if (magicString.outro) this.advance(magicString.outro, sourceIndex === -1);
	}
	addEdit(sourceIndex, content, loc, nameIndex) {
		if (!content.length) return;
		let lineStart = this.completesCRLF(content.charCodeAt(0)) ? 1 : 0;
		LINE_TERMINATOR.lastIndex = lineStart;
		while (lineStart < content.length) {
			this.emitSegment(this.generatedCodeColumn, sourceIndex, loc.line, loc.column, nameIndex);
			if (!LINE_TERMINATOR.test(content)) break;
			this.nextLine();
			lineStart = LINE_TERMINATOR.lastIndex;
		}
		this.generatedCodeColumn += content.length - lineStart;
		this.afterCR = content.charCodeAt(content.length - 1) === CR;
	}
	addUneditedChunk(sourceIndex, chunk, original, lineOffsets, loc, sourcemapLocations) {
		const end = chunk.end;
		let i = chunk.start;
		if (i < end && this.completesCRLF(original.charCodeAt(i))) {
			loc.line += 1;
			loc.column = 0;
			i += 1;
		}
		const encoder = this.encoder;
		const lineCount = lineOffsets.length;
		if (!this.hires) {
			const bits = sourcemapLocations ? sourcemapLocations.bits : null;
			const bitsLength = bits ? bits.length : 0;
			while (i < end) {
				const hasNextLine = loc.line + 1 < lineCount;
				const nextLineStart = hasNextLine ? lineOffsets[loc.line + 1] : end;
				const newline = hasNextLine ? lineContentEnd(original, nextLineStart, end) : end;
				if (newline > i) {
					this.emitSegment(this.generatedCodeColumn, sourceIndex, loc.line, loc.column, -1);
					if (bits !== null && bitsLength > 0) {
						const last = Math.min(newline - 1 >> 5, bitsLength - 1);
						for (let w = i + 1 >> 5; w <= last; w++) {
							let word = bits[w];
							if (!word) continue;
							const base = w << 5;
							while (word) {
								const lowest = word & -word;
								const index = base + 31 - Math.clz32(lowest);
								if (index > i && index < newline) {
									const offset = index - i;
									this.emitSegment(this.generatedCodeColumn + offset, sourceIndex, loc.line, loc.column + offset, -1);
								}
								word ^= lowest;
							}
						}
					}
					const len = newline - i;
					loc.column += len;
					this.generatedCodeColumn += len;
				}
				if (newline === end) break;
				loc.line += 1;
				loc.column = 0;
				this.nextLine();
				i = nextLineStart;
			}
		} else if (this.hires === true) while (i < end) {
			const hasNextLine = loc.line + 1 < lineCount;
			const nextLineStart = hasNextLine ? lineOffsets[loc.line + 1] : end;
			const newline = hasNextLine ? lineContentEnd(original, nextLineStart, end) : end;
			if (newline > i) {
				const len = newline - i;
				if (encoder !== null) {
					encoder.writeSegment(this.generatedCodeColumn, sourceIndex, loc.line, loc.column, -1);
					if (len > 1) encoder.writeHiresRun(len - 1);
				} else {
					const rawSegments = this.rawSegments;
					const genCol = this.generatedCodeColumn;
					const srcLine = loc.line;
					const srcCol = loc.column;
					for (let k = 0; k < len; k++) rawSegments.push([
						genCol + k,
						sourceIndex,
						srcLine,
						srcCol + k
					]);
				}
				this.lineSegmentCount += len;
				loc.column += len;
				this.generatedCodeColumn += len;
			}
			if (newline === end) break;
			loc.line += 1;
			loc.column = 0;
			this.nextLine();
			i = nextLineStart;
		}
		else if (this.hires === "boundary") while (i < end) {
			const hasNextLine = loc.line + 1 < lineCount;
			const nextLineStart = hasNextLine ? lineOffsets[loc.line + 1] : end;
			const newline = hasNextLine ? lineContentEnd(original, nextLineStart, end) : end;
			let charInHiresBoundary = false;
			let genCol = this.generatedCodeColumn;
			let srcCol = loc.column;
			const srcLine = loc.line;
			if (encoder !== null) for (let p = i; p < newline; p++) {
				const code = original.charCodeAt(p);
				if (code < 128 && WORD_CHAR_TABLE[code] === 1) {
					if (!charInHiresBoundary) {
						encoder.writeSegment(genCol, sourceIndex, srcLine, srcCol, -1);
						this.lineSegmentCount += 1;
						charInHiresBoundary = true;
					}
				} else {
					encoder.writeSegment(genCol, sourceIndex, srcLine, srcCol, -1);
					this.lineSegmentCount += 1;
					charInHiresBoundary = false;
				}
				srcCol += 1;
				genCol += 1;
			}
			else {
				const rawSegments = this.rawSegments;
				for (let p = i; p < newline; p++) {
					const code = original.charCodeAt(p);
					if (code < 128 && WORD_CHAR_TABLE[code] === 1) {
						if (!charInHiresBoundary) {
							rawSegments.push([
								genCol,
								sourceIndex,
								srcLine,
								srcCol
							]);
							this.lineSegmentCount += 1;
							charInHiresBoundary = true;
						}
					} else {
						rawSegments.push([
							genCol,
							sourceIndex,
							srcLine,
							srcCol
						]);
						this.lineSegmentCount += 1;
						charInHiresBoundary = false;
					}
					srcCol += 1;
					genCol += 1;
				}
			}
			loc.column = srcCol;
			this.generatedCodeColumn = genCol;
			if (newline === end) break;
			loc.line += 1;
			loc.column = 0;
			this.nextLine();
			i = nextLineStart;
		}
		else {
			let rangeStarted = false;
			while (i < end) {
				const hasNextLine = loc.line + 1 < lineCount;
				const nextLineStart = hasNextLine ? lineOffsets[loc.line + 1] : end;
				const newline = hasNextLine ? lineContentEnd(original, nextLineStart, end) : end;
				if (newline > i) {
					if (!rangeStarted && i + 1 < end) {
						this.rawRangeMappingsIndices.push(this.lineSegmentCount);
						this.emitSegment(this.generatedCodeColumn, sourceIndex, loc.line, loc.column, -1);
						rangeStarted = true;
					}
					const len = newline - i;
					if (newline === end) {
						const lastOffset = len - 1;
						this.emitSegment(this.generatedCodeColumn + lastOffset, sourceIndex, loc.line, loc.column + lastOffset, -1);
						loc.column += len;
						this.generatedCodeColumn += len;
						break;
					}
					loc.column += len;
					this.generatedCodeColumn += len;
				}
				if (nextLineStart >= end) this.emitSegment(this.generatedCodeColumn, sourceIndex, loc.line, loc.column, -1);
				loc.line += 1;
				loc.column = 0;
				this.nextLine();
				i = nextLineStart;
			}
		}
		if (end > chunk.start) this.afterCR = original.charCodeAt(end - 1) === CR;
	}
	advance(str, unmapped = false) {
		if (!str) return;
		if (unmapped && this.lineSegmentCount > this.lastUnmappedCount && !/^[\r\n\u2028\u2029]/.test(str)) {
			this.emitSegment(this.generatedCodeColumn, -1, 0, 0, -1);
			this.lastUnmappedCount = this.lineSegmentCount;
		}
		let lineStart = this.completesCRLF(str.charCodeAt(0)) ? 1 : 0;
		LINE_TERMINATOR.lastIndex = lineStart;
		while (LINE_TERMINATOR.test(str)) {
			this.nextLine();
			lineStart = LINE_TERMINATOR.lastIndex;
		}
		this.generatedCodeColumn += str.length - lineStart;
		this.afterCR = str.charCodeAt(str.length - 1) === CR;
	}
};
const BASE64_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
const intToChar = /* #__PURE__ */ (() => {
	const chars = /* @__PURE__ */ new Uint8Array(64);
	for (let i = 0; i < 64; i++) chars[i] = BASE64_CHARS.charCodeAt(i);
	return chars;
})();
const SMALL_VLQ_MIN = -15;
const SMALL_VLQ_MAX = 15;
const smallVlq = /* #__PURE__ */ (() => {
	const table = /* @__PURE__ */ new Uint8Array(31);
	for (let d = SMALL_VLQ_MIN; d <= SMALL_VLQ_MAX; d++) {
		const num = d < 0 ? -d << 1 | 1 : d << 1;
		table[d - SMALL_VLQ_MIN] = intToChar[num];
	}
	return table;
})();
const COMMA = 44;
const SEMICOLON = 59;
const CHAR_A = 65;
const BUFFER_SIZE = 16384;
const FLUSH_THRESHOLD = 16348;
const CAAC_RUN_MAX = 1638;
const caacRun = /* #__PURE__ */ (() => {
	const buf = new Uint8Array(CAAC_RUN_MAX * 5);
	for (let i = 0; i < buf.length; i += 5) {
		buf[i] = COMMA;
		buf[i + 1] = 67;
		buf[i + 2] = CHAR_A;
		buf[i + 3] = CHAR_A;
		buf[i + 4] = 67;
	}
	return buf;
})();
let freeBuffer = /* #__PURE__ */ new Uint8Array(BUFFER_SIZE);
function writeVlq(buf, pos, num) {
	if (num >= SMALL_VLQ_MIN && num <= SMALL_VLQ_MAX) {
		buf[pos] = smallVlq[num - SMALL_VLQ_MIN];
		return pos + 1;
	}
	num = num < 0 ? -num << 1 | 1 : num << 1;
	do {
		let clamped = num & 31;
		num >>>= 5;
		if (num > 0) clamped |= 32;
		buf[pos++] = intToChar[clamped];
	} while (num > 0);
	return pos;
}
const decoder = /* #__PURE__ */ new TextDecoder();
var MappingsEncoder = class {
	constructor() {
		if (freeBuffer !== null) {
			this.buf = freeBuffer;
			freeBuffer = null;
		} else this.buf = new Uint8Array(BUFFER_SIZE);
		this.out = "";
		this.pos = 0;
		this.lines = [];
		this.buffered = 0;
		this.needsComma = false;
		this.prevGenColumn = 0;
		this.prevSourceIndex = 0;
		this.prevSourceLine = 0;
		this.prevSourceColumn = 0;
		this.prevNameIndex = 0;
	}
	writeSegment(genColumn, sourceIndex, sourceLine, sourceColumn, nameIndex) {
		let pos = this.pos;
		if (pos > FLUSH_THRESHOLD) {
			this.flush();
			pos = 0;
		}
		const buf = this.buf;
		if (this.needsComma) buf[pos++] = COMMA;
		this.needsComma = true;
		pos = writeVlq(buf, pos, genColumn - this.prevGenColumn);
		this.prevGenColumn = genColumn;
		if (sourceIndex === -1) {
			this.pos = pos;
			return;
		}
		if (sourceIndex === this.prevSourceIndex) buf[pos++] = CHAR_A;
		else {
			pos = writeVlq(buf, pos, sourceIndex - this.prevSourceIndex);
			this.prevSourceIndex = sourceIndex;
		}
		if (sourceLine === this.prevSourceLine) buf[pos++] = CHAR_A;
		else {
			pos = writeVlq(buf, pos, sourceLine - this.prevSourceLine);
			this.prevSourceLine = sourceLine;
		}
		pos = writeVlq(buf, pos, sourceColumn - this.prevSourceColumn);
		this.prevSourceColumn = sourceColumn;
		if (nameIndex >= 0) {
			pos = writeVlq(buf, pos, nameIndex - this.prevNameIndex);
			this.prevNameIndex = nameIndex;
		}
		this.pos = pos;
	}
	/**
	* Emits `count` consecutive `,CAAC` segments for adjacent characters on the
	* same line of an unedited chunk in `hires: true` mode.
	*/
	writeHiresRun(count) {
		this.prevGenColumn += count;
		this.prevSourceColumn += count;
		const buf = this.buf;
		let remaining = count;
		while (remaining > 0) {
			const space = Math.trunc((BUFFER_SIZE - this.pos) / 5);
			if (space === 0) {
				this.flush();
				continue;
			}
			let batch = remaining < space ? remaining : space;
			if (batch > CAAC_RUN_MAX) batch = CAAC_RUN_MAX;
			const bytes = batch * 5;
			buf.set(caacRun.subarray(0, bytes), this.pos);
			this.pos += bytes;
			remaining -= batch;
		}
	}
	writeEndLine() {
		if (this.pos > FLUSH_THRESHOLD) this.flush();
		this.buf[this.pos++] = SEMICOLON;
		this.needsComma = false;
		this.prevGenColumn = 0;
	}
	endLine(segments) {
		this.lines.push(segments);
		this.buffered += segments.length + 1;
		if (this.buffered >= 4096) this.drain(null);
	}
	segments(segments) {
		this.drain(segments);
	}
	finish(segments) {
		if (this.lines.length > 0 || segments !== void 0 && segments.length > 0) this.drain(segments ?? null);
		this.flush();
		if (freeBuffer === null) freeBuffer = this.buf;
		return this.out;
	}
	drain(trailing) {
		const lines = this.lines;
		const lineCount = lines.length;
		for (let l = 0; l <= lineCount; l++) {
			const line = l < lineCount ? lines[l] : trailing;
			if (line === null) break;
			for (let i = 0; i < line.length; i++) {
				const segment = line[i];
				if (segment.length === 1) {
					this.writeSegment(segment[0], -1, 0, 0, -1);
					continue;
				}
				this.writeSegment(segment[0], segment[1], segment[2], segment[3], segment.length === 5 ? segment[4] : -1);
			}
			if (l < lineCount) this.writeEndLine();
		}
		lines.length = 0;
		this.buffered = 0;
		this.flush();
	}
	flush() {
		if (this.pos > 0) {
			this.out += decoder.decode(this.buf.subarray(0, this.pos));
			this.pos = 0;
		}
	}
};
// src/MagicString.ts
/** @internal */
function cloneExclusionRanges(ranges) {
	return ranges?.map((range) => typeof range === "number" ? range : [...range]);
}
const n = "\n";
const NEWLINE_CHAR = "\n".charCodeAt(0);
const CR_CHAR = "\r".charCodeAt(0);
const LS_CHAR = "\u2028".charCodeAt(0);
const PS_CHAR = "\u2029".charCodeAt(0);
const EMPTY_NAME_INDEX$1 = /* @__PURE__ */ new Map();
const warned = {
	insertLeft: false,
	insertRight: false,
	storeName: false
};
/**
* Expands the `$` substitution patterns that `String.prototype.replace` accepts
* in a string replacement.
* https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/replace#specifying_a_string_as_a_parameter
*
* `captures` holds the capture groups in order, so `captures[0]` is `$1`.
* `namedCaptures` is `undefined` when the pattern has no named groups, and
* `$<name>` is then literal text - which is also the case for a string search
* value, where there are no groups of either kind.
*/
function expandReplacement(replacement, matched, position, str, captures, namedCaptures) {
	if (!replacement.includes("$")) return replacement;
	let result = "";
	let index = 0;
	while (index < replacement.length) {
		const dollar = replacement.indexOf("$", index);
		if (dollar === -1) {
			result += replacement.slice(index);
			break;
		}
		result += replacement.slice(index, dollar);
		const char = replacement[dollar + 1];
		let expansion = "$";
		let consumed = 1;
		if (char === "$") consumed = 2;
		else if (char === "&") {
			expansion = matched;
			consumed = 2;
		} else if (char === "`") {
			expansion = str.slice(0, position);
			consumed = 2;
		} else if (char === "'") {
			expansion = str.slice(position + matched.length);
			consumed = 2;
		} else if (char === "<" && namedCaptures !== void 0) {
			const close = replacement.indexOf(">", dollar + 2);
			if (close !== -1) {
				expansion = namedCaptures[replacement.slice(dollar + 2, close)] ?? "";
				consumed = close + 1 - dollar;
			}
		} else if (char >= "0" && char <= "9") {
			const second = replacement[dollar + 2];
			const double = second >= "0" && second <= "9" ? Number(char + second) : NaN;
			const single = Number(char);
			if (double >= 1 && double <= captures.length) {
				expansion = captures[double - 1] ?? "";
				consumed = 3;
			} else if (single >= 1 && single <= captures.length) {
				expansion = captures[single - 1] ?? "";
				consumed = 2;
			}
		}
		result += expansion;
		index = dollar + consumed;
	}
	return result;
}
const INDENT_PATTERN = /^[^\n\r\u2028\u2029]/gm;
const LINE_BREAK = /[\n\r\u2028\u2029]/;
function afterLastLineTerminator(str) {
	for (let i = str.length - 1; i >= 0; i--) {
		const code = str.charCodeAt(i);
		if (code === NEWLINE_CHAR || code === CR_CHAR || code === LS_CHAR || code === PS_CHAR) return i + 1;
	}
	return -1;
}
function advanceRegexIndex(str, index, unicode) {
	if (!unicode || index + 1 >= str.length) return index + 1;
	const first = str.charCodeAt(index);
	if (first < 55296 || first > 56319) return index + 1;
	const second = str.charCodeAt(index + 1);
	return second >= 56320 && second <= 57343 ? index + 2 : index + 1;
}
function nextStringSearchIndex(index, stringLength, blocking) {
	if (blocking.start > index && blocking.contentLength !== 0) {
		const minCover = blocking.end - stringLength;
		if (minCover <= blocking.start) return Math.max(index + 1, minCover);
	}
	return blocking.end;
}
var MagicString = class MagicString {
	/**
	* Wraps `string` for editing; every index passed to the editing methods refers to this original string.
	*/
	constructor(string, options) {
		this.original = string;
		this.outro = "";
		this.intro = "";
		this.firstChunk = null;
		this.lastChunk = null;
		this.chunkIndex = null;
		this.sourcemapLocations = null;
		this.storedNames = null;
		this.indentStr = void 0;
		this.hasMovedChunks = false;
		this._lineOffsets = null;
		this._hasEdited = false;
		if (options) {
			this.filename = options.filename;
			this.indentExclusionRanges = options.indentExclusionRanges;
			this.ignoreList = options.ignoreList;
			this.offset = options.offset || 0;
		} else {
			this.filename = void 0;
			this.indentExclusionRanges = void 0;
			this.ignoreList = void 0;
			this.offset = 0;
		}
	}
	/** @internal */
	_ensureChunks() {
		let first = this.firstChunk;
		if (first === null) {
			first = new Chunk(0, this.original.length, "", this.original);
			this.firstChunk = first;
			this.lastChunk = first;
			this.chunkIndex = new ChunkIndex(first);
		}
		return first;
	}
	/**
	* Adds the specified character index (with respect to the original string) to sourcemap mappings, if `hires` is false.
	*/
	addSourcemapLocation(char) {
		if (!Number.isInteger(char)) throw new MagicStringError(`index must be an integer, got ${char}`);
		(this.sourcemapLocations ??= new BitSet()).add(char);
	}
	/**
	* Appends the specified content to the end of the string.
	*/
	append(content) {
		if (typeof content !== "string") throw new MagicStringError(`content must be a string, got ${typeof content}`);
		this.outro += content;
		return this;
	}
	/**
	* Appends the specified content at the index in the original string.
	* If a range *ending* with index is subsequently moved, the insert will be moved with it.
	* See also `s.prependLeft(...)`.
	*/
	appendLeft(index, content) {
		index = this._resolveIndex(index);
		if (index < 0 || index > this.original.length) throw new MagicStringError(`index ${index} is out of bounds`);
		if (typeof content !== "string") throw new MagicStringError(`content must be a string, got ${typeof content}`);
		this._split(index);
		const chunk = this.chunkIndex.getByEnd(index);
		if (chunk) chunk.appendLeft(content);
		else this.intro += content;
		return this;
	}
	/**
	* Appends the specified content at the index in the original string.
	* If a range *starting* with index is subsequently moved, the insert will be moved with it.
	* See also `s.prependRight(...)`.
	*/
	appendRight(index, content) {
		index = this._resolveIndex(index);
		if (index < 0 || index > this.original.length) throw new MagicStringError(`index ${index} is out of bounds`);
		if (typeof content !== "string") throw new MagicStringError(`content must be a string, got ${typeof content}`);
		this._split(index);
		const chunk = this.chunkIndex.getByStart(index);
		if (chunk) chunk.appendRight(content);
		else this.outro += content;
		return this;
	}
	/**
	* Returns an independent copy: the chunk list, string-level intro/outro,
	* sourcemap locations, stored names, indent exclusion ranges, `offset`,
	* `filename` and `ignoreList` are all copied; later edits to either string
	* do not affect the other.
	*/
	clone() {
		const cloned = new MagicString(this.original, {
			filename: this.filename,
			ignoreList: this.ignoreList,
			indentExclusionRanges: cloneExclusionRanges(this.indentExclusionRanges),
			offset: this.offset
		});
		if (this.firstChunk !== null) {
			let originalChunk = this.firstChunk;
			const clonedFirst = originalChunk.clone();
			let clonedChunk = clonedFirst;
			while (originalChunk.next) {
				originalChunk = originalChunk.next;
				const nextClonedChunk = originalChunk.clone();
				clonedChunk.next = nextClonedChunk;
				nextClonedChunk.previous = clonedChunk;
				clonedChunk = nextClonedChunk;
			}
			cloned.firstChunk = clonedFirst;
			cloned.lastChunk = clonedChunk;
			cloned.chunkIndex = ChunkIndex.fromChunks(clonedFirst, this.original.length, !this.hasMovedChunks);
		}
		if (this.sourcemapLocations !== null) cloned.sourcemapLocations = new BitSet(this.sourcemapLocations);
		if (this.storedNames !== null) cloned.storedNames = new Set(this.storedNames);
		cloned.intro = this.intro;
		cloned.outro = this.outro;
		cloned.hasMovedChunks = this.hasMovedChunks;
		cloned._lineOffsets = this._lineOffsets;
		cloned._hasEdited = this._hasEdited;
		return cloned;
	}
	/** @internal */
	_getLineOffsets() {
		return this._lineOffsets ??= getLineOffsets(this.original);
	}
	/**
	* Generates a sourcemap object with raw mappings in array form, rather than encoded as a string.
	* Useful if you need to manipulate the sourcemap further, but most of the time you will use `generateMap` instead.
	*/
	generateDecodedMap(options) {
		options = options || {};
		const mappings = new Mappings(options.hires);
		const names = this._generateMappings(mappings);
		return {
			...this._mapProperties(options, names),
			mappings: mappings.raw,
			rangeMappings: mappings.rawRangeMappings
		};
	}
	/**
	* Generates a version 3 sourcemap.
	*/
	generateMap(options) {
		options = options || {};
		const encoder = new MappingsEncoder();
		const mappings = new Mappings(options.hires, encoder);
		const names = this._generateMappings(mappings);
		return new SourceMap({
			...this._mapProperties(options, names),
			mappings: encoder.finish(mappings.rawSegments),
			rangeMappings: mappings.rawRangeMappings
		});
	}
	/** @internal */
	_generateMappings(mappings) {
		const storedNames = this.storedNames;
		if (storedNames === null || storedNames.size === 0) {
			mappings.addMagicString(this, 0, EMPTY_NAME_INDEX$1);
			return [];
		}
		const names = [...storedNames];
		mappings.addMagicString(this, 0, new Map(names.map((name, i) => [name, i])));
		return names;
	}
	/** @internal */
	_mapProperties(options, names) {
		return {
			file: options.file ? options.file.split(/[/\\]/).pop() : void 0,
			sources: [options.source ? getRelativePath(options.file || "", options.source) : options.file || ""],
			sourcesContent: options.includeContent ? [this.original] : void 0,
			names,
			x_google_ignoreList: this.ignoreList ? [0] : void 0
		};
	}
	/** @internal */
	_ensureindentStr() {
		if (this.indentStr === void 0) this.indentStr = guessIndent(this.original);
	}
	/** @internal */
	_getRawIndentString() {
		this._ensureindentStr();
		return this.indentStr;
	}
	/**
	* Returns the indentation string guessed from the original content, falling back to a single tab character.
	* This is the value `s.indent()` uses when no prefix is supplied.
	*/
	getIndentString() {
		this._ensureindentStr();
		return this.indentStr ?? "	";
	}
	indent(indentStr, options) {
		if (isObject(indentStr)) {
			options = indentStr;
			indentStr = void 0;
		}
		if (indentStr === void 0) {
			this._ensureindentStr();
			indentStr = this.indentStr || "	";
		}
		if (indentStr === "") return this;
		const resolvedIndentStr = indentStr;
		options = options || {};
		let isExcluded = null;
		if (options.exclude) {
			isExcluded = new BitSet();
			(typeof options.exclude[0] === "number" ? [options.exclude] : options.exclude).forEach((exclusion) => {
				for (let i = exclusion[0]; i < exclusion[1]; i += 1) isExcluded.add(i);
			});
		}
		let shouldIndentNextCharacter = options.indentStart !== false;
		const indentPiece = (str, excluded = false) => {
			if (str === "") return str;
			if (excluded) {
				shouldIndentNextCharacter = LINE_BREAK.test(str[str.length - 1]);
				return str;
			}
			if (!LINE_BREAK.test(str)) {
				const indented = shouldIndentNextCharacter ? resolvedIndentStr + str : str;
				shouldIndentNextCharacter = false;
				return indented;
			}
			const indented = str.replace(INDENT_PATTERN, (match, offset) => offset > 0 || shouldIndentNextCharacter ? `${resolvedIndentStr}${match}` : match);
			shouldIndentNextCharacter = LINE_BREAK.test(str[str.length - 1]);
			return indented;
		};
		const original = this.original;
		const terminatorRx = /[\u2028\u2029]|\r(?!\n)/.test(original) ? /[\n\r\u2028\u2029]/g : null;
		this.intro = indentPiece(this.intro);
		let charIndex = 0;
		let chunk = this._ensureChunks();
		const indentAt = (index) => {
			shouldIndentNextCharacter = false;
			if (index === chunk.start) chunk.appendRight(resolvedIndentStr);
			else {
				this._splitChunk(chunk, index);
				chunk = chunk.next;
				chunk.prependRight(resolvedIndentStr);
			}
		};
		while (chunk) {
			const end = chunk.end;
			const excludesStart = isExcluded?.has(chunk.start);
			chunk.intro = indentPiece(chunk.intro, excludesStart);
			if (chunk.edited) chunk.content = indentPiece(chunk.content, excludesStart);
			else {
				charIndex = chunk.start;
				while (charIndex < end) {
					if (!shouldIndentNextCharacter) {
						let nextLine;
						if (terminatorRx) {
							terminatorRx.lastIndex = charIndex;
							nextLine = terminatorRx.exec(original)?.index ?? -1;
						} else nextLine = original.indexOf(n, charIndex);
						if (nextLine === -1 || nextLine >= end) {
							if (!terminatorRx && original.charCodeAt(end - 1) === CR_CHAR) shouldIndentNextCharacter = true;
							break;
						}
						shouldIndentNextCharacter = true;
						charIndex = nextLine + 1;
						continue;
					}
					const char = original.charCodeAt(charIndex);
					if (char === NEWLINE_CHAR || char === CR_CHAR || char === LS_CHAR || char === PS_CHAR) {
						charIndex += 1;
						continue;
					}
					if (isExcluded?.has(charIndex)) shouldIndentNextCharacter = false;
					else indentAt(charIndex);
					charIndex += 1;
				}
			}
			chunk.outro = indentPiece(chunk.outro, isExcluded?.has(chunk.end - 1));
			charIndex = chunk.end;
			chunk = chunk.next;
		}
		this.outro = indentPiece(this.outro);
		return this;
	}
	/** @internal */
	insert() {
		throw new MagicStringError("insert() is deprecated, use appendLeft() or prependRight()");
	}
	/** @internal */
	insertLeft(index, content) {
		if (!warned.insertLeft) {
			console.warn("magicString.insertLeft(...) is deprecated. Use magicString.appendLeft(...) instead");
			warned.insertLeft = true;
		}
		return this.appendLeft(index, content);
	}
	/** @internal */
	insertRight(index, content) {
		if (!warned.insertRight) {
			console.warn("magicString.insertRight(...) is deprecated. Use magicString.prependRight(...) instead");
			warned.insertRight = true;
		}
		return this.prependRight(index, content);
	}
	/**
	* Moves the characters from `start` and `end` to `index`.
	*
	* `affinity` controls where the range is anchored at `index`. With the
	* default `'right'`, it is inserted before the content that starts at `index`;
	* with `'left'`, it is inserted after the content that ends at `index`. The
	* two differ only when other content has already been moved to that boundary,
	* mirroring the `appendLeft`/`appendRight` distinction.
	*/
	move(start, end, index, affinity = "right") {
		start = this._resolveIndex(start);
		end = this._resolveIndex(end);
		index = this._resolveIndex(index);
		if (start === end) return this;
		if (start < 0 || end > this.original.length || index < 0 || index > this.original.length) throw new MagicStringError(`range ${start}–${end} is out of bounds`);
		if (start > end) throw new MagicStringError(`end must be greater than start (start: ${start}, end: ${end})`);
		if (index >= start && index <= end) throw new MagicStringError("cannot move a selection inside itself");
		this._split(start);
		this._split(end);
		this._split(index);
		const chunkIndex = this.chunkIndex;
		const first = chunkIndex.getByStart(start);
		const last = chunkIndex.getByEnd(end);
		if (this.hasMovedChunks) {
			let cursor = first;
			while (cursor !== last) {
				cursor = cursor.next;
				if (!cursor || cursor.start < start || cursor.end > end) throw new MagicStringError(`cannot move ${start} to ${end} because an earlier move split that range`);
			}
		}
		const oldLeft = first.previous;
		const oldRight = last.next;
		let newLeft;
		let newRight;
		if (affinity === "left") {
			newLeft = chunkIndex.getByEnd(index) ?? null;
			if (!newLeft) {
				if (first === this.firstChunk) return this;
				newRight = this.firstChunk;
			} else {
				if (newLeft.next === first) return this;
				newRight = newLeft.next;
			}
		} else {
			newRight = chunkIndex.getByStart(index) ?? null;
			if (!newRight) {
				if (last === this.lastChunk) return this;
				newLeft = this.lastChunk;
			} else {
				if (newRight.previous === last) return this;
				newLeft = newRight.previous;
			}
		}
		if (oldLeft) oldLeft.next = oldRight;
		if (oldRight) oldRight.previous = oldLeft;
		if (newLeft) newLeft.next = first;
		if (newRight) newRight.previous = last;
		if (!oldLeft) this.firstChunk = oldRight;
		if (!oldRight) {
			this.lastChunk = oldLeft;
			this.lastChunk.next = null;
		}
		first.previous = newLeft;
		last.next = newRight || null;
		if (!newLeft) this.firstChunk = first;
		if (!newRight) this.lastChunk = last;
		this.hasMovedChunks = true;
		return this;
	}
	/**
	* Replaces the characters from `start` to `end` with `content`, along with the appended/prepended content in
	* that range. The same restrictions as `s.remove()` apply.
	*
	* The fourth argument is optional. It can have a storeName property - if true, the original name will be stored
	* for later inclusion in a sourcemap's names array - and a contentOnly property which determines whether only
	* the content is overwritten, or anything that was appended/prepended to the range as well.
	*
	* It may be preferred to use `s.update(...)` instead if you wish to avoid overwriting the appended/prepended content.
	*/
	overwrite(start, end, content, options) {
		if (options === true) {
			if (!warned.storeName) {
				console.warn("The final argument to magicString.overwrite(...) should be an options object. See https://github.com/made-in-common/magic-string");
				warned.storeName = true;
			}
			return this._update(start, end, content, true, true);
		}
		const storeName = typeof options === "object" && options ? Boolean(options.storeName) : false;
		const overwrite = typeof options === "object" && options ? !options.contentOnly : true;
		return this._update(start, end, content, storeName, overwrite);
	}
	/**
	* Replaces the characters from `start` to `end` with `content`. The same restrictions as `s.remove()` apply.
	*
	* The fourth argument is optional. It can have a storeName property - if true, the original name will be stored
	* for later inclusion in a sourcemap's names array - and an overwrite property which determines whether only
	* the content is overwritten, or anything that was appended/prepended to the range as well.
	*/
	update(start, end, content, options) {
		let storeName = false;
		let overwrite = false;
		if (options === true) {
			if (!warned.storeName) {
				console.warn("The final argument to magicString.overwrite(...) should be an options object. See https://github.com/made-in-common/magic-string");
				warned.storeName = true;
			}
			storeName = true;
		} else if (typeof options === "object" && options) {
			storeName = Boolean(options.storeName);
			overwrite = Boolean(options.overwrite);
		}
		return this._update(start, end, content, storeName, overwrite);
	}
	/** @internal */
	_update(start, end, content, storeName, overwrite) {
		start = this._resolveIndex(start);
		end = this._resolveIndex(end);
		if (typeof content !== "string") throw new MagicStringError(`content must be a string, got ${typeof content}`);
		if (start < 0) throw new MagicStringError(`start ${start} is out of bounds`);
		if (end > this.original.length) throw new MagicStringError(`end ${end} is out of bounds`);
		if (start === end) throw new MagicStringError(`cannot overwrite a zero-length range at ${start}, use appendLeft() or prependRight()`);
		if (start > end) throw new MagicStringError(`end must be greater than start (start: ${start}, end: ${end})`);
		this._split(start);
		this._split(end);
		const chunkIndex = this.chunkIndex;
		const first = chunkIndex.getByStart(start);
		for (let chunk = first; chunk.end < end;) {
			const next = chunk.next;
			if (next === null || next !== chunkIndex.getByStart(chunk.end)) throw new MagicStringError("cannot overwrite across a split point");
			chunk = next;
		}
		for (let chunk = first; chunk.end < end;) {
			chunk = chunk.next;
			chunk.edit("", false, !overwrite);
			chunk.replacesUntil = -1;
			chunk.replacedFrom = start;
		}
		if (storeName) (this.storedNames ??= /* @__PURE__ */ new Set()).add(this.original.slice(start, end));
		this._hasEdited = true;
		first.edit(content, storeName, !overwrite);
		first.replacesUntil = end;
		first.replacedFrom = -1;
		return this;
	}
	/**
	* Prepends the string with the specified content.
	*/
	prepend(content) {
		if (typeof content !== "string") throw new MagicStringError(`content must be a string, got ${typeof content}`);
		this.intro = content + this.intro;
		return this;
	}
	/**
	* Same as `s.appendLeft(...)`, except that the inserted content will go *before* any previous appends or prepends at index
	*/
	prependLeft(index, content) {
		index = this._resolveIndex(index);
		if (index < 0 || index > this.original.length) throw new MagicStringError(`index ${index} is out of bounds`);
		if (typeof content !== "string") throw new MagicStringError(`content must be a string, got ${typeof content}`);
		this._split(index);
		const chunk = this.chunkIndex.getByEnd(index);
		if (chunk) chunk.prependLeft(content);
		else this.intro = content + this.intro;
		return this;
	}
	/**
	* Same as `s.appendRight(...)`, except that the inserted content will go *before* any previous appends or prepends at `index`
	*/
	prependRight(index, content) {
		index = this._resolveIndex(index);
		if (index < 0 || index > this.original.length) throw new MagicStringError(`index ${index} is out of bounds`);
		if (typeof content !== "string") throw new MagicStringError(`content must be a string, got ${typeof content}`);
		this._split(index);
		const chunk = this.chunkIndex.getByStart(index);
		if (chunk) chunk.prependRight(content);
		else this.outro = content + this.outro;
		return this;
	}
	/**
	* Removes the characters from `start` to `end` (of the original string, **not** the generated string).
	* Content appended or prepended at positions strictly inside the range is removed with it, while
	* content attached at `start` or `end` is preserved — use `s.overwrite(start, end, '')` to remove
	* the range including its edge inserts.
	* Repeated removals and removals with partially overlapping ranges are allowed.
	*/
	remove(start, end) {
		start = this._resolveIndex(start);
		end = this._resolveIndex(end);
		if (start === end) return this;
		if (start < 0 || end > this.original.length) throw new MagicStringError(`range ${start}–${end} is out of bounds`);
		if (start > end) throw new MagicStringError(`end must be greater than start (start: ${start}, end: ${end})`);
		this._split(start);
		this._split(end);
		const chunkIndex = this.chunkIndex;
		let chunk = chunkIndex.getByStart(start);
		while (chunk) {
			if (chunk.start > start) chunk.intro = "";
			if (chunk.end < end) chunk.outro = "";
			chunk.edit("", false, true);
			chunk.replacesUntil = -1;
			chunk.replacedFrom = -1;
			this._hasEdited = true;
			chunk = end > chunk.end ? chunkIndex.getByStart(chunk.end) : void 0;
		}
		return this;
	}
	/**
	* Reset the modified characters from `start` to `end` (of the original string, **not** the generated string).
	*/
	reset(start, end) {
		start = this._resolveIndex(start);
		end = this._resolveIndex(end);
		if (start === end) return this;
		if (start < 0 || end > this.original.length) throw new MagicStringError(`range ${start}–${end} is out of bounds`);
		if (start > end) throw new MagicStringError(`end must be greater than start (start: ${start}, end: ${end})`);
		this._split(start);
		this._split(end);
		const chunkIndex = this.chunkIndex;
		let chunk = chunkIndex.getByStart(start);
		while (chunk) {
			chunk.reset();
			chunk = end > chunk.end ? chunkIndex.getByStart(chunk.end) : void 0;
		}
		return this;
	}
	/**
	* Returns the last character of the generated string, or `''` if it is empty.
	*/
	lastChar() {
		if (this.outro.length) return this.outro[this.outro.length - 1];
		if (this.firstChunk === null) {
			if (this.original.length) return this.original[this.original.length - 1];
		} else {
			let chunk = this.lastChunk;
			while (chunk) {
				if (chunk.outro.length) return chunk.outro[chunk.outro.length - 1];
				if (chunk.edited) {
					if (chunk._content.length) return chunk._content[chunk._content.length - 1];
				} else if (chunk.end > chunk.start) return this.original[chunk.end - 1];
				if (chunk.intro.length) return chunk.intro[chunk.intro.length - 1];
				chunk = chunk.previous;
			}
		}
		if (this.intro.length) return this.intro[this.intro.length - 1];
		return "";
	}
	/**
	* Returns everything after the last newline in the generated string, or the whole string if there is no newline.
	*/
	lastLine() {
		let lineIndex = afterLastLineTerminator(this.outro);
		if (lineIndex !== -1) return this.outro.slice(lineIndex);
		let lineStr = this.outro;
		if (this.firstChunk === null) {
			if (this.original.length > 0) {
				lineIndex = afterLastLineTerminator(this.original);
				if (lineIndex !== -1) return this.original.slice(lineIndex) + lineStr;
				lineStr = this.original + lineStr;
			}
		} else {
			let chunk = this.lastChunk;
			while (chunk) {
				if (chunk.outro.length > 0) {
					lineIndex = afterLastLineTerminator(chunk.outro);
					if (lineIndex !== -1) return chunk.outro.slice(lineIndex) + lineStr;
					lineStr = chunk.outro + lineStr;
				}
				if (chunk.content.length > 0) {
					lineIndex = afterLastLineTerminator(chunk.content);
					if (lineIndex !== -1) return chunk.content.slice(lineIndex) + lineStr;
					lineStr = chunk.content + lineStr;
				}
				if (chunk.intro.length > 0) {
					lineIndex = afterLastLineTerminator(chunk.intro);
					if (lineIndex !== -1) return chunk.intro.slice(lineIndex) + lineStr;
					lineStr = chunk.intro + lineStr;
				}
				chunk = chunk.previous;
			}
		}
		lineIndex = afterLastLineTerminator(this.intro);
		if (lineIndex !== -1) return this.intro.slice(lineIndex) + lineStr;
		return this.intro + lineStr;
	}
	/**
	* Returns the content of the generated string that corresponds to the slice
	* between `start` and `end` of the original string, walking the generated
	* string from the chunk holding `start` to the chunk holding `end`. Throws
	* if either index falls inside replaced content. After `move()`, a range
	* whose end now comes before its start in the output yields `''`.
	*/
	slice(start = 0, end = this.original.length - this.offset) {
		start = this._resolveIndex(start);
		end = this._resolveIndex(end);
		if (start === end || !this.hasMovedChunks && start > end) return "";
		if (this.firstChunk === null) return this.original.slice(start, end);
		let chunk = this._chunkAt(start);
		if (chunk && chunk.edited && chunk.start !== start) {
			if (this.hasMovedChunks && end <= this.original.length) {
				while (chunk) {
					if (chunk.start < end && chunk.end >= end || end === 0 && chunk.start === 0) break;
					chunk = chunk.next;
				}
				if (!chunk) return "";
			}
			throw new MagicStringError(`cannot use edited character ${start} as slice start anchor`);
		}
		let result = "";
		const startChunk = chunk;
		while (chunk) {
			if (end === 0 && chunk.start === 0) break;
			if (chunk.intro && (startChunk !== chunk || chunk.start === start)) result += chunk.intro;
			const containsEnd = chunk.start < end && chunk.end >= end;
			if (containsEnd && chunk.edited && chunk.end !== end) throw new MagicStringError(`cannot use edited character ${end} as slice end anchor`);
			const sliceStart = startChunk === chunk ? start - chunk.start : 0;
			if (!chunk.edited && chunk._source !== null) {
				const sliceEnd = containsEnd ? end : chunk.end;
				result += chunk._source.slice(chunk.start + sliceStart, sliceEnd);
			} else {
				const content = chunk.content;
				const sliceEnd = containsEnd ? content.length + end - chunk.end : content.length;
				result += content.slice(sliceStart, sliceEnd);
			}
			if (chunk.outro && (!containsEnd || chunk.end === end)) result += chunk.outro;
			if (containsEnd) break;
			chunk = chunk.next;
		}
		if (!chunk && this.hasMovedChunks && end <= this.original.length) return "";
		return result;
	}
	/**
	* Returns a clone of `s`, with all content before the `start` and `end` characters of the original string removed.
	*/
	snip(start, end) {
		const clone = this.clone();
		clone.remove(-clone.offset, start);
		clone.remove(end, clone.original.length - clone.offset);
		return clone;
	}
	/**
	* Applies `offset`, resolves a negative index from the end of `original` as
	* `update`/`remove` always have, and rejects anything that is not an integer.
	* Bounds are checked by the caller, because the methods report them differently.
	*
	* @internal
	*/
	_resolveIndex(index) {
		const resolved = index + this.offset;
		if (!Number.isInteger(resolved)) throw new MagicStringError(`index must be an integer, got ${index}`);
		if (resolved < 0 && this.original.length !== 0) return Math.max(0, resolved + this.original.length);
		return resolved;
	}
	/**
	* The chunk whose original range holds `index` (`chunk.start <= index < chunk.end`),
	* or `undefined` when `index` is at or past the end.
	*
	* @internal
	*/
	_chunkAt(index) {
		if (this.original.length === 0) return index === 0 ? this.firstChunk : void 0;
		return this.chunkIndex.findContaining(index);
	}
	/** @internal */
	_split(index) {
		const chunk = (this.chunkIndex ?? (this._ensureChunks(), this.chunkIndex)).findContaining(index);
		if (chunk !== void 0 && chunk.start < index) return this._splitChunk(chunk, index);
	}
	/** @internal */
	_splitChunk(chunk, index) {
		if (chunk.edited && chunk._content.length) {
			const loc = getLocator(this._getLineOffsets())(index);
			throw new MagicStringError(`cannot split a chunk that has already been edited (${loc.line}:${loc.column} – "${chunk.original}")`);
		}
		const newChunk = chunk.split(index);
		this.chunkIndex.insertAfterSplit(chunk, newChunk);
		if (chunk === this.lastChunk) this.lastChunk = newChunk;
		return true;
	}
	/**
	* Returns the generated string.
	*/
	toString() {
		if (this.firstChunk === null) return this.intro + this.original + this.outro;
		let str = this.intro;
		let chunk = this.firstChunk;
		while (chunk) {
			str += chunk.toString();
			chunk = chunk.next;
		}
		return str + this.outro;
	}
	/**
	* Returns true if the resulting source is empty (disregarding white space).
	*/
	isEmpty() {
		if (this.intro.length && this.intro.trim()) return false;
		if (this.firstChunk === null) {
			if (this.original.length && this.original.trim()) return false;
		} else {
			let chunk = this.firstChunk;
			while (chunk) {
				if (chunk.intro.length && chunk.intro.trim() || chunk.content.length && chunk.content.trim() || chunk.outro.length && chunk.outro.trim()) return false;
				chunk = chunk.next;
			}
		}
		if (this.outro.length && this.outro.trim()) return false;
		return true;
	}
	/**
	* Returns the length of the generated string, counting only content attached to the original characters.
	* Content outside the string body (`s.prepend()`/`s.append()`, and inserts before the first or after the last
	* character) is not counted, so this can differ from `s.toString().length`.
	*/
	length() {
		if (this.firstChunk === null) return this.original.length;
		let chunk = this.firstChunk;
		let length = 0;
		while (chunk) {
			length += chunk.intro.length + chunk.contentLength + chunk.outro.length;
			chunk = chunk.next;
		}
		return length;
	}
	/**
	* Removes empty lines from the start and end.
	*/
	trimLines() {
		return this.trim("[\\r\\n\\u2028\\u2029]");
	}
	/**
	* Trims content matching `charType` (defaults to `\s`, i.e. whitespace) from the start and end.
	*/
	trim(charType) {
		return this.trimStart(charType).trimEnd(charType);
	}
	/** @internal */
	trimEndAborted(charType) {
		const rx = new RegExp(`(?:${charType || "\\s"})+$`);
		this.outro = this.outro.replace(rx, "");
		if (this.outro.length) return true;
		this._ensureChunks();
		let chunk = this.lastChunk;
		do {
			const end = chunk.end;
			const aborted = chunk.trimEnd(rx);
			if (chunk.end !== end) {
				const next = chunk.next;
				if (this.lastChunk === chunk) this.lastChunk = next;
				this.chunkIndex.insertAfterSplit(chunk, next);
				this._hasEdited = true;
			} else if (chunk.contentLength === 0) this._hasEdited = true;
			if (aborted) return true;
			chunk = chunk.previous;
		} while (chunk);
		this.intro = this.intro.replace(rx, "");
		return this.intro.length > 0;
	}
	/**
	* Trims content matching `charType` (defaults to `\s`, i.e. whitespace) from the end.
	*/
	trimEnd(charType) {
		this.trimEndAborted(charType);
		return this;
	}
	/** @internal */
	trimStartAborted(charType) {
		const rx = new RegExp(`^(?:${charType || "\\s"})+`);
		this.intro = this.intro.replace(rx, "");
		if (this.intro.length) return true;
		let chunk = this._ensureChunks();
		do {
			const end = chunk.end;
			const aborted = chunk.trimStart(rx);
			if (chunk.end !== end) {
				const next = chunk.next;
				if (chunk === this.lastChunk) this.lastChunk = next;
				this.chunkIndex.insertAfterSplit(chunk, next);
				this._hasEdited = true;
			} else if (chunk.contentLength === 0) this._hasEdited = true;
			if (aborted) return true;
			chunk = chunk.next;
		} while (chunk);
		this.outro = this.outro.replace(rx, "");
		return this.outro.length > 0;
	}
	/**
	* Trims content matching `charType` (defaults to `\s`, i.e. whitespace) from the start.
	*/
	trimStart(charType) {
		this.trimStartAborted(charType);
		return this;
	}
	/**
	* Indicates if the string has been changed.
	*/
	hasChanged() {
		if (this.firstChunk === null) return this.intro.length > 0 || this.outro.length > 0;
		let outputIndex = 0;
		const reproduces = (piece) => {
			if (!this.original.startsWith(piece, outputIndex)) return false;
			outputIndex += piece.length;
			return true;
		};
		if (this.intro && !reproduces(this.intro)) return true;
		let chunk = this.firstChunk;
		while (chunk) {
			if (chunk.intro && !reproduces(chunk.intro)) return true;
			if (!chunk.edited && chunk.start === outputIndex) outputIndex = chunk.end;
			else if (!reproduces(chunk.content)) return true;
			if (chunk.outro && !reproduces(chunk.outro)) return true;
			chunk = chunk.next;
		}
		if (this.outro && !reproduces(this.outro)) return true;
		return outputIndex !== this.original.length;
	}
	/**
	* The first chunk that keeps the original range [start, end) from being
	* replaced: one whose characters were removed, or whose replacement content
	* the range starts or ends inside. `null` when the range can be replaced.
	* `replace`/`replaceAll` search `original`, so a match can land on text
	* that is no longer in the output - overwriting it would resurrect the
	* removed characters, and a match boundary inside a replacement has no
	* corresponding position in the output to split at. Such matches are
	* skipped instead, so later matches that are still present can be replaced.
	* A match that covers a replacement whole, boundaries on chunk edges, is
	* not skipped: overwriting it replaces the replacement.
	*
	* @internal
	*/
	_findBlockingChunk(start, end) {
		if (!this._hasEdited) return null;
		const chunkIndex = this.chunkIndex;
		const isEmptiedTail = (c) => {
			if (c.contentLength !== 0 || c.replacedFrom < 0) return false;
			const starter = chunkIndex.getByStart(c.replacedFrom);
			return starter.contentLength !== 0 && starter.replacesUntil >= c.end;
		};
		if (start === end) {
			const atBoundary = chunkIndex.getByStart(start);
			if (atBoundary) {
				const previous = chunkIndex.getByEnd(start);
				if (previous && previous !== atBoundary && previous.contentLength === 0 && atBoundary.contentLength === 0 && !isEmptiedTail(previous)) return atBoundary;
			}
		}
		let chunk = chunkIndex.findContaining(start);
		while (chunk && chunk.start < end) {
			if (chunk.edited && chunk.contentLength !== 0 && (start > chunk.start || end < chunk.end)) return chunk;
			if (chunk.contentLength === 0 && (chunk.replacedFrom < start || !isEmptiedTail(chunk))) return chunk;
			chunk = chunkIndex.getByStart(chunk.end);
		}
		const after = chunkIndex.findContaining(end);
		if (after && isEmptiedTail(after)) return after.replacedFrom > start ? chunkIndex.getByStart(after.replacedFrom) : after;
		return null;
	}
	/** @internal */
	_replaceRegexp(searchValue, replacement) {
		const original = this.original;
		const isStringReplacement = typeof replacement === "string";
		const hasDollar = isStringReplacement && replacement.includes("$");
		function getReplacement(match, index, str) {
			if (isStringReplacement) {
				if (!hasDollar) return replacement;
				return expandReplacement(replacement, match[0], index, str, match.slice(1), match.groups);
			} else {
				const len = match.length;
				if (len === 1) return replacement(match[0], index, str);
				if (len === 2) return match.groups === void 0 ? replacement(match[0], match[1], index, str) : replacement(match[0], match[1], index, str, match.groups);
				return match.groups === void 0 ? replacement(match[0], ...match.slice(1), index, str) : replacement(match[0], ...match.slice(1), index, str, match.groups);
			}
		}
		let unicode;
		const isUnicode = () => unicode ??= searchValue.unicode || searchValue.flags.includes("v");
		const replaceMatch = (match) => {
			/* v8 ignore next 2 -- `match.index` is always defined for matches from `exec`/`matchAll` */
			if (match.index == null) return -1;
			const matched = match[0];
			const blocking = this._findBlockingChunk(match.index, match.index + matched.length);
			if (blocking) {
				let resume = blocking.start > match.index && blocking.contentLength !== 0 ? blocking.start : blocking.end;
				if (searchValue.sticky) resume = match.index + Math.max(matched.length, 1);
				return advanceRegexIndex(original, resume - 1, isUnicode());
			}
			const nextReplacement = getReplacement(match, match.index, original);
			if (nextReplacement === matched) return -1;
			if (matched.length === 0) this.appendRight(match.index - this.offset, nextReplacement);
			else this._update(match.index - this.offset, match.index + matched.length - this.offset, nextReplacement, false, true);
			return -1;
		};
		if (searchValue.global) {
			searchValue.lastIndex = 0;
			if (searchValue instanceof RegExp && searchValue[Symbol.matchAll] === RegExp.prototype[Symbol.matchAll]) {
				const regex = new RegExp(searchValue.source, searchValue.flags);
				let match = regex.exec(original);
				while (match !== null) {
					const skipTo = replaceMatch(match);
					if (skipTo !== -1) regex.lastIndex = skipTo;
					else if (match[0].length === 0) regex.lastIndex = advanceRegexIndex(original, regex.lastIndex, isUnicode());
					match = regex.exec(original);
				}
			} else for (const match of original.matchAll(searchValue)) replaceMatch(match);
		} else {
			const match = original.match(searchValue);
			if (match) {
				const firstSkip = replaceMatch(match);
				if (firstSkip !== -1) {
					const global = new RegExp(searchValue.source, `${searchValue.flags}g`);
					global.lastIndex = firstSkip;
					let next = global.exec(original);
					while (next !== null) {
						const skipTo = replaceMatch(next);
						if (skipTo === -1) break;
						global.lastIndex = skipTo;
						next = global.exec(original);
					}
				}
			}
		}
		return this;
	}
	/** @internal */
	_replaceString(string, replacement) {
		const { original } = this;
		let index = original.indexOf(string);
		while (index !== -1) {
			const blocking = this._findBlockingChunk(index, index + string.length);
			if (blocking) {
				index = original.indexOf(string, nextStringSearchIndex(index, string.length, blocking));
				continue;
			}
			if (typeof replacement === "function") replacement = replacement(string, index, original);
			else replacement = expandReplacement(replacement, string, index, original, [], void 0);
			if (string !== replacement) {
				if (string.length === 0) this.appendRight(index - this.offset, replacement);
				else this.overwrite(index - this.offset, index + string.length - this.offset, replacement);
			}
			break;
		}
		return this;
	}
	/**
	* String replacement with RegExp or string.
	*/
	replace(searchValue, replacement) {
		if (typeof searchValue === "string") return this._replaceString(searchValue, replacement);
		return this._replaceRegexp(searchValue, replacement);
	}
	/** @internal */
	_replaceAllString(string, replacement) {
		const { original } = this;
		const stringLength = string.length;
		if (stringLength === 0) {
			for (let index = 0; index <= original.length; index += 1) {
				if (this._findBlockingChunk(index, index)) continue;
				const _replacement = typeof replacement === "function" ? replacement("", index, original) : expandReplacement(replacement, "", index, original, [], void 0);
				if (_replacement !== "") this.appendRight(index - this.offset, _replacement);
			}
			return this;
		}
		let index = original.indexOf(string);
		while (index !== -1) {
			const blocking = this._findBlockingChunk(index, index + stringLength);
			if (blocking) {
				index = original.indexOf(string, nextStringSearchIndex(index, stringLength, blocking));
				continue;
			}
			const previous = original.slice(index, index + stringLength);
			const _replacement = typeof replacement === "function" ? replacement(previous, index, original) : expandReplacement(replacement, previous, index, original, [], void 0);
			if (previous !== _replacement) this.overwrite(index - this.offset, index + stringLength - this.offset, _replacement);
			index = original.indexOf(string, index + stringLength);
		}
		return this;
	}
	/**
	* Same as `s.replace`, but replace all matched strings instead of just one.
	*/
	replaceAll(searchValue, replacement) {
		if (typeof searchValue === "string") return this._replaceAllString(searchValue, replacement);
		if (!searchValue.global) throw new MagicStringError("replaceAll() requires a global RegExp");
		return this._replaceRegexp(searchValue, replacement);
	}
};
// src/Bundle.ts
const hasOwnProp = Object.prototype.hasOwnProperty;
const EMPTY_NAME_INDEX = /* @__PURE__ */ new Map();
var Bundle = class Bundle {
	constructor(options = {}) {
		this.intro = options.intro || "";
		this.separator = options.separator !== void 0 ? options.separator : "\n";
		this.sources = [];
		this.uniqueSources = [];
		this.uniqueSourceIndexByFilename = /* @__PURE__ */ new Map();
	}
	/**
	* Adds the specified source to the bundle, which can either be a `MagicString` object directly,
	* or an options object that holds a magic string `content` property and optionally provides
	* a `filename` for the source within the bundle, as well as an optional `ignoreList` hint
	* (which defaults to `false`). The `filename` is used when constructing the source map for the
	* bundle, to identify this `source` in the source map's `sources` field. The `ignoreList` hint
	* is used to populate the `x_google_ignoreList` extension field in the source map, which is a
	* mechanism for tools to signal to debuggers that certain sources should be ignored by default
	* (depending on user preferences).
	*/
	addSource(source) {
		if (source instanceof MagicString) return this.addSource({
			content: source,
			filename: source.filename,
			separator: this.separator
		});
		if (!isObject(source) || !source.content) throw new MagicStringError("addSource() requires a `content` property that is a MagicString");
		const content = source.content;
		const record = {
			content,
			filename: hasOwnProp.call(source, "filename") ? source.filename : content.filename,
			ignoreList: hasOwnProp.call(source, "ignoreList") ? source.ignoreList : content.ignoreList,
			indentExclusionRanges: hasOwnProp.call(source, "indentExclusionRanges") ? source.indentExclusionRanges : content.indentExclusionRanges,
			separator: source.separator ?? this.separator
		};
		if (record.filename) {
			const index = this.uniqueSourceIndexByFilename.get(record.filename);
			if (index === void 0) {
				this.uniqueSourceIndexByFilename.set(record.filename, this.uniqueSources.length);
				this.uniqueSources.push({
					filename: record.filename,
					content: content.original
				});
			} else if (content.original !== this.uniqueSources[index].content) throw new MagicStringError(`duplicate filename "${record.filename}" with different content, use unique filenames`);
		}
		this.sources.push(record);
		return this;
	}
	/**
	* Appends `str` as a new source without a filename. Only `options.separator` is read, and it defaults to `''`
	* rather than to the bundle separator.
	*/
	append(str, options) {
		this.addSource({
			content: new MagicString(str),
			separator: options && options.separator || ""
		});
		return this;
	}
	/**
	* Returns an independent copy of the bundle: every source's `MagicString` is cloned, so later edits to either
	* bundle do not affect the other.
	*/
	clone() {
		const bundle = new Bundle({
			intro: this.intro,
			separator: this.separator
		});
		this.sources.forEach((source) => {
			bundle.addSource({
				filename: source.filename,
				content: source.content.clone(),
				ignoreList: source.ignoreList,
				indentExclusionRanges: cloneExclusionRanges(source.indentExclusionRanges),
				separator: source.separator
			});
		});
		return bundle;
	}
	/**
	* Flattens the bundle into a single `MagicString`, so the concatenated result can be
	* processed further with the full `MagicString` API. The returned string's `original`
	* is the concatenation of every source's `original`, and all existing edits, inserts,
	* intros, outros and separators are preserved as inserted content, so its `toString()`
	* equals the bundle's `toString()` and its sourcemap maps back to that combined original.
	*
	* Because a `MagicString` maps to a single source, per-source `filename`s are not carried
	* over; generate the bundle's map before flattening if you need the multi-source mapping.
	*/
	toMagicString() {
		const combinedOriginal = this.sources.map((source) => source.content.original).join("");
		const combined = new MagicString(combinedOriginal);
		let offset = 0;
		let pending = this.intro;
		let first = null;
		let last = null;
		let hasMovedChunks = false;
		let hasEdited = false;
		for (const [i, source] of this.sources.entries()) {
			const magicString = source.content;
			const separator = i > 0 ? source.separator : "";
			if (magicString.original.length === 0) {
				pending += separator + magicString.toString();
				continue;
			}
			pending += separator + magicString.intro;
			let sourceFirst = null;
			let previous = null;
			let originalChunk = magicString._ensureChunks();
			while (originalChunk) {
				const chunk = originalChunk.clone(combinedOriginal);
				chunk.start += offset;
				chunk.end += offset;
				if (chunk.replacesUntil !== -1) chunk.replacesUntil += offset;
				if (chunk.replacedFrom !== -1) chunk.replacedFrom += offset;
				chunk.previous = previous;
				chunk.next = null;
				if (previous) previous.next = chunk;
				sourceFirst ??= chunk;
				previous = chunk;
				originalChunk = originalChunk.next;
			}
			const sourceLast = previous;
			sourceFirst.intro = pending + sourceFirst.intro;
			pending = "";
			sourceLast.outro += magicString.outro;
			if (last) {
				last.next = sourceFirst;
				sourceFirst.previous = last;
			} else first = sourceFirst;
			last = sourceLast;
			const locations = magicString.sourcemapLocations;
			if (locations !== null) locations.forEach((index) => {
				if (index < magicString.original.length) combined.addSourcemapLocation(index + offset);
			});
			const names = magicString.storedNames;
			if (names !== null && names.size > 0) {
				const combinedNames = combined.storedNames ??= /* @__PURE__ */ new Set();
				names.forEach((name) => combinedNames.add(name));
			}
			if (magicString.hasMovedChunks) hasMovedChunks = true;
			if (magicString._hasEdited) hasEdited = true;
			offset += magicString.original.length;
		}
		if (!first || !last) {
			combined.intro = pending;
			return combined;
		}
		if (pending) last.outro += pending;
		combined.firstChunk = first;
		combined.lastChunk = last;
		combined.chunkIndex = ChunkIndex.fromChunks(first, combinedOriginal.length, !hasMovedChunks);
		combined.hasMovedChunks = hasMovedChunks;
		combined._hasEdited = hasEdited;
		return combined;
	}
	/**
	* Generates a sourcemap object with raw mappings in array form, rather than encoded as a string.
	* Takes the same options as `generateMap`.
	*/
	generateDecodedMap(options = {}) {
		const mappings = new Mappings(options.hires);
		const { names, x_google_ignoreList } = this._generateMappings(mappings);
		return {
			...this._mapProperties(options, names, x_google_ignoreList),
			mappings: mappings.raw,
			rangeMappings: mappings.rawRangeMappings
		};
	}
	/**
	* Generates a version 3 sourcemap covering every source that has a `filename`.
	* Options are as per `MagicString#generateMap`, except that `includeContent` can also be a per-source function.
	*/
	generateMap(options = {}) {
		const encoder = new MappingsEncoder();
		const mappings = new Mappings(options.hires, encoder);
		const { names, x_google_ignoreList } = this._generateMappings(mappings);
		return new SourceMap({
			...this._mapProperties(options, names, x_google_ignoreList),
			mappings: encoder.finish(mappings.rawSegments),
			rangeMappings: mappings.rawRangeMappings
		});
	}
	/** @internal */
	_generateMappings(mappings) {
		let ignoreList;
		let storedNames = null;
		for (let i = 0; i < this.sources.length; i++) {
			const sourceNames = this.sources[i].content.storedNames;
			if (sourceNames !== null && sourceNames.size > 0) {
				storedNames ??= /* @__PURE__ */ new Set();
				sourceNames.forEach((name) => storedNames.add(name));
			}
		}
		const names = storedNames ? [...storedNames] : [];
		const nameIndex = names.length > 0 ? new Map(names.map((name, i) => [name, i])) : EMPTY_NAME_INDEX;
		if (this.intro) mappings.advance(this.intro);
		this.sources.forEach((source, i) => {
			if (i > 0) mappings.advance(source.separator);
			const sourceIndex = source.filename ? this.uniqueSourceIndexByFilename.get(source.filename) : -1;
			mappings.addMagicString(source.content, sourceIndex, nameIndex);
			if (source.ignoreList && sourceIndex !== -1) {
				ignoreList ??= /* @__PURE__ */ new Set();
				ignoreList.add(sourceIndex);
			}
		});
		return {
			names,
			x_google_ignoreList: ignoreList ? [...ignoreList] : void 0
		};
	}
	/** @internal */
	_mapProperties(options, names, x_google_ignoreList) {
		return {
			file: options.file ? options.file.split(/[/\\]/).pop() : void 0,
			sources: this.uniqueSources.map((source) => {
				return options.file ? getRelativePath(options.file, source.filename) : source.filename;
			}),
			sourcesContent: this.uniqueSources.map((source) => {
				return (typeof options.includeContent === "function" ? options.includeContent(source) : options.includeContent) ? source.content : null;
			}),
			names,
			x_google_ignoreList
		};
	}
	/**
	* Returns the most common indent string among the sources, falling back to a tab.
	*/
	getIndentString() {
		const indentStringCounts = /* @__PURE__ */ new Map();
		this.sources.forEach((source) => {
			const indentStr = source.content._getRawIndentString();
			if (indentStr == null) return;
			indentStringCounts.set(indentStr, (indentStringCounts.get(indentStr) ?? 0) + 1);
		});
		return [...indentStringCounts.entries()].sort(([, a], [, b]) => b - a)[0]?.[0] ?? "	";
	}
	/**
	* Prefixes each line of every source and of the intro with `indentStr`, guessed with `getIndentString()`
	* when not supplied. Each source's `indentExclusionRanges` are left unindented.
	*/
	indent(indentStr) {
		if (indentStr === void 0) indentStr = this.getIndentString();
		if (indentStr === "") return this;
		let trailingNewline = !this.intro || /[\n\r\u2028\u2029]$/.test(this.intro);
		this.sources.forEach((source, i) => {
			if (i > 0) {
				if (/[\n\r\u2028\u2029]$/.test(source.separator)) trailingNewline = true;
				else if (/\S/.test(source.separator)) trailingNewline = false;
			}
			source.content.indent(indentStr, {
				exclude: source.indentExclusionRanges,
				indentStart: trailingNewline
			});
			const lastChar = source.content.lastChar();
			if (lastChar !== "") trailingNewline = /[\n\r\u2028\u2029]/.test(lastChar);
		});
		if (this.intro) this.intro = this.intro.replace(/^[^\n\r\u2028\u2029]/gm, (match) => indentStr + match);
		return this;
	}
	/**
	* Prepends `str` to the bundle's intro.
	*/
	prepend(str) {
		this.intro = str + this.intro;
		return this;
	}
	/**
	* Returns the intro followed by every source's generated string, joined by their separators.
	*/
	toString() {
		const body = this.sources.map((source, i) => {
			return (i > 0 ? source.separator : "") + source.content.toString();
		}).join("");
		return this.intro + body;
	}
	/**
	* Returns true if the bundle's output is empty (disregarding white space).
	*/
	isEmpty() {
		if (this.intro.length && this.intro.trim()) return false;
		if (this.sources.some((source, i) => {
			return i > 0 && source.separator.trim() !== "" || !source.content.isEmpty();
		})) return false;
		return true;
	}
	/**
	* Returns the length of the bundle's output; unlike `MagicString#length`, this equals `bundle.toString().length`.
	*/
	length() {
		return this.sources.reduce((length, source, i) => {
			return length + (i > 0 ? source.separator.length : 0) + source.content.length() + source.content.intro.length + source.content.outro.length;
		}, this.intro.length);
	}
	/**
	* Removes empty lines from the start and end.
	*/
	trimLines() {
		return this.trim("[\\r\\n\\u2028\\u2029]");
	}
	/**
	* Trims content matching `charType` (defaults to `\s`, i.e. whitespace) from the start and end.
	*/
	trim(charType) {
		return this.trimStart(charType).trimEnd(charType);
	}
	/**
	* Trims content matching `charType` (defaults to `\s`, i.e. whitespace) from the start.
	*/
	trimStart(charType) {
		const rx = new RegExp(`^(?:${charType || "\\s"})+`);
		this.intro = this.intro.replace(rx, "");
		if (!this.intro) for (let i = 0; i < this.sources.length; i += 1) {
			const source = this.sources[i];
			if (i > 0) {
				source.separator = source.separator.replace(rx, "");
				if (source.separator) break;
			}
			if (source.content.trimStartAborted(charType)) break;
		}
		return this;
	}
	/**
	* Trims content matching `charType` (defaults to `\s`, i.e. whitespace) from the end.
	*/
	trimEnd(charType) {
		const rx = new RegExp(`(?:${charType || "\\s"})+$`);
		for (let i = this.sources.length - 1; i >= 0; i -= 1) {
			const source = this.sources[i];
			if (source.content.trimEndAborted(charType)) return this;
			if (i > 0) {
				source.separator = source.separator.replace(rx, "");
				if (source.separator) return this;
			}
		}
		this.intro = this.intro.replace(rx, "");
		return this;
	}
};
export { Bundle, MagicString, MagicString as default, MagicStringError, SourceMap };
