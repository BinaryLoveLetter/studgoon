import { chatCompletion } from '../llm.js';
import { EventEmitter } from '../utils/eventEmitter.js';
import { errorHandler, createError } from '../utils/errorHandler.js';

export class BaseAgent extends EventEmitter {
  constructor(name, options = {}) {
    super();
    this.name = name;
    this.options = {
      maxRetries: options.maxRetries || 2,
      timeout: options.timeout || 120000,
      temperature: options.temperature || 0.7,
      maxTokens: options.maxTokens || 4096,
      ...options,
    };
    this._logPrefix = `[${name}]`;
  }

  log(msg, level = 'info') {
    const timestamp = new Date().toLocaleTimeString();
    console.log(`${timestamp} ${this._logPrefix} ${msg}`);
    this.emit('log', { level, message: msg, agent: this.name });
  }

  async execute(input, context = {}) {
    throw new Error(`${this.name}.execute() must be implemented by subclass`);
  }

  async _callLLM(messages, overrides = {}) {
    const startTime = Date.now();
    this.log(`Calling LLM...`);

    try {
      const result = await chatCompletion(messages, {
        temperature: overrides.temperature ?? this.options.temperature,
        maxTokens: overrides.maxTokens ?? this.options.maxTokens,
        ...overrides,
      });

      const elapsed = Date.now() - startTime;
      this.log(`LLM response received (${(elapsed / 1000).toFixed(1)}s, ${result.content?.length || 0} chars)`);

      return result;
    } catch (err) {
      errorHandler.handle(createError(this.name, 'LLM_CALL_FAILED', err.message));
      throw err;
    }
  }

  async _callWithRetry(fn, retries = this.options.maxRetries) {
    let lastError;
    for (let i = 0; i <= retries; i++) {
      try {
        return await fn();
      } catch (err) {
        lastError = err;
        if (i < retries) {
          this.log(`Retry ${i + 1}/${retries}: ${err.message}`, 'warn');
          await new Promise(r => setTimeout(r, 1000 * (i + 1)));
        }
      }
    }
    throw lastError;
  }

  parseJSON(text) {
    if (!text) return null;

    const jsonMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/);
    const raw = jsonMatch ? jsonMatch[1].trim() : text.trim();

    try {
      return JSON.parse(raw);
    } catch {
      try {
        const fixed = raw.replace(/,\s*([}\]])/g, '$1');
        return JSON.parse(fixed);
      } catch {
        this.log('Failed to parse LLM JSON output', 'error');
        return null;
      }
    }
  }

  validateOutput(output, schema) {
    if (!output) return { valid: false, errors: ['输出为空'] };
    const errors = [];
    for (const [key, required] of Object.entries(schema)) {
      if (required && !output[key]) {
        errors.push(`缺少必需字段: ${key}`);
      }
    }
    return { valid: errors.length === 0, errors };
  }
}
