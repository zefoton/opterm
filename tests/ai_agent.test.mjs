import { test } from 'node:test';
import assert from 'node:assert/strict';

test('AI Agent: ANSI escape code stripping for clean ring buffer context', () => {
  const ansiRegex = /\x1B(?:[@-Z\\-_]|\[[0-?]*[ -/]*[@-~])/g;
  const rawTerminalOutput = '\x1b[1;32mroot@sg-edge-01\x1b[0m:\x1b[1;34m~#\x1b[0m df -h\r\nFilesystem 50G 21G 27G 44% /';

  const cleanText = rawTerminalOutput.replace(ansiRegex, '');
  assert.equal(cleanText, 'root@sg-edge-01:~# df -h\r\nFilesystem 50G 21G 27G 44% /');
  assert.equal(cleanText.includes('\x1b'), false);
});

test('AI Agent: Action Card command extraction and safety classification', () => {
  const aiMarkdownResponse =
    'I inspected your server storage.\n\n' +
    '```bash\n' +
    'df -h && du -sh /var/log/* 2>/dev/null | sort -rh | head -n 5\n' +
    '```\n\n' +
    'Execute this command to inspect high disk consumers.';

  const codeBlockMatch = aiMarkdownResponse.match(/```(?:bash|sh)?\n([\s\S]*?)```/);
  assert.notEqual(codeBlockMatch, null);
  const command = codeBlockMatch[1].trim();

  const isReadOnly = !/rm |kill |reboot |shutdown |dd |mkfs |chmod -R/.test(command);
  assert.equal(isReadOnly, true);
  assert.equal(command, 'df -h && du -sh /var/log/* 2>/dev/null | sort -rh | head -n 5');

  // Destructive command check
  const dangerousCmd = 'rm -rf /var/log/temp';
  const isDangerousReadOnly = !/rm |kill |reboot |shutdown |dd |mkfs |chmod -R/.test(dangerousCmd);
  assert.equal(isDangerousReadOnly, false);
});

test('AI Agent: Dynamic Model Loader endpoint formatting', () => {
  const resolveEndpoint = (provider, customBaseUrl) => {
    switch (provider) {
      case 'openai':
        return 'https://api.openai.com/v1/models';
      case 'gemini':
        return 'https://generativelanguage.googleapis.com/v1beta/models';
      case 'anthropic':
        return 'https://api.anthropic.com/v1/models';
      case 'openrouter':
        return 'https://openrouter.ai/api/v1/models';
      case 'custom':
        return `${customBaseUrl?.replace(/\/$/, '') || 'http://localhost:11434'}/models`;
      default:
        return 'https://api.openai.com/v1/models';
    }
  };

  assert.equal(resolveEndpoint('openai'), 'https://api.openai.com/v1/models');
  assert.equal(resolveEndpoint('gemini'), 'https://generativelanguage.googleapis.com/v1beta/models');
  assert.equal(resolveEndpoint('openrouter'), 'https://openrouter.ai/api/v1/models');
  assert.equal(resolveEndpoint('custom', 'http://127.0.0.1:8000/v1'), 'http://127.0.0.1:8000/v1/models');
});

test('AI Agent: Reasoning Effort validation', () => {
  const validEfforts = ['low', 'medium', 'high'];
  const sanitizeEffort = (effort) => {
    return validEfforts.includes(effort) ? effort : 'medium';
  };

  assert.equal(sanitizeEffort('low'), 'low');
  assert.equal(sanitizeEffort('high'), 'high');
  assert.equal(sanitizeEffort('extreme'), 'medium');
  assert.equal(sanitizeEffort(undefined), 'medium');
});
