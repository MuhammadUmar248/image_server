const http = require('http');

const data = {
  slides: [
    {
      type: "cover",
      icon: "A",
      headline: "AI BREAKTHROUGHS",
      title: "GPT-5 Released Today",
      summary: "A revolutionary new model",
      footer: "Link in Bio"
    },
    {
      type: "key_improvements",
      icon: "B",
      headline: "KEY FEATURES",
      bullets: [
        "10x faster inference",
        "Better reasoning abilities"
      ]
    }
  ]
};

const jsonString = JSON.stringify(data);
const payload = Buffer.from(jsonString, 'utf8');

const options = {
  hostname: 'localhost',
  port: 3000,
  path: '/render',
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Content-Length': payload.length
  }
};

const req = http.request(options, (res) => {
  console.log(`STATUS: ${res.statusCode}`);
  console.log(`HEADERS:\n${JSON.stringify(res.headers, null, 2)}`);
  
  let data = '';
  res.on('data', (chunk) => {
    data += chunk;
  });
  
  res.on('end', () => {
    try {
      const fs = require('fs');
      const path = require('path');
      const response = JSON.parse(data);
      console.log('\n✅ SUCCESS!');
      console.log(`Generated ${response.images.length} slides\n`);
      
      // Save each base64 image as PNG file
      response.images.forEach((img, index) => {
        const filename = `slide-${img.slideNumber}.png`;
        const filepath = path.join(__dirname, filename);
        const buffer = Buffer.from(img.base64, 'base64');
        fs.writeFileSync(filepath, buffer);
        console.log(`✓ Saved: ${filename} (${buffer.length} bytes)`);
      });
      
      console.log(`\n📁 All images saved to: ${__dirname}`);
      console.log(`🖼️  Open the PNG files to view the rendered slides`);
    } catch (e) {
      console.error('Parse error:', e.message);
      console.log('Raw response:', data.substring(0, 500));
    }
  });
});

req.on('error', (e) => {
  console.error(`Problem with request: ${e.message}`);
});

req.write(payload);
req.end();
