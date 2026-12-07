import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const read = path => readFileSync(new URL('../'+path.replace(/^\//,''),import.meta.url));
const json = path => JSON.parse(read(path));
const dimensions = data => {
  assert.equal(data.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
  return [data.readUInt32BE(16),data.readUInt32BE(20)];
};
const manifest = json('assets/sprites/leo-family-reference/manifest.json');
test('approved Leo references are the exact live portraits',()=>{
  const roster = json('three-battle/data/species.json').species;
  assert.deepEqual(manifest.references.map(r=>r.speciesId),['leovolt','leothor','leozues']);
  for(const r of manifest.references){
    const img = read(r.gameSprite);
    assert.equal(r.reference,r.gameSprite);
    assert.deepEqual(dimensions(img),[1024,1024]);
    assert.equal(img[25],6,'PNG must be RGBA');
    assert.equal(createHash('sha256').update(img).digest('hex'),r.sha256);
    assert.equal(roster.find(s=>s.id===r.speciesId).sprite,r.gameSprite.split('/').pop());
    assert.ok(read('three-battle/sw.js').toString().includes('./data/sprites/'+r.gameSprite.split('/').pop()));
  }
});
test('all registered Leo atlases match layout and timing and are cached',()=>{
  const registry=json(manifest.animationRegistry);
  assert.deepEqual(Object.keys(registry.species),['leovolt','leothor','leozues']);
  const sw=read('three-battle/sw.js').toString();
  for(const [id,a] of Object.entries(registry.species)){
  const m=json(a.manifest.replace(/^\.\.\//,'')),folder=a.manifest.slice(0,a.manifest.lastIndexOf('/')+1);
  assert.equal(m.sprite,id);
  for(const file of [a.manifest,folder+m.atlas,folder+m.effectsAtlas])assert.ok(sw.includes(file),file);
  assert.deepEqual(dimensions(read((folder+m.atlas).replace(/^\.\.\//,''))),[m.columns*m.cellWidth,m.rows*m.cellHeight]);
  assert.deepEqual(dimensions(read((folder+m.effectsAtlas).replace(/^\.\.\//,''))),[m.columns*m.cellWidth,m.rows*m.cellHeight]);
  assert.deepEqual(m.origin,{x:128,y:231});
  assert.equal(m.facing,'left');
  const clips=Object.values(m.animations);
  assert.equal(clips.length,21);
  assert.equal(clips.reduce((n,c)=>n+c.frameCount,0),115);
  assert.equal(new Set(clips.map(c=>c.row)).size,21);
  for(const c of clips){
    assert.ok(c.row>=0&&c.row<m.rows);
    assert.ok(c.frameCount>0&&c.frameCount<=m.columns);
    assert.equal(c.durationsMs.length,c.frameCount);
    assert.ok(c.durationsMs.every(ms=>Number.isFinite(ms)&&ms>0));
    assert.ok(c.events.every(e=>Number.isInteger(e.frame)&&e.frame>=0&&e.frame<c.frameCount));
    assert.ok(c.onComplete===null||m.animations[c.onComplete]);
  }
  }
});
