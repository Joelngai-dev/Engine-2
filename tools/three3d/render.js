const {chromium}=require('playwright'); const fs=require('fs');
(async()=>{
  const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const p=await b.newPage({viewport:{width:480,height:480}});
  p.on('console',m=>console.log('page:',m.text())); p.on('pageerror',e=>console.log('err:',e.message));
  await p.goto('http://127.0.0.1:8123/index.html'); await p.waitForFunction('window.ready===true');
  for(const name of process.argv.slice(2)){
    fs.mkdirSync('out/'+name,{recursive:true}); await p.evaluate(n=>window.setup(n),name);
    for(let i=0;i<90;i++){ const d=await p.evaluate(t=>window.renderAt(t),i/30);
      fs.writeFileSync(`out/${name}/${String(i).padStart(3,'0')}.png`,Buffer.from(d.split(',')[1],'base64')); }
    console.log(name,'done');
  }
  await b.close();
})();
