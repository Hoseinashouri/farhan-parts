/**
 * Install sharp image library for compression
 * Run: node install-sharp.js
 */
const { execSync } = require('child_process');

console.log('Installing sharp (image compression library)...');
try {
  execSync('npm install sharp --save', { stdio: 'inherit' });
  console.log('✅ sharp installed successfully!');
  console.log('\nRun compression:');
  console.log('  node utils/compress-images.js');
  console.log('  node utils/compress-images.js --input=./images/hero --output=./images/hero-opt');
  console.log('  node utils/compress-images.js --quality 70');
} catch (err) {
  console.error('❌ Installation failed:', err.message);
  process.exit(1);
}
