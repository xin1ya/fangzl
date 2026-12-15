// Optional external QA package: Khronos gltf-validator 2.0.0-dev.3.10.
// Warnings are retained, not silently filtered or promoted to clean acceptance.
const fs=require('node:fs'),path=require('node:path'),v=require('gltf-validator');
const dir=path.resolve(__dirname,'../assets/qy-gate-v01'),output=process.env.TEST_OUTPUT||'artifacts/gate-validation';fs.mkdirSync(output,{recursive:true});
(async()=>{for(const ext of ['gltf','glb']){const file='original-gate.'+ext,b=fs.readFileSync(path.join(dir,file)),r=await v.validateBytes(new Uint8Array(b),{uri:file,maxIssues:1000});fs.writeFileSync(path.join(output,'validator-'+ext+'.json'),JSON.stringify(r,null,2)+'\n');console.log(file,JSON.stringify({errors:r.issues.numErrors,warnings:r.issues.numWarnings,infos:r.issues.numInfos}));if(r.issues.numErrors)process.exitCode=1;}})().catch(e=>{console.error(e);process.exitCode=1;});
