const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

const inputDir = 'D:/Site/farhan-parts/images/hero';
const outputDir = 'D:/Site/farhan-parts/images/hero-compressed';
const quality = 75;

async function compressImages() {
  const files = fs.readdirSync(inputDir).filter(f => /\.(jpg|jpeg|png)$/i.test(f));
  console.log(`Compressing ${files.length} images...\n`);
  
  let totalBefore = 0;
  let totalAfter = 0;
  
  // Create output dir
  fs.mkdirSync(outputDir, { recursive: true });
  
  for (const file of files) {
    const inputPath = path.join(inputDir, file);
    const ext = path.extname(file).toLowerCase();
    const outFile = ext === '.png' ? path.join(outputDir, file.replace('.png', '.webp')) : path.join(outputDir, file);
    
    const stats = fs.statSync(inputPath);
    totalBefore += stats.size;
    
    try {
      if (ext === '.png') {
        await sharp(inputPath).webp({ quality, effort: 6 }).toFile(outFile);
      } else {
        await sharp(inputPath).jpeg({ quality, mozjpeg: true, progressive: true }).toFile(outFile);
      }
      
      const afterStats = fs.statSync(outFile);
      totalAfter += afterStats.size;
      const reduction = Math.round((1 - afterStats.size / stats.size) * 100);
      
      console.log(`✅ ${file}: ${(stats.size/1024).toFixed(1)}KB → ${(afterStats.size/1024).toFixed(1)}KB (${reduction}% reduction)`);
    } catch(err) {
      console.error(`❌ ${file}: ${err.message}`);
    }
  }
  
  console.log(`\nTotal: ${(totalBefore/1024).toFixed(1)}KB → ${(totalAfter/1024).toFixed(1)}KB (${Math.round((1-totalAfter/totalBefore)*100)}% reduction)`);
  console.log(`Output: ${outputDir}`);
}

compressImages().catch(console.error);
