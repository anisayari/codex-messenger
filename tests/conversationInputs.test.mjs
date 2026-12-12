import assert from 'node:assert/strict';
import test from 'node:test';
import {normalizeConversationInputs} from '../shared/conversationInputs.js';
import {decodeMediaDataUrl} from '../shared/mediaData.js';
test('structured skill and connector input is retained with bounded canonical fields',()=>{
  assert.deepEqual(normalizeConversationInputs([{type:'text',text:'do work',secret:'omit'},{type:'skill',name:'real',path:'/tmp/SKILL.md'},{type:'mention',name:'app',path:'app://verified'}]),[{type:'text',text:'do work'},{type:'skill',name:'real',path:'/tmp/SKILL.md'},{type:'mention',name:'app',path:'app://verified'}]);
});
test('rejects oversized, unknown, empty and malformed sends',()=>{
  for(const items of [[],Array.from({length:21},()=>({type:'text',text:'hi'})),[{type:'text',text:'x'.repeat(200001)}],[{type:'audio',path:'/a'}],[{type:'localImage',path:'\0'}],[{type:'text',text:' '}],null])assert.throws(()=>normalizeConversationInputs(items));
});
test('MediaRecorder codec parameters and limits are validated',()=>{
  const audio=decodeMediaDataUrl('data:audio/webm;codecs=opus;base64,AQID');assert.equal(audio.mime,'audio/webm');assert.equal(audio.bytes.length,3);
  assert.throws(()=>decodeMediaDataUrl('data:audio/webm;base64,!!!!'));assert.throws(()=>decodeMediaDataUrl('data:text/html;base64,AQID'));assert.throws(()=>decodeMediaDataUrl('data:image/png;base64,AQID',2));
});

test('media limits count decoded bytes and support multi-codec recordings', () => {
  const attachment = decodeMediaDataUrl('data:Video/WebM;codecs="vp8,opus";base64,AQI=', 2);
  assert.equal(attachment.mime, 'video/webm');
  assert.equal(attachment.extension, '.webm');
  assert.deepEqual([...attachment.bytes], [1, 2]);
  assert.throws(() => decodeMediaDataUrl('data:image/png;base64,AQI=', 1));
  assert.equal(decodeMediaDataUrl('data:image/png;base64,AQ==', 1).bytes.length, 1);
  for (const limit of [0, -1, NaN, Infinity, 1.1]) {
    assert.throws(() => decodeMediaDataUrl('data:image/png;base64,AQ==', limit), RangeError);
  }
});

test('rejects inherited properties, huge headers and noncanonical media before saving', () => {
  for (const mime of ['constructor', '__proto__', 'image/png;codecs=' + 'a'.repeat(1024)]) {
    assert.throws(() => decodeMediaDataUrl('data:' + mime + ';base64,AQ=='));
  }
  for (const payload of ['', 'A===', 'AR==', 'AQ==    ', '--__', 'AAAA\n']) {
    assert.throws(() => decodeMediaDataUrl('data:image/png;base64,' + payload));
  }
});
