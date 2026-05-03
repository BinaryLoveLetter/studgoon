import { describe, it, expect, vi } from 'vitest';
import { EventEmitter } from '../js/utils/eventEmitter';

describe('EventEmitter', () => {
  let emitter;

  beforeEach(() => {
    emitter = new EventEmitter();
  });

  describe('on() 和 emit()', () => {
    it('应该注册并触发事件监听器', () => {
      const listener = vi.fn();
      emitter.on('test', listener);
      
      emitter.emit('test', 'hello', 123);
      
      expect(listener).toHaveBeenCalledWith('hello', 123);
      expect(listener).toHaveBeenCalledTimes(1);
    });

    it('应该支持多个监听器', () => {
      const listener1 = vi.fn();
      const listener2 = vi.fn();
      
      emitter.on('test', listener1);
      emitter.on('test', listener2);
      
      emitter.emit('test');
      
      expect(listener1).toHaveBeenCalledTimes(1);
      expect(listener2).toHaveBeenCalledTimes(1);
    });

    it('应该支持多个事件类型', () => {
      const listener1 = vi.fn();
      const listener2 = vi.fn();
      
      emitter.on('event1', listener1);
      emitter.on('event2', listener2);
      
      emitter.emit('event1');
      emitter.emit('event2');
      
      expect(listener1).toHaveBeenCalledTimes(1);
      expect(listener2).toHaveBeenCalledTimes(1);
    });
  });

  describe('once()', () => {
    it('应该只触发一次监听器', () => {
      const listener = vi.fn();
      emitter.once('test', listener);
      
      emitter.emit('test');
      emitter.emit('test');
      
      expect(listener).toHaveBeenCalledTimes(1);
    });

    it('应该在第一次触发后移除监听器', () => {
      const listener = vi.fn();
      emitter.once('test', listener);
      
      emitter.emit('test');
      emitter.emit('test');
      
      expect(listener).toHaveBeenCalledTimes(1);
    });
  });

  describe('off()', () => {
    it('应该移除指定的监听器', () => {
      const listener = vi.fn();
      emitter.on('test', listener);
      
      emitter.off('test', listener);
      emitter.emit('test');
      
      expect(listener).not.toHaveBeenCalled();
    });

    it('应该移除事件的所有监听器（不传listener）', () => {
      const listener1 = vi.fn();
      const listener2 = vi.fn();
      
      emitter.on('test', listener1);
      emitter.on('test', listener2);
      
      emitter.off('test');
      emitter.emit('test');
      
      expect(listener1).not.toHaveBeenCalled();
      expect(listener2).not.toHaveBeenCalled();
    });

    it('移除不存在的监听器不应该报错', () => {
      const fn = vi.fn();
      expect(() => emitter.off('nonexistent', fn)).not.toThrow();
    });
  });

  describe('emit() 返回值', () => {
    it('有监听器时应该返回 true', () => {
      emitter.on('test', () => {});
      expect(emitter.emit('test')).toBe(true);
    });

    it('没有监听器时应该返回 false', () => {
      expect(emitter.emit('nonexistent')).toBe(false);
    });
  });

  describe('错误处理', () => {
    it('应该捕获监听器中的错误', () => {
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      
      const badListener = () => { throw new Error('Test error'); };
      emitter.on('error-test', badListener);
      
      expect(() => emitter.emit('error-test')).not.toThrow();
      expect(consoleSpy).toHaveBeenCalled();
      
      consoleSpy.mockRestore();
    });

    it('非函数监听器应该抛出 TypeError', () => {
      expect(() => emitter.on('test', 'not a function')).toThrow(TypeError);
    });
  });

  describe('链式调用', () => {
    it('on() 应该返回 this', () => {
      const result = emitter.on('test', () => {});
      expect(result).toBe(emitter);
    });

    it('off() 应该返回 this', () => {
      emitter.on('test', () => {});
      const result = emitter.off('test');
      expect(result).toBe(emitter);
    });

    it('once() 应该返回 this', () => {
      const result = emitter.once('test', () => {});
      expect(result).toBe(emitter);
    });
  });
});
