import test from 'node:test'
import assert from 'node:assert/strict'
import {parseTrack,captionAt,youtubeID} from '../src/captions.js'
import {messages} from '../src/i18n.js'
import {mediaURL} from '../src/solar.js'

test('official embeds only, ignoring accidental query parameters',()=>{
  for(const host of ['www.youtube.com','www.youtube-nocookie.com'])
    assert.equal(youtubeID('https://'+host+'/embed/Abc-def_123?start=10'),'Abc-def_123')
  for(const url of ['http://youtube.com/embed/Abc-def_123','https://youtube.com.evil.test/embed/Abc-def_123','https://youtube.com/watch?v=Abc-def_123','https://youtube.com/embed/short','javascript:alert(1)'])
    assert.equal(youtubeID(url),undefined)
})
test('WebVTT settings, cue IDs, overlap and exact end boundaries',()=>{
  const cues=parseTrack('WEBVTT\n\nNOTE skip this\n\nid\n00:01.000 --> 00:03.000 align:start\n<b>ተስፋ</b>\n\n00:02.000 --> 00:04.000\nHi')
  assert.equal(captionAt(cues,0),'')
  assert.equal(captionAt(cues,1),'ተስፋ')
  assert.equal(captionAt(cues,2),'ተስፋ\nHi')
  assert.equal(captionAt(cues,3),'Hi')
  assert.equal(captionAt(cues,4),'')
})
test('SRT with BOM, CRLF and malformed intervals',()=>{
  assert.deepEqual(parseTrack('\ufeff1\r\n01:00:01,100 --> 01:00:03,500\r\nA\r\nB\r\n\r\n00:04.000 --> 00:01.000\nBad'),[{start:3601.1,end:3603.5,text:'A\nB'}])
})
test('local HLS and HTTPS video addresses',()=>{
  globalThis.location=new URL('http://localhost:5187')
  assert.equal(mediaURL('/local/demo.m3u8'),'http://localhost:5187/local/demo.m3u8')
  assert.ok(mediaURL('https://example.invalid/solar.mp4?test=1'))
  assert.equal(mediaURL('http://example.invalid/solar.webm'),undefined)
  assert.equal(mediaURL('javascript:alert(1)'),undefined)
})
test('every language has matching non-empty labels',()=>{
  for(const labels of Object.values(messages)){
    assert.deepEqual(Object.keys(labels),Object.keys(messages.en))
    assert.ok(Object.values(labels).every(Boolean))
  }
})
