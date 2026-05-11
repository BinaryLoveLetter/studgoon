import { describe, expect, it } from 'vitest';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);
const repoRoot = path.resolve(import.meta.dirname, '..');
const scriptPath = path.join(repoRoot, 'scripts', 'runProductImageBenchmark.mjs');

describe('product image benchmark script', () => {
  it('generates dry-run prompt reports without requiring API credentials', async () => {
    const outRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'studgoon-product-benchmark-'));
    const env = { ...process.env };
    delete env.RUNNINGHUB_API_KEY;
    delete env.STUDGOON_IMAGE_RUNNINGHUB_API_KEY;
    delete env.IMAGE_RUNNINGHUB_API_KEY;

    const { stdout } = await execFileAsync(
      process.execPath,
      [scriptPath, '--dry-run', '--only=food_texture_closeup,flat_vector_service', `--out=${outRoot}`],
      { cwd: repoRoot, env },
    );

    const reportDir = stdout.match(/REPORT_DIR (.+)/)?.[1]?.trim();
    expect(reportDir).toBeTruthy();

    const report = JSON.parse(await fs.readFile(path.join(reportDir, 'report.json'), 'utf8'));
    const markdown = await fs.readFile(path.join(reportDir, 'report.md'), 'utf8');
    const html = await fs.readFile(path.join(reportDir, 'contact-sheet.html'), 'utf8');

    expect(report.mode).toBe('dry-run');
    expect(report.total).toBe(2);
    expect(report.success).toBe(0);
    expect(report.promptReady).toBe(2);
    expect(report.selectedCaseIds).toEqual(['food_texture_closeup', 'flat_vector_service']);
    expect(report.results.find(item => item.id === 'flat_vector_service')).toMatchObject({
      templateId: 'benefit_scene_detail',
      aspectRatio: '1:1',
    });
    expect(report.results.every(item => item.status === 'DRY_RUN')).toBe(true);
    expect(report.results.every(item => item.promptQualityScore >= 90)).toBe(true);
    expect(markdown).toContain('Mode: dry-run');
    expect(html).toContain('object-fit:contain');
    expect(JSON.stringify(report)).not.toMatch(/api[_-]?key|sk-[a-z0-9]/i);
  });

  it('includes the next commercial benchmark cases for dry-run expansion', async () => {
    const outRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'studgoon-product-benchmark-next-'));
    const env = { ...process.env };
    delete env.RUNNINGHUB_API_KEY;
    delete env.STUDGOON_IMAGE_RUNNINGHUB_API_KEY;
    delete env.IMAGE_RUNNINGHUB_API_KEY;

    const { stdout } = await execFileAsync(
      process.execPath,
      [
        scriptPath,
        '--dry-run',
        '--only=coffee_tea_summer_refreshing,electronics_douyin_hook_cover,skincare_premium_vertical_ad',
        `--out=${outRoot}`,
      ],
      { cwd: repoRoot, env },
    );

    const reportDir = stdout.match(/REPORT_DIR (.+)/)?.[1]?.trim();
    const report = JSON.parse(await fs.readFile(path.join(reportDir, 'report.json'), 'utf8'));

    expect(report.mode).toBe('dry-run');
    expect(report.selectedCaseIds).toEqual([
      'coffee_tea_summer_refreshing',
      'electronics_douyin_hook_cover',
      'skincare_premium_vertical_ad',
    ]);
    expect(report.results.every(item => item.promptQualityScore >= 90)).toBe(true);
    expect(report.results.find(item => item.id === 'electronics_douyin_hook_cover')).toMatchObject({
      categoryTemplateId: 'electronics',
      platformId: 'douyin',
      templateId: 'douyin_hook_cover',
    });
    expect(JSON.stringify(report)).not.toMatch(/api[_-]?key|sk-[a-z0-9]/i);
  });

  it('can reuse existing images and write an incremental live report', async () => {
    const outRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'studgoon-product-benchmark-reuse-'));
    const runDir = path.join(outRoot, 'reuse-test');
    await fs.mkdir(runDir, { recursive: true });
    await fs.writeFile(path.join(runDir, 'skincare_white_main.png'), 'fake image bytes');

    const { stdout } = await execFileAsync(
      process.execPath,
      [
        scriptPath,
        '--reuse-existing',
        '--run-id=reuse-test',
        '--only=skincare_white_main',
        `--out=${outRoot}`,
      ],
      {
        cwd: repoRoot,
        env: {
          ...process.env,
          STUDGOON_IMAGE_RUNNINGHUB_API_KEY: 'test-key',
        },
      },
    );

    expect(stdout).toContain('skincare_white_main: REUSED');
    const report = JSON.parse(await fs.readFile(path.join(runDir, 'report.json'), 'utf8'));

    expect(report).toMatchObject({
      mode: 'live',
      total: 1,
      targetTotal: 1,
      success: 1,
    });
    expect(report.results[0]).toMatchObject({
      id: 'skincare_white_main',
      status: 'SUCCESS',
      reusedExisting: true,
      imageFile: 'skincare_white_main.png',
    });
    expect(JSON.stringify(report)).not.toMatch(/api[_-]?key|sk-[a-z0-9]/i);
  });
});
