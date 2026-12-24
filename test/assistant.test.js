import test from 'node:test';
import assert from 'node:assert/strict';
import { SYSTEM_PROMPT, MODELS, DEFAULT_MODEL, MEMORY_LIMIT, normalizeModel, toMessages, demoReply } from '../assistant.js';

test('the system prompt is SocialPulse-specific and prohibits invented metrics', () => {
  assert.match(SYSTEM_PROMPT, /SocialPulse AI/);
  assert.match(SYSTEM_PROMPT, /Never invent analytics figures/);
});
test('model selection allows only configured model IDs', () => {
  for (const model of MODELS) assert.equal(normalizeModel(model.id), model.id);
  assert.equal(normalizeModel('invalid-model'), DEFAULT_MODEL);
  assert.equal(normalizeModel(undefined), DEFAULT_MODEL);
});
test('conversation memory retains last 20 exchanges in chronological order', () => {
  const data = Array.from({length: 25}, (_, i) => ({user_prompt: 'q'+i, ai_response: 'a'+i}));
  const messages = toMessages(data);
  assert.equal(messages.length, MEMORY_LIMIT * 2);
  assert.deepEqual(messages[0], {role:'user', content:'q5'});
  assert.deepEqual(messages.at(-1), {role:'assistant', content:'a24'});
});
test('local demo provides useful and bounded responses', () => {
  assert.match(demoReply('engagement rate'), /cannot see live account data/);
  assert.match(demoReply('write a caption'), /sample caption/);
  assert.match(demoReply('weekly content calendar'), /Monday/);
  assert.match(demoReply('suggest hashtags'), /#ProductivityTips/);
  assert.match(demoReply('hi', [{}]), /earlier messages/);
});
