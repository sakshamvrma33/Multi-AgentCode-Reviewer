import * as fs from 'fs';
import * as path from 'path';
import { MockCodeReviewOrchestrator } from './src/orchestrator-mock.js';
import { ReportGenerator } from './src/utils/report-generator.js';

async function generateDemoReports() {
  const orchestrator = new MockCodeReviewOrchestrator();
  const generator = new ReportGenerator();

  const PRs = [
    { owner: 'udacity', repo: 'cd14715-simple-todo-app', number: 1 },
    { owner: 'udacity', repo: 'cd14715-simple-todo-app', number: 2 },
    { owner: 'udacity', repo: 'cd14715-simple-todo-app', number: 3 }
  ];

  const reportsDir = path.join(process.cwd(), 'reports');
  if (!fs.existsSync(reportsDir)) {
    fs.mkdirSync(reportsDir, { recursive: true });
  }

  for (const pr of PRs) {
    console.log(`📋 Generating reports for ${pr.owner}/${pr.repo}#${pr.number}...`);

    const report = await orchestrator.reviewPullRequest(pr.owner, pr.repo, pr.number);

    const basename = `${pr.owner}_${pr.repo}_${pr.number}`;
    const mdPath = path.join(reportsDir, `${basename}.md`);
    const htmlPath = path.join(reportsDir, `${basename}.html`);
    const jsonPath = path.join(reportsDir, `${basename}.json`);

    const markdown = generator.generateMarkdownReport(report);
    const html = generator.generateHTMLReport(report);
    const json = generator.generateJSONReport(report);

    fs.writeFileSync(mdPath, markdown, 'utf-8');
    fs.writeFileSync(htmlPath, html, 'utf-8');
    fs.writeFileSync(jsonPath, json, 'utf-8');

    console.log(`✅ Generated reports:`);
    console.log(`   📄 ${mdPath}`);
    console.log(`   🌐 ${htmlPath}`);
    console.log(`   📊 ${jsonPath}`);
  }

  console.log('\n✅ All 9 report files generated successfully!');
}

generateDemoReports().catch(console.error);
