import * as dotenv from 'dotenv';
import * as fs from 'fs';
import * as path from 'path';
import { CodeReviewOrchestrator } from './orchestrator.js';
import { ReportGenerator } from './utils/report-generator.js';
import { formatError } from './utils/error-handler.js';

// Load environment variables
dotenv.config();

/**
 * Main entry point for the Claude Multi-Agent Code Review System
 * Usage: npm run dev <owner> <repo> <pr-number>
 */
async function main() {
  const [owner, repo, prStr] = process.argv.slice(2);

  // Validate command line arguments
  if (!owner || !repo || !prStr) {
    console.error('❌ Missing required arguments');
    console.error('Usage: npm run dev <owner> <repo> <pr-number>');
    console.error('Example: npm run dev octocat Hello-World 1');
    process.exit(1);
  }

  const prNumber = parseInt(prStr, 10);
  if (isNaN(prNumber) || prNumber <= 0) {
    console.error('❌ PR number must be a valid positive integer');
    console.error(`Received: "${prStr}"`);
    process.exit(1);
  }

  // Validate authentication
  const hasAnthropicKey = !!process.env.ANTHROPIC_API_KEY;
  const hasAwsCredentials =
    process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY;

  if (!hasAnthropicKey && !hasAwsCredentials) {
    console.error('❌ No authentication method configured');
    console.error('\nOption 1: Anthropic API');
    console.error('  Set: ANTHROPIC_API_KEY=sk-ant-...');
    console.error('\nOption 2: AWS Bedrock');
    console.error('  Set: AWS_ACCESS_KEY_ID=... AWS_SECRET_ACCESS_KEY=... AWS_REGION=...');
    process.exit(1);
  }

  if (hasAwsCredentials && !process.env.AWS_REGION) {
    console.error('❌ AWS_REGION is required when using AWS Bedrock');
    process.exit(1);
  }

  // Log authentication method
  if (hasAwsCredentials) {
    console.log('🔐 Using AWS Bedrock authentication');
  } else {
    console.log('🔐 Using Anthropic API authentication');
  }

  // Validate ANTHROPIC_MODEL
  const model = process.env.ANTHROPIC_MODEL;
  if (!model) {
    console.error('❌ ANTHROPIC_MODEL environment variable is required');
    console.error('\nFor Anthropic API: ANTHROPIC_MODEL=claude-sonnet-4-5-20250929');
    console.error('For AWS Bedrock: ANTHROPIC_MODEL=us.anthropic.claude-sonnet-4-5-20250929-v1:0');
    process.exit(1);
  }

  console.log(`📋 Analyzing PR: ${owner}/${repo}#${prNumber}`);

  try {
    // Create orchestrator and run review
    const orchestrator = new CodeReviewOrchestrator();
    const report = await orchestrator.reviewPullRequest(owner, repo, prNumber);

    // Generate reports
    const generator = new ReportGenerator();
    const markdownReport = generator.generateMarkdownReport(report);
    const htmlReport = generator.generateHTMLReport(report);
    const jsonReport = generator.generateJSONReport(report);

    // Create reports directory if it doesn't exist
    const reportsDir = path.join(process.cwd(), 'reports');
    if (!fs.existsSync(reportsDir)) {
      fs.mkdirSync(reportsDir, { recursive: true });
    }

    // Save reports with consistent naming
    const basename = `${owner}_${repo}_${prNumber}`;
    const mdPath = path.join(reportsDir, `${basename}.md`);
    const htmlPath = path.join(reportsDir, `${basename}.html`);
    const jsonPath = path.join(reportsDir, `${basename}.json`);

    fs.writeFileSync(mdPath, markdownReport, 'utf-8');
    fs.writeFileSync(htmlPath, htmlReport, 'utf-8');
    fs.writeFileSync(jsonPath, jsonReport, 'utf-8');

    console.log('✅ Review completed successfully');
    console.log(`📄 Markdown report: ${mdPath}`);
    console.log(`🌐 HTML report: ${htmlPath}`);
    console.log(`📊 JSON report: ${jsonPath}`);
  } catch (error) {
    console.error('❌ Error during review:', formatError(error));
    process.exit(1);
  }
}

main();
