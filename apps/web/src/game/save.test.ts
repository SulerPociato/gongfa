import { afterEach, describe, expect, it, vi } from 'vitest';
import { ACTIVE_KEY, SLOT_KEYS, newGameState, type SaveStorage } from '@gongfa/core';
import { createSaveController, type SaveSnapshot, type SaveStatus } from './save';

function world() {
  const data = new Map<string, string>();
  const storage: SaveStorage = {
    read: key => data.get(key) ?? null,
    write: (key, value) => { data.set(key, value); return true; },
    remove: key => { data.delete(key); },
    keys: () => [...data.keys()],
  };
  let now = 1000;
  const base = newGameState({ seed: 1, now, workspace: {} });
  const tab = (qi: number, onStatus?: (status: SaveStatus) => void) => createSaveController({
    storage, base, clock: { now: () => now++ }, onStatus,
    getSnapshot: (): SaveSnapshot => ({
      ...base, qi, totalQi: qi, breakthroughs: 0, playMs: 10,
    }),
  });
  return { data, storage, tab };
}

afterEach(() => vi.unstubAllGlobals());

describe('跨标签页自动存档', () => {
  it('另一个页面先存档后，旧页面即使还没有收到 storage 事件也不会覆盖它', () => {
    const { data, tab } = world();
    const old = tab(1);
    expect(tab(5).flush().savedAt).not.toBeNull();
    const saved = new Map(data);
    expect(old.flush().messages[0]).toContain('其他页面');
    expect(old.flush().savedAt).toBeNull();
    expect(data).toEqual(saved);
  });

  it('活动指针切换两次又回到 A 时仍能识别其他页面的进度', () => {
    const { data, tab } = world();
    const writer = tab(2);
    writer.flush();
    const stale = tab(1);
    writer.flush();
    expect(writer.flush().messages).toEqual([]);
    expect(data.get(ACTIVE_KEY)).toBe('A');
    const saved = new Map(data);
    expect(stale.flush().savedAt).toBeNull();
    expect(data).toEqual(saved);
    expect(tab(9).flush().messages).toEqual([]);
  });

  it('其他页面清档后，旧页面退出不会把存档写回来', () => {
    const { data, tab } = world();
    const old = tab(1);
    old.flush();
    data.clear();
    expect(old.flush().savedAt).toBeNull();
    expect(data.size).toBe(0);
  });

  it('指针写入失败可以重试，非存档配置的变化不阻塞存档', () => {
    const { data, storage, tab } = world();
    const writer = tab(1);
    writer.flush();
    const write = storage.write;
    storage.write = (key, value) => key !== ACTIVE_KEY && write(key, value);
    expect(writer.flush().savedAt).toBeNull();
    storage.write = write;
    data.set('gongfa:settings', '{}');
    expect(writer.flush().messages).toEqual([]);
    expect(data.get(ACTIVE_KEY)).toBe('B');
  });

  it('收到外部写入时立即提示并拦截 pagehide，卸载后解绑', () => {
    const { data, tab } = world();
    const browser = Object.assign(new EventTarget(), { setInterval: () => 1, clearInterval: () => {} });
    vi.stubGlobal('window', browser);
    vi.stubGlobal('document', new EventTarget());
    const report = vi.fn();
    const detach = tab(1, report).attach();
    tab(3).flush();
    const saved = new Map(data);
    browser.dispatchEvent(Object.assign(new Event('storage'), { key: SLOT_KEYS[0] }));
    expect(report).toHaveBeenCalledOnce();
    browser.dispatchEvent(new Event('pagehide'));
    expect(data).toEqual(saved);
    detach();
    report.mockClear();
    browser.dispatchEvent(new Event('pagehide'));
    expect(report).not.toHaveBeenCalled();
  });
});
