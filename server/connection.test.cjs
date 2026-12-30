const {test} = require('node:test');
const assert = require('node:assert/strict');
const {connectionHint} = require('./dist/config/connectionHint');

test('MongoDB startup hints classify nested driver failures without exposing raw text', () => {
  const raw = 'mongodb+srv://user:PRIVATE@host/database';
  for (const [error, expected] of [
    [{code:18}, /Authentication/],
    [{name:'MongoParseError'}, /Invalid DATABASE_URL/],
    [{cause:{code:'ENOTFOUND'}}, /DNS/],
    [{name:'MongooseServerSelectionError'}, /No reachable/],
    [{reason:{servers:new Map([['host',{error:{code:'ECONNRESET'}}]])}}, /handshake/],
    [{}, /configuration/]
  ]) {
    const hint = connectionHint({...error,message:raw});
    assert.match(hint,expected);
    assert.ok(!hint.includes('PRIVATE'));
  }
});
