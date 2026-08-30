import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { basename, dirname, join, relative, resolve } from "node:path";

const root = resolve(import.meta.dir, "..");
const errors: string[] = [];

function fail(message: string): void {
    errors.push(message);
}

function read(path: string): string {
    return readFileSync(resolve(root, path), "utf8");
}

function frontmatter(path: string): string | undefined {
    const match = read(path).match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
    if (!match) fail(`${path}: missing or unclosed YAML frontmatter`);
    return match?.[1];
}

function frontmatterValue(block: string | undefined, key: string): string | undefined {
    if (!block) return;
    const match = block.match(new RegExp(`^${key}:\\s*["']?([^"'\\r\\n#]+?)["']?\\s*$`, "m"));
    return match?.[1].trim();
}

function directMarkdownFiles(directory: string): string[] {
    return readdirSync(resolve(root, directory))
        .filter((entry) => entry.endsWith(".md"))
        .sort()
        .map((entry) => join(directory, entry));
}

function validateFrontmatter(): void {
    const agents = new Set(directMarkdownFiles("agent").map((path) => basename(path, ".md")));
    agents.add("general");
    agents.add("explore");
    for (const path of directMarkdownFiles("agent")) frontmatter(path);
    for (const path of directMarkdownFiles("command")) {
        const block = frontmatter(path);
        const agent = frontmatterValue(block, "agent");
        if (agent && !agents.has(agent)) fail(`${path}: references missing agent/${agent}.md`);
    }

    for (const entry of readdirSync(resolve(root, "skills"), { withFileTypes: true })) {
        if (!entry.isDirectory()) continue;
        const path = join("skills", entry.name, "SKILL.md");
        if (!existsSync(resolve(root, path))) {
            fail(`${path}: missing`);
            continue;
        }
        const name = frontmatterValue(frontmatter(path), "name");
        if (name !== entry.name) fail(`${path}: name '${name ?? ""}' must equal directory '${entry.name}'`);
    }
}

function markdownFiles(directory: string): string[] {
    const paths: string[] = [];
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
        if ([".git", "generated-images", "node_modules"].includes(entry.name)) continue;
        const path = join(directory, entry.name);
        if (entry.isDirectory()) paths.push(...markdownFiles(path));
        else if (entry.isFile() && entry.name.endsWith(".md")) paths.push(path);
    }
    return paths;
}

function validateMarkdownTarget(file: string, target: string, offset: number): void {
    const normalized = target.replace(/^<|>$/g, "");
    if (/^(?:[a-z][a-z0-9+.-]*:|#)/i.test(normalized)) return;
    const pathOnly = normalized.split(/[?#]/, 1)[0].replaceAll("%20", " ");
    if (!pathOnly || /[*{}]/.test(pathOnly)) return;
    const destination = pathOnly.startsWith("/")
        ? resolve(root, `.${pathOnly}`)
        : resolve(dirname(file), pathOnly);
    if (existsSync(destination)) return;
    const line = readFileSync(file, "utf8").slice(0, offset).split(/\r?\n/).length;
    fail(`${relative(root, file)}:${line}: broken local Markdown reference '${target}'`);
}

function validateMarkdownReferences(): void {
    const inlineLink = /!?\[[^\]]*]\(\s*(<[^>]+>|[^)\s]+)(?:\s+["'][^"']*["'])?\s*\)/g;
    const referenceLink = /^\s*\[[^\]]+]:\s*(<[^>]+>|\S+)/gm;
    for (const file of markdownFiles(root)) {
        const source = readFileSync(file, "utf8");
        const searchable = source
            .split(/\r?\n/)
            .map((line, index, lines) => {
                const fences = lines.slice(0, index + 1).filter((item) => /^\s*(```|~~~)/.test(item)).length;
                return fences % 2 === 0 && !/^\s*(```|~~~)/.test(line) ? line : "";
            })
            .join("\n");
        for (const pattern of [inlineLink, referenceLink]) {
            pattern.lastIndex = 0;
            for (let match = pattern.exec(searchable); match; match = pattern.exec(searchable)) {
                validateMarkdownTarget(file, match[1], match.index);
            }
        }
    }
}

function validateConfiguration(): void {
    const packageJson = JSON.parse(read("package.json")) as {
        packageManager?: string;
        dependencies?: Record<string, string>;
    };
    const pluginVersion = packageJson.dependencies?.["@opencode-ai/plugin"];
    if (!packageJson.packageManager?.startsWith("bun@")) fail("package.json: packageManager must pin Bun");
    if (!pluginVersion) fail("package.json: @opencode-ai/plugin must be pinned");
    if (existsSync(resolve(root, "package-lock.json"))) fail("package-lock.json: remove npm lockfile");

    const lockfile = read("bun.lock");
    if (pluginVersion && !lockfile.includes(`"@opencode-ai/plugin": "${pluginVersion}"`)) {
        fail("bun.lock: @opencode-ai/plugin version does not match package.json");
    }

    const config = JSON.parse(read("opencode.json")) as {
        plugin?: string[];
        mcp?: Record<string, { command?: string[]; enabled?: boolean }>;
    };
    for (const plugin of config.plugin ?? []) {
        if (!/@\d+\.\d+\.\d+$/.test(plugin)) fail(`opencode.json: floating plugin '${plugin}'`);
    }
    for (const [name, server] of Object.entries(config.mcp ?? {})) {
        if (!server.command?.length) fail(`opencode.json: MCP '${name}' has no command`);
        if (server.enabled !== undefined && typeof server.enabled !== "boolean") {
            fail(`opencode.json: MCP '${name}' enabled must be boolean`);
        }
        if (server.command?.[0] === "npx") fail(`opencode.json: MCP '${name}' must use Bun instead of npm`);
        if (server.command?.some((argument) => /@latest(?:$|\s)/.test(argument))) {
            fail(`opencode.json: MCP '${name}' contains a floating package`);
        }
    }

    const generatedImages = resolve(root, "generated-images/.gitkeep");
    if (!existsSync(generatedImages) || !statSync(generatedImages).isFile()) {
        fail("generated-images/.gitkeep: missing");
    }
}

validateConfiguration();
validateFrontmatter();
validateMarkdownReferences();

if (errors.length > 0) {
    console.error(errors.map((error) => `- ${error}`).join("\n"));
    process.exit(1);
}

console.log("Validated configuration, frontmatter, skill names, agent references, and local Markdown references.");
