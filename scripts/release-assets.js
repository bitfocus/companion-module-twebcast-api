#!/usr/bin/env node
/**
 * Helpers for the GitHub Release workflow: tag/version check and locating
 * the companion-module-build .tgz plus Stream Deck templates.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

export const TEMPLATE_FILES = [
	'templates/twebcast-streamdeck-xl.companionconfig',
	'templates/twebcast-streamdeck-small.companionconfig',
]

/** Same sanitizing companion-module-build uses for the .tgz filename. */
export function sanitizeTgzPart(name) {
	return String(name || '')
		.replace(/[^a-zA-Z0-9-.]/g, '-')
		.replace(/[-+]/g, '-')
}

export function expectedTag(version) {
	return `v${version}`
}

export function assertTagMatchesVersion(tag, version) {
	const expected = expectedTag(version)
	if (tag !== expected) {
		throw new Error(
			`Git tag '${tag}' does not match package.json version '${version}' (expected '${expected}'). Refusing to publish a mismatched .tgz.`,
		)
	}
	return expected
}

export function isPrereleaseTag(tag) {
	return String(tag || '').includes('-')
}

export function readPackageMeta(dir = process.cwd()) {
	const pkg = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'))
	const manifest = JSON.parse(readFileSync(join(dir, 'companion/manifest.json'), 'utf8'))
	return {
		packageName: pkg.name,
		version: pkg.version,
		manifestId: manifest.id,
	}
}

/**
 * Exactly one *.tgz whose name is {packageName|manifestId}-{version}.tgz
 * (after companion-module-build sanitizing). Other .tgz files are ignored.
 */
export function findMatchingTgz(files, { packageName, version, manifestId }) {
	const expected = new Set([
		`${sanitizeTgzPart(manifestId)}-${sanitizeTgzPart(version)}.tgz`,
		`${sanitizeTgzPart(packageName)}-${sanitizeTgzPart(version)}.tgz`,
	])
	const matches = [...new Set(files.filter((name) => expected.has(name)))]
	if (matches.length !== 1) {
		throw new Error(
			`Expected exactly one .tgz matching package '${packageName}' or module '${manifestId}' version '${version}'. Found: ${
				matches.length ? matches.join(', ') : 'none'
			}.`,
		)
	}
	return matches[0]
}

export function assertTemplatesExist(dir = process.cwd()) {
	const missing = TEMPLATE_FILES.filter((relative) => !existsSync(join(dir, relative)))
	if (missing.length) {
		throw new Error(`Missing Stream Deck template(s): ${missing.join(', ')}`)
	}
	return TEMPLATE_FILES
}

export function locateReleaseAssets(dir = process.cwd()) {
	const meta = readPackageMeta(dir)
	const files = readdirSync(dir).filter((name) => name.endsWith('.tgz'))
	const tgz = findMatchingTgz(files, meta)
	const templates = assertTemplatesExist(dir)
	return { tgz, templates, ...meta }
}

function printError(error) {
	console.error(error instanceof Error ? error.message : String(error))
	process.exit(1)
}

const command = process.argv[2]
const isCli = Boolean(process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
if (isCli && command) {
	try {
		if (command === 'verify-tag') {
			const tag = process.argv[3] || process.env.GITHUB_REF_NAME || ''
			const { version } = readPackageMeta()
			assertTagMatchesVersion(tag, version)
			console.log(`Tag ${tag} matches package.json version ${version}.`)
		} else if (command === 'locate') {
			const assets = locateReleaseAssets()
			console.log(assets.tgz)
			for (const template of assets.templates) console.log(template)
		} else if (command === 'is-prerelease') {
			const tag = process.argv[3] || process.env.GITHUB_REF_NAME || ''
			process.exit(isPrereleaseTag(tag) ? 0 : 1)
		} else {
			throw new Error(`Unknown command '${command}'. Use verify-tag, locate, or is-prerelease.`)
		}
	} catch (error) {
		printError(error)
	}
}
