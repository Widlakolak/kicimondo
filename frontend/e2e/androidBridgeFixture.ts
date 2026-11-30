import type { Page } from '@playwright/test'

export async function mockAndroidBridge(page: Page) {
  await page.addInitScript(() => {
    const listeners = new Map<string, { name: string; callback: (event: object) => void }>()
    let nextId = 0
    Object.assign(window, {
      androidBridge: {},
      Capacitor: {
        PluginHeaders: [{
          name: 'App',
          methods: [
            { name: 'addListener', rtype: 'callback' },
            { name: 'removeListener', rtype: 'promise' },
            { name: 'getState', rtype: 'promise' },
            { name: 'minimizeApp', rtype: 'promise' },
          ],
        }],
        nativeCallback(_plugin: string, _method: string, options: { eventName: string }, callback: (event: object) => void) {
          const id = String(nextId++)
          listeners.set(id, { name: options.eventName, callback })
          return id
        },
        async nativePromise(_plugin: string, method: string, options?: { callbackId: string }) {
          if (method === 'removeListener' && options) listeners.delete(options.callbackId)
          if (method === 'getState') return { isActive: true }
        },
      },
    })
    window.addEventListener('test-android', ((event: CustomEvent<{ name: string; data: object }>) => {
      for (const listener of listeners.values()) {
        if (listener.name === event.detail.name) listener.callback(event.detail.data)
      }
    }) as EventListener)
  })
  return (name: string, data: object = {}) => page.evaluate((detail) => {
    window.dispatchEvent(new CustomEvent('test-android', { detail }))
  }, { name, data })
}
