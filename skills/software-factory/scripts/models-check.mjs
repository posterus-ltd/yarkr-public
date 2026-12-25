#!/usr/bin/env node
import { readFileSync } from 'node:fs';

const TASKS = [
  'implement', 'architecture', 'specify', 'review', 'verify', 'repair', 'security',
  'dependencies', 'fullSuite', 'refactor', 'observe', 'learn', 'improve',
];
const USAGE = `Usage:
  models-check.mjs <factory.models.json>
  models-check.mjs <factory.models.json> --task <task> --used <tokens> --next <tokens> [--down <profile>[,<profile>]]

Exit codes: 0 valid (and a model fits), 1 invalid file or arguments, 2 no model on the route fits.`;

const wholeNumber = (value, min, max) => Number.isSafeInteger(value) && value >= min && value <= max;
const format = (value) => value.toLocaleString('en-US');
const ceilingOf = ({ targetExclusivePercent, windowTokens }) =>
  Math.floor((targetExclusivePercent * windowTokens - 1) / 100);

function parseArguments(argv) {
  const [file, ...rest] = argv;
  const options = {};
  for (let index = 0; index < rest.length; index += 2) {
    const name = rest[index];
    if (!name.startsWith('--') || rest[index + 1] === undefined) return null;
    options[name.slice(2)] = rest[index + 1];
  }
  return file && !file.startsWith('--') ? { file, options } : null;
}

function validate(config) {
  const errors = [];
  const warnings = [];
  if (config?.version !== 1) errors.push('version must be 1');
  const models = config?.models;
  const routes = config?.routes;
  if (!models || typeof models !== 'object' || Array.isArray(models)) errors.push('models must be an object');
  if (!routes || typeof routes !== 'object' || Array.isArray(routes)) errors.push('routes must be an object');
  if (errors.length) return { errors, warnings };

  const seenIds = new Set();
  for (const [profile, model] of Object.entries(models)) {
    const where = `models.${profile}`;
    if (!/^[a-zA-Z0-9_-]+$/.test(profile)) errors.push(`${where}: profile key may hold letters, digits, _ and -`);
    if (typeof model?.modelId !== 'string' || !/^[a-zA-Z0-9][a-zA-Z0-9._:/@+-]{0,159}$/.test(model.modelId)) {
      errors.push(`${where}: modelId must be a provider-qualified id without spaces`);
    } else if (seenIds.has(model.modelId)) {
      errors.push(`${where}: modelId ${model.modelId} is used by another profile`);
    } else {
      seenIds.add(model.modelId);
      if (model.modelId.startsWith('example/')) warnings.push(`${where}: ${model.modelId} is a placeholder id`);
    }
    if (!wholeNumber(model?.windowTokens, 1, 10_000_000_000)) errors.push(`${where}: windowTokens must be a positive whole number`);
    if (!wholeNumber(model?.targetExclusivePercent, 1, 100)) errors.push(`${where}: targetExclusivePercent must be a whole number from 1 to 100`);
    if (!wholeNumber(model?.maxParallel, 1, 100_000)) errors.push(`${where}: maxParallel must be a positive whole number`);
  }
  if (!Object.keys(models).length) errors.push('models: at least one profile is needed');

  for (const [task, order] of Object.entries(routes)) {
    const where = `routes.${task}`;
    if (!Array.isArray(order) || order.length < 1) {
      errors.push(`${where}: must list at least one profile`);
      continue;
    }
    if (new Set(order).size !== order.length) errors.push(`${where}: lists a profile twice`);
    for (const profile of order) {
      if (typeof profile !== 'string' || !Object.hasOwn(models, profile)) errors.push(`${where}: unknown profile ${JSON.stringify(profile)}`);
    }
    if (!TASKS.includes(task)) warnings.push(`${where}: not a standard task`);
  }
  for (const task of TASKS) {
    if (!Object.hasOwn(routes, task)) warnings.push(`routes.${task}: standard task has no route`);
  }
  const routed = new Set(Object.values(routes).flat());
  for (const profile of Object.keys(models)) {
    if (!routed.has(profile)) warnings.push(`models.${profile}: no task routes to this profile`);
  }
  return { errors, warnings };
}

function printSummary(config) {
  console.log('Profiles');
  for (const [profile, model] of Object.entries(config.models)) {
    console.log(
      `  ${profile.padEnd(12)} ${model.modelId.padEnd(32)} window ${format(model.windowTokens).padStart(13)}` +
      `  below ${String(model.targetExclusivePercent).padStart(3)}%  ceiling ${format(ceilingOf(model)).padStart(13)}  jobs ${model.maxParallel}`,
    );
  }
  console.log('Routes');
  for (const [task, order] of Object.entries(config.routes)) {
    console.log(`  ${task.padEnd(14)} ${order.join(' -> ')}${order.length === 1 ? '  (pinned)' : ''}`);
  }
}

function previewRoute(config, { task, used, next, down }) {
  const order = config.routes[task];
  if (!order) return { code: 1, lines: [`Unknown task ${task}. Known: ${Object.keys(config.routes).join(', ')}`] };
  const usedTokens = Number(used);
  const nextTokens = Number(next);
  if (!wholeNumber(usedTokens, 0, 10_000_000_000) || !wholeNumber(nextTokens, 0, 10_000_000_000)) {
    return { code: 1, lines: ['--used and --next must be whole token counts'] };
  }
  const unavailable = new Set((down ?? '').split(',').filter(Boolean));
  const projected = usedTokens + nextTokens;
  const lines = [`Task ${task}: ${format(projected)} projected tokens (${format(usedTokens)} in use + ${format(nextTokens)} next step and response)`];
  for (const [position, profile] of order.entries()) {
    const model = config.models[profile];
    if (unavailable.has(profile)) {
      lines.push(`  skip ${model.modelId}: marked unavailable`);
      continue;
    }
    const ceiling = ceilingOf(model);
    if (projected > ceiling) {
      lines.push(`  skip ${model.modelId}: exceeds its ceiling of ${format(ceiling)} by ${format(projected - ceiling)}`);
      continue;
    }
    lines.push(
      `  ${position === 0 ? 'use' : 'fall back to'} ${model.modelId}: ${format(ceiling - projected)} tokens to spare` +
      ` below ${model.targetExclusivePercent}% of ${format(model.windowTokens)}, up to ${model.maxParallel} parallel jobs`,
    );
    return { code: 0, lines };
  }
  const everyCandidateDown = order.every((profile) => unavailable.has(profile));
  lines.push(everyCandidateDown ? '  queue the task: no routed model is available' : '  narrow the input or split the task, then remeasure');
  return { code: 2, lines };
}

const parsed = parseArguments(process.argv.slice(2));
if (!parsed) {
  console.error(USAGE);
  process.exit(1);
}

let config;
try {
  config = JSON.parse(readFileSync(parsed.file, 'utf8'));
} catch (error) {
  console.error(`Cannot read ${parsed.file}: ${error.message}`);
  process.exit(1);
}

const { errors, warnings } = validate(config);
for (const warning of warnings) console.error(`warning: ${warning}`);
if (errors.length) {
  for (const error of errors) console.error(`error: ${error}`);
  process.exit(1);
}

const { task, used, next, down } = parsed.options;
if (task === undefined) {
  printSummary(config);
  process.exit(0);
}
if (used === undefined || next === undefined) {
  console.error(USAGE);
  process.exit(1);
}
const preview = previewRoute(config, { task, used, next, down });
for (const line of preview.lines) console.log(line);
process.exit(preview.code);
