const assert=require('node:assert/strict');
const {test}=require('node:test');
const p=require('./poi-tools.js');
test('dominant category requires a strict majority and five mapped places',()=>{
 assert.equal(p.dominant([3,0,0,0,0]),null);
 assert.equal(p.dominant([3,1,1,0,0]).group,'food');
 assert.equal(p.dominant([3,2,1,0,0]).group,'mixed');
 assert.equal(p.dominant([1,1,1,1,1]).group,'mixed');
});
test('service proximity uses distinct categories and an inclusive radial cutoff',()=>{
 const nearby=p.proximityIndex([[-500,0,1],[1,0,1],[300,400,2],[350,400,4]]);
 assert.equal(nearby(0,0),3);
 assert.equal(p.count(nearby(0,0)),2);
 assert.equal(nearby(10000,10000),0);
 assert.equal(p.classify({shop:'supermarket'}),1);
 assert.equal(p.classify({healthcare:'pharmacy'}),2);
 assert.equal(p.classify({amenity:'school'}),4);
 assert.equal(p.classify({amenity:'parking'}),0);
});
