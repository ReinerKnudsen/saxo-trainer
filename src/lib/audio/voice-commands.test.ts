import { describe, expect, it } from 'vitest';
import { parseVoiceCommand } from './voice-commands';

describe('parseVoiceCommand', () => {
  it('erkennt „Stopp“ in verschiedenen Schreibweisen', () => {
    expect(parseVoiceCommand('Stopp')).toBe('stop');
    expect(parseVoiceCommand('stop')).toBe('stop');
    expect(parseVoiceCommand('STOPP!')).toBe('stop');
  });

  it('erkennt „Nochmal“ in verschiedenen Schreibweisen', () => {
    expect(parseVoiceCommand('Nochmal')).toBe('restart');
    expect(parseVoiceCommand('noch mal')).toBe('restart');
    expect(parseVoiceCommand('noch einmal bitte')).toBe('restart');
  });

  it('ignoriert alles andere', () => {
    expect(parseVoiceCommand('Start')).toBeNull();
    expect(parseVoiceCommand('')).toBeNull();
    expect(parseVoiceCommand('Halt die Musik')).toBeNull();
  });

  it('bevorzugt „Stopp“, wenn beide Wörter vorkommen', () => {
    expect(parseVoiceCommand('nochmal stopp')).toBe('stop');
  });
});
