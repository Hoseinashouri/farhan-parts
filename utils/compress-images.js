/**
 * Image Compression Utility
 * Compresses images using sharp (lossy JPEG/WebP optimization)
 * Run: node utils/compress-images.js [--input ./images] [--output ./images-compressed] [--quality 80]
 */

const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

const DEFAULT_QUALITY = 80;
const SUPPORTED_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp', '.gif'];

async function compressImage(inputPath, outputPath, quality = DEFAULT_QUALITY) {
  const ext = path.extname(inputPath).toLowerCase();
  
  try {
    const metadata = await sharp(inputPath).metadata();
    const sizeBefore = fs.statSync(inputPath).size;
    
    let pipeline = sharp(inputPath);
    
    // Optimize based on format
    if (ext === '.png') {
      // For PNG, convert to WebP for better compression, keeping PNG fallback
      pipeline = pipeline.webp({ quality, effort: 6 });
    } else if (ext === '.jpg' || ext === '.jpeg') {
      pipeline = pipeline.jpeg({ quality, mozjpeg: true, progressive: true });
    } else if (ext === '.webp') {
      pipeline = pipeline.webp({ quality, effort: 6 });
    }
    
    const { data } = await pipeline.toBuffer();
    const sizeAfter = data.length;
    const savings = Math.round((1 - sizeAfter / sizeBefore) * 100);
    
    // Write output
    const outPath = outputPath || inputPath;
    await fs.promises.writeFile(outPath, data);
    
    return {
      input: inputPath,
      output: outPath,
      originalSize: sizeBefore,
      newSize: sizeAfter,
      savingsPercent: savings,
      format: ext.replace('.', ''),
      width: metadata.width,
      height: metadata.height
    };
  } catch (err) {
    console.error(`Error compressing ${inputPath}:`, err.message);
    return { input: inputPath, error: err.message };
  }
}

async function processDirectory(inputDir, outputDir, options = {}) {
  const quality = options.quality || DEFAULT_QUALITY;
  const results = [];
  
  const files = getAllImages(inputDir);
  console.log(`Found ${files.length} images in ${inputDir}\n`);
  
  for (const file of files) {
    const relPath = path.relative(inputDir, file);
    const outFile = path.join(outputDir || inputDir, relPath);
    
    // Create subdirectories if needed
    await fs.promises.mkdir(path.dirname(outFile), { recursive: true });
    
    console.log(`Processing: ${relPath}`);
    const result = await compressImage(file, outFile, quality);
    results.push(result);
    
    if (result.error) {
      console.log(`  ❌ ${result.error}`);
    } else {
      console.log(`  ✅ ${formatBytes(result.originalSize)} → ${formatBytes(result.newSize)} (${result.savingsPercent}% reduction)`);
    }
  }
  
  console.log('\n=== Summary ===');
  const totalBefore = results.filter(r => !r.error).reduce((s, r) => s + r.originalSize, 0);
  const totalAfter = results.filter(r => !r.error).reduce((s, r) => s + r.newSize, 0);
  console.log(`Total: ${formatBytes(totalBefore)} → ${formatBytes(totalAfter)} (${Math.round((1 - totalAfter/totalBefore)*100)}% reduction)`);
  
  return results;
}

function getAllImages(dir) {
  const files = [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...getAllImages(fullPath));
    } else if (SUPPORTED_EXTENSIONS.includes(path.extname(entry.name).toLowerCase())) {
      files.push(fullPath);
    }
  }
  
  return files;
}

function formatBytes(bytes) {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

// Parse CLI args
const args = process.argv.slice(2);
const inputDir = args.find(a => a.startsWith('--input='))?.split('=')[1] || './images';
const outputDir = args.find(a => a.startsWith('--output='))?.split('=')[1] || null;
const qualityMatch = args.find(a => a.startsWith('--quality='))?.split('=')[1];
const quality = qualityMatch ? parseInt(qualityMatch) : DEFAULT_QUALITY;

if (!fs.existsSync(inputDir)) {
  console.error(`Input directory not found: ${inputDir}`);
  process.exit(1);
}

processDirectory(inputDir, outputDir, { quality }).then(() => {
  console.log('\n✅ Compression complete!');
}).catch(err => {
  console.error('Failed:', err);
  process.exit(1);
});
