import { describe, expect, test } from 'vitest';
import { rules, validateAll, validateValue } from '../lib/validators';

describe('validators', () => {
  test('required rejects empty and whitespace-only values', () => {
    expect(rules.required()('')).toEqual({ key: 'validation.required' });
    expect(rules.required()('   ')).toEqual({ key: 'validation.required' });
    expect(rules.required()('x')).toBeNull();
  });
  test('email accepts normal addresses and rejects malformed ones', () => {
    expect(rules.email()('a@b.co')).toBeNull();
    expect(rules.email()('not-an-email')).toEqual({ key: 'validation.email' });
    expect(rules.email()('a@b')).toEqual({ key: 'validation.email' });
    expect(rules.email()('')).toBeNull(); // emptiness is the job of "required"
  });
  test('length rules report the limit so the message can show it', () => {
    expect(rules.minLength(8)('short')).toEqual({ key: 'validation.minLength', params: { n: 8 } });
    expect(rules.minLength(8)('long enough')).toBeNull();
    expect(rules.maxLength(3)('abcd')).toEqual({ key: 'validation.maxLength', params: { n: 3 } });
  });
  test('number range rules', () => {
    expect(rules.number()('abc')).toEqual({ key: 'validation.number' });
    expect(rules.min(0)('-1')).toEqual({ key: 'validation.min', params: { n: 0 } });
    expect(rules.max(100)('100.5')).toEqual({ key: 'validation.max', params: { n: 100 } });
    expect(rules.max(100)('99.9')).toBeNull();
  });
  test('slug format', () => {
    expect(rules.slug()('golden-mask')).toBeNull();
    expect(rules.slug()('Golden Mask')).toEqual({ key: 'validation.slug' });
  });
  test('validateValue returns the first failing rule; validateAll only the failing fields', () => {
    expect(validateValue([rules.required(), rules.email()], '')).toEqual({ key: 'validation.required' });
    const errs = validateAll({ email: [rules.required(), rules.email()], name: [rules.required()] }, { email: 'bad', name: 'Ok' });
    expect(Object.keys(errs)).toEqual(['email']);
  });
});
